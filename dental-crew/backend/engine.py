"""Run engine (API section 2): one asyncio task per run, at most 2 at once."""
from __future__ import annotations

import asyncio
import json
import os
import secrets
import tempfile
from datetime import datetime, timedelta
from pathlib import Path

from . import checks
from .store import make_findings, now_iso, review_of

AGENT = "dental-crew--dental-analyst"
# CLAIM-TIMEOUT (run R-0a3fa8d2ec48): one turn can hold two owner approvals, each up to
# 180 s (the gateway's background approval limit), plus the model's own work. 300 s cut
# the save approval off after 88 s; 600 s leaves room for both.
TURN_TIMEOUT = 600
# shortcut: ctx.turns.run's budget excludes session start (agent_turn_sdk.py:300-302);
# this outer bound catches a cold start that never finishes. Tune after the live check.
OUTER_TIMEOUT = TURN_TIMEOUT + 120
MAX_ACTIVE = 2
LIVE = ("queued", "running", "saving")
KEEP_DAYS = 30

TOOL_FOR = {"analyze_image": "save_analysis", "draft_note": "save_note_draft",
            "draft_post_op": "save_note_draft", "draft_claim_packet": "save_claim_packet",
            "halloween": "save_halloween"}

MESSAGES = {
    "timeout": "The agent took too long. It may have been waiting for a tool approval. Try again.",
    "no_output": "The agent finished but did not save a result. If the save approval was refused or not answered in 3 minutes, that is why. Try again.",
    "turn_refused": "Kiro Crew did not take this run right now. Try again in a minute.",
    "agent_refused": "Kiro Crew did not let this app start the dental agent. Ask the owner to check the app's permissions.",
    "agent_error": "The agent stopped with an error. Try again.",
    "gateway_restart": "Kiro Crew restarted while this run was going. Start it again.",
    "cancelled_by_user": "You cancelled this run.",
}


def error_code_for(exc: BaseException) -> str:
    """Map a ctx.turns.run failure by class name, so no kiro_crew import is needed."""
    names = {c.__name__ for c in type(exc).__mro__}
    if isinstance(exc, asyncio.TimeoutError) or "TimeoutError" in names:
        return "timeout"
    if "AgentTurnRefused" in names:
        return "agent_refused"
    if "TurnRefused" in names:
        return "turn_refused"
    return "agent_error"


def live_key(run: dict) -> str:
    """One live run per (target, action): the claim, message or image, plus the action."""
    t = run["target"]
    target = t.get("claim_id") or t.get("message_id") or run.get("image_id")
    return f"{target}-{run['action']}"


def session_key(run: dict) -> str:
    """A fresh agent session per run, so a rerun never sees an old run id (build review point 8)."""
    return f"dental-crew-{run['id']}"


def write_json_atomic(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".tmp-")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(value, f, indent=2)
    os.replace(tmp, path)


class Engine:
    def __init__(self, app):
        self.app = app
        self.tasks: set[asyncio.Task] = set()
        self.by_run: dict[str, asyncio.Task] = {}
        self.slots = asyncio.Semaphore(MAX_ACTIVE)

    @property
    def store(self):
        return self.app.store

    def run_dir(self, run_id: str) -> Path:
        return self.app.data_dir / "runs" / run_id

    def inbox(self, run_id: str) -> Path:
        return self.app.data_dir / "inbox" / f"{run_id}.json"

    def active_count(self) -> int:
        return sum(1 for r in self.store.get("runs").values() if r["state"] in LIVE)

    # -- create -------------------------------------------------------------
    def new_run(self, action, user_id, patient_id, image_id, target, ack, question) -> dict:
        run = {
            "id": "R-" + secrets.token_hex(6), "action": action, "state": "queued",
            "patient_id": patient_id, "image_id": image_id, "target": target,
            "created_by": user_id, "created_at": now_iso(), "started_at": None,
            "finished_at": None, "session_key": None, "agent": AGENT,
            "provider_notice_ack": ack, "output": None, "error": None, "reply_excerpt": None,
            "question": question,
        }
        run["session_key"] = session_key(run)
        return run

    def live_conflict(self, run: dict) -> str | None:
        key = live_key(run)
        for r in self.store.get("runs").values():
            if r["state"] in LIVE and live_key(r) == key:
                return r["id"]
        return None

    def launch(self, run_id: str) -> None:
        task = asyncio.create_task(self._execute(run_id), name=f"dental-crew-run-{run_id}")
        self.tasks.add(task)
        self.by_run[run_id] = task

        def _done(t, rid=run_id):
            self.tasks.discard(t)
            self.by_run.pop(rid, None)

        task.add_done_callback(_done)

    # -- state changes --------------------------------------------------------
    async def _set(self, run_id: str, only_if: tuple = LIVE, **fields) -> dict | None:
        async with self.store.lock:
            runs = self.store.get("runs")
            run = runs.get(run_id)
            if run is None or run["state"] not in only_if:
                return None
            run.update(fields)
            self.store.put("runs", runs)
            return run

    async def _fail(self, run_id: str, code: str, message: str | None = None) -> None:
        run = await self._set(run_id, state="failed", finished_at=now_iso(),
                              error={"code": code, "message": message or MESSAGES[code]})
        d = self.run_dir(run_id)
        if run is not None and d.is_dir():
            # The MCP server refuses saves once "done" exists (build review point 9).
            (d / "done").write_text(now_iso(), encoding="utf-8")

    async def _execute(self, run_id: str) -> None:
        async with self.slots:
            run = await self._set(run_id, only_if=("queued",), state="running", started_at=now_iso())
            if run is None:
                return  # cancelled while queued
            try:
                prompt = self.prepare(run)
            except Exception as exc:  # noqa: BLE001 - a missing file must fail the run, not the task
                await self._fail(run_id, "agent_error", f"The run could not start: {exc}")
                return
            try:
                reply = await asyncio.wait_for(
                    self.app.ctx.turns.run(run["session_key"], prompt, agent=AGENT,
                                           timeout_secs=TURN_TIMEOUT),
                    timeout=OUTER_TIMEOUT)
            except asyncio.CancelledError:
                raise  # user cancel (state already set) or shutdown (next start sweeps it)
            except Exception as exc:  # noqa: BLE001 - every failure becomes a plain sentence
                code = error_code_for(exc)
                self.app.ctx.logger.warning("run %s failed: %s: %s", run_id, type(exc).__name__, exc)
                await self._fail(run_id, code)
                return
            excerpt = self.app.ctx.scrub.outbound((reply or "")[:400]).text
            if await self._set(run_id, only_if=("running",), state="saving", reply_excerpt=excerpt) is None:
                return
            await self.save(run_id)

    def prepare(self, run: dict) -> str:
        from .prompts import build_prompt

        expect = {"run_id": run["id"], "action": run["action"], "patient_id": run["patient_id"],
                  "image_id": run["image_id"], "created_at": run["created_at"]}
        if run["action"] == "analyze_image":
            expect["image_path"] = self.app.find_image(run["image_id"])[1]["path"]
        d = self.run_dir(run["id"])
        prompt = build_prompt(self.app, run, d)
        write_json_atomic(d / "expect.json", expect)
        (d / "prompt.txt").write_text(prompt, encoding="utf-8")
        return prompt

    async def save(self, run_id: str) -> None:
        run = self.store.get("runs")[run_id]
        path = self.inbox(run_id)
        try:
            entry = json.loads(path.read_text(encoding="utf-8"))
        except FileNotFoundError:
            await self._fail(run_id, "no_output")
            return
        except (OSError, ValueError):
            await self._fail(run_id, "invalid_output", "The saved result could not be read.")
            return
        expect = json.loads((self.run_dir(run_id) / "expect.json").read_text(encoding="utf-8"))
        tool = TOOL_FOR[run["action"]]
        payload = entry.get("payload") if isinstance(entry, dict) else None
        bad = None if entry.get("tool") == tool else ("wrong_action", f"expected {tool}")
        bad = bad or checks.check_payload(tool, run["action"], payload, expect, str(self.app.app_root))
        if bad:
            await self._fail(run_id, "invalid_output", f"The saved result did not pass the check: {bad[1]}")
            return
        async with self.store.lock:
            runs = self.store.get("runs")
            if runs[run_id]["state"] != "saving":
                return
            output = self._store_output(runs[run_id], payload)
            (self.run_dir(run_id) / "done").write_text(now_iso(), encoding="utf-8")
            runs[run_id].update(state="succeeded", finished_at=now_iso(), output=output)
            self.store.put("runs", runs)

    def _store_output(self, run: dict, payload: dict) -> dict:
        s, action, at = self.store, run["action"], now_iso()
        if action == "analyze_image":
            analyses, findings = s.get("analyses"), s.get("findings")
            aid = "AN-" + secrets.token_hex(4)
            a = {"id": aid, "image_id": run["image_id"], "patient_id": run["patient_id"],
                 "source": "run", "run_id": run["id"], "created_at": at,
                 "result": payload["result"], "finding_ids": [], "review": "pending"}
            new = make_findings(a)
            # F-<8 hex> random for run findings; the seed uses stable ids.
            renamed = {}
            for old in list(a["finding_ids"]):
                fid = "F-" + secrets.token_hex(4)
                renamed[fid] = {**new[old], "id": fid}
            a["finding_ids"] = list(renamed)
            findings.update(renamed)
            a["review"] = review_of(a, findings)
            analyses[aid] = a
            s.put("findings", findings)
            s.put("analyses", analyses)
            return {"kind": "analysis", "id": aid}
        if action == "draft_note":
            patients = s.get("patients")
            current = self.app.current_analysis(run["image_id"])
            nid = "N-" + secrets.token_hex(4)
            patients[run["patient_id"]]["notes"].append({
                "id": nid, "date": at[:10], "author_id": None, "kind": "clinical",
                "title": payload["title"], "text": payload["markdown"], "state": "draft",
                "source": "agent", "run_id": run["id"],
                "analysis_id": current["id"] if current else None})
            s.put("patients", patients)
            return {"kind": "note", "id": nid}
        if action == "draft_post_op":
            messages = s.get("messages")
            m = messages[run["target"]["message_id"]]
            m.update(body=payload["markdown"], draft_from="agent", run_id=run["id"], state="draft")
            s.put("messages", messages)
            return {"kind": "message", "id": m["id"]}
        if action == "draft_claim_packet":
            claims = s.get("claims")
            c = claims[run["target"]["claim_id"]]
            c["packet"] = {"state": "draft", "markdown": payload["markdown"], "run_id": run["id"],
                           "created_at": at, "accepted_by": None, "accepted_at": None,
                           "reject_reason": None}
            s.put("claims", claims)
            return {"kind": "claim_packet", "id": c["id"]}
        items = s.get("halloween")
        hid = "H-" + secrets.token_hex(4)
        items[hid] = {"id": hid, "patient_id": run["patient_id"], "photo_image_id": run["image_id"],
                      "xray_image_id": run["target"]["compare_image_id"], "status": "draft",
                      "content_path": None, "svg_path": None,
                      **{k: payload[k] for k in ("title", "caption", "poem", "costume", "svg")},
                      "run_id": run["id"], "decided_by": None, "decided_at": None}
        s.put("halloween", items)
        return {"kind": "halloween", "id": hid}

    # -- cancel, sweep, shutdown ----------------------------------------------
    async def cancel(self, run_id: str) -> dict | None:
        run = await self._set(run_id, state="cancelled", finished_at=now_iso(),
                              error={"code": "cancelled_by_user", "message": MESSAGES["cancelled_by_user"]})
        if run is None:
            return None
        d = self.run_dir(run_id)
        if d.is_dir():
            (d / "done").write_text(now_iso(), encoding="utf-8")
        self.inbox(run_id).unlink(missing_ok=True)
        task = self.by_run.get(run_id)
        if task is not None and not task.done():
            task.cancel()
        return run

    async def sweep(self) -> int:
        """Startup: live runs become failed/gateway_restart; runs past 30 days are deleted."""
        cutoff = datetime.now().astimezone() - timedelta(days=KEEP_DAYS)
        async with self.store.lock:
            runs = self.store.get("runs")
            flipped = dropped = 0
            for run in list(runs.values()):
                if run["state"] in LIVE:
                    run.update(state="failed", finished_at=now_iso(),
                               error={"code": "gateway_restart", "message": MESSAGES["gateway_restart"]})
                    flipped += 1
                elif datetime.fromisoformat(run["created_at"]) < cutoff:
                    del runs[run["id"]]
                    dropped += 1
            if flipped or dropped:  # d-wire: a start with nothing to sweep leaves runs.json byte-identical
                self.store.put("runs", runs)
        return flipped

    async def shutdown(self) -> None:
        tasks = list(self.tasks)
        for t in tasks:
            t.cancel()
        if tasks:
            await asyncio.gather(*tasks, return_exceptions=True)
