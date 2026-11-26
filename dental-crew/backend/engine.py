"""Run engine 0.4 (spec section 5): one host job per run, the turn runs on the gateway loop.

POST /runs stores a queued run record, then starts a ctx.job run of kind <action>.
The job's runner is sync and runs on a worker thread (K apps/job_sdk.py:619-679);
it drives Engine.body on the gateway loop with run_coroutine_threadsafe and polls
handle.cancelled in 1 s steps. The job record holds no result: our run record in
data/kv/runs.json is the truth, and the reply is parsed from the turn's text.
"""
from __future__ import annotations

import asyncio
import concurrent.futures as cf
import copy
import json
import os
import re
import secrets
import shutil
import tempfile
import time
from datetime import datetime, timedelta
from pathlib import Path

from . import checks
from .store import make_findings, now_iso, review_of

# Short agent names: the SDK judges <app>--<name>.json as the app's own agent
# (K apps/agent_turn_sdk.py:114-139), so the turn follows the gateway's approval mode.
# 0.4.2: note, post-op and ask run on dental-quick-writer, whose agent file pins claude-haiku-5.5. ctx.turns
# reads no apps.<name>.model (its sessions carry no app_name), so the pin is how the backend picks it.
AGENT_FOR = {"analyze_image": "dental-image-reader", "halloween": "pumpkin-artist",
             "draft_claim_packet": "dental-claim-writer",
             "draft_note": "dental-quick-writer", "draft_post_op": "dental-quick-writer", "ask": "dental-quick-writer"}
LITE = ("draft_note", "draft_post_op", "ask")  # short text turns: everything is inline in the message
ACTIONS = ("analyze_image", "draft_claim_packet", "draft_note", "draft_post_op", "halloween", "ask")
TURN_TIMEOUT = 600
# shortcut: ctx.turns.run's budget excludes session start (agent_turn_sdk.py:300-302);
# this outer bound catches a cold start that never finishes. Tune after the live check.
OUTER_TIMEOUT = TURN_TIMEOUT + 120
LITE_TIMEOUT = 180  # the 0.4 one-shot budget, kept for the 3 short actions
MAX_ACTIVE = 2
LIVE = ("queued", "running", "saving")
KEEP_DAYS = 30
JOB_RETENTION = 200
REPLY_MAX = 20 * 1024
ANSWER_MAX = 4000
DEMO_LINE = "Demo only. Not FDA-cleared. Not for clinical decisions. Synthetic demo data."

TOOL_FOR = {"analyze_image": "save_analysis", "draft_note": "save_note_draft",
            "draft_post_op": "save_note_draft", "draft_claim_packet": "save_claim_packet",
            "halloween": "save_halloween"}

MESSAGES = {
    "timeout": "The AI took too long. Try again.",
    "no_output": "The AI finished but its reply had no result block. Try again.",
    "turn_refused": "Kiro Crew did not take this run right now. Try again in a minute.",
    "agent_refused": "Kiro Crew did not let this app start its reader. Ask the owner to check the app's permissions.",
    "agent_error": "The AI stopped with an error. Try again.",
    "gateway_restart": "Kiro Crew restarted while this run was going. Start it again.",
    "interrupted": "Kiro Crew restarted or stopped the job while this run was going. Start it again.",
    "cancelled_by_user": "You cancelled this run.",
    "skill_unreadable": "A skill file this app ships is missing or unreadable. Ask the owner to update the app.",
    "save_failed": "The AI replied, but the app could not save the result. Try again.",
}
TERMINAL = ("succeeded", "failed", "cancelled")
RUN_DIR_RE = re.compile(r"R-[0-9a-f]{12}\Z")
REPAIR_ASK = ("Your last reply did not pass the app's check: {problem}\n"
              "Reply again with only the corrected fenced ```json block. Run id: {run_id}.")

FENCE = re.compile(r"```json[ \t]*\r?\n(.*?)\r?\n[ \t]*```", re.S)


def error_code_for(exc: BaseException) -> str:
    """Map a turn failure by class name, so no kiro_crew import is needed."""
    names = {c.__name__ for c in type(exc).__mro__}
    if isinstance(exc, asyncio.TimeoutError) or "TimeoutError" in names:
        return "timeout"
    if "AgentTurnRefused" in names:
        return "agent_refused"
    if "TurnRefused" in names:
        return "turn_refused"
    return "agent_error"


def last_json_block(reply: str):
    """The value of the last ```json block in *reply*, or None when there is none or it is not JSON."""
    blocks = FENCE.findall(reply or "")
    if not blocks:
        return None
    try:
        return json.loads(blocks[-1])
    except ValueError:
        return None


def model_of(reply) -> str | None:
    """The model the turn says it used. ctx.turns.run and run_oneshot return a plain str
    (agent_turn_sdk.py), which carries none, so this is None on 0.13; a result object
    with a string `model` is read as is."""
    m = getattr(reply, "model", None)
    return m if isinstance(m, str) and m else None


def pinned_model(agent: str) -> str | None:
    """The model the agent file pins (the pin wins over apps.<name>.model), or None."""
    try:
        m = json.loads((Path(__file__).resolve().parent.parent / "agents" / f"{agent}.json").read_text()).get("model")
    except (OSError, ValueError, AttributeError):
        return None
    return m if isinstance(m, str) and m and m != "auto" else None


def ms_between(a: str | None, b: str | None) -> int | None:
    if not a or not b:
        return None
    return int((datetime.fromisoformat(b) - datetime.fromisoformat(a)).total_seconds() * 1000)


def runner_for(action: str) -> str:
    return f"agent:{AGENT_FOR[action]}"


def live_key(run: dict) -> str:
    """One live run per (target, action): the claim, message, image or (ask) patient."""
    if run.get("portrait"):
        return f"portrait-{run['created_by']}"
    t = run.get("target") or {}
    target = t.get("claim_id") or t.get("message_id") or run.get("image_id") or run.get("patient_id")
    return f"{target}-{run['action']}"


def session_key(run: dict) -> str:
    """A fresh agent session per run, so a rerun never sees an old run (build review point 8)."""
    return f"dental-crew-{run['id']}"


def write_json_atomic(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=path.parent, prefix=".tmp-")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(value, f, indent=2)
    os.replace(tmp, path)


def check_answer(payload) -> tuple[str, str] | None:
    """(code, message) when an ask reply is not {answer: <text>}, else None."""
    if not isinstance(payload, dict) or set(payload) != {"answer"}:
        return ("schema_invalid", "the block must be {\"answer\": \"...\"}")
    a = payload["answer"]
    if not isinstance(a, str) or not a.strip():
        return ("schema_invalid", "answer must be a non-empty string")
    if len(a) > ANSWER_MAX:
        return ("too_long", "answer is over %d characters" % ANSWER_MAX)
    if checks.CDT_RE.search(a):
        return ("cdt_code_found", "Remove the code %s." % checks.CDT_RE.search(a).group(0))
    return None


class RunFailed(RuntimeError):
    """Raised from the job runner so the host job records failed (K apps/job_sdk.py:998-1003)."""


class Engine:
    def __init__(self, app):
        self.app = app
        self.slots = asyncio.Semaphore(MAX_ACTIVE)
        self.loop: asyncio.AbstractEventLoop | None = None
        self.futures: dict[str, cf.Future] = {}
        self.notes: set[asyncio.Task] = set()  # owner notes in flight (held so they are not collected)

    @property
    def store(self):
        return self.app.store

    @property
    def jobs(self):
        return getattr(self.app.ctx, "job", None)

    def run_dir(self, run_id: str) -> Path:
        return self.app.data_dir / "runs" / run_id

    def active_count(self) -> int:
        return sum(1 for r in self.store.get("runs").values() if r["state"] in LIVE)

    # -- startup ------------------------------------------------------------
    def register(self) -> bool:
        """Bind every action to the runner (spec section 5). False when ctx.job is missing."""
        self.loop = asyncio.get_running_loop()
        if self.jobs is None:
            return False
        for action in ACTIONS:
            self.jobs.register(action, self._runner, cancellable=True, retention=JOB_RETENTION)
        return True

    # -- create -------------------------------------------------------------
    def new_run(self, action, user_id, patient_id, image_id, target, ack, question) -> dict:
        run = {
            "v": 2, "id": "R-" + secrets.token_hex(6), "action": action, "state": "queued",
            "patient_id": patient_id, "image_id": image_id,
            "target": {"claim_id": None, "message_id": None, "compare_image_id": None, **(target or {})},
            "question": question, "created_by": user_id, "created_at": now_iso(),
            "started_at": None, "finished_at": None, "job_id": None, "runner": runner_for(action),
            "model": pinned_model(AGENT_FOR[action]), "session_key": None, "provider_notice_ack": ack,
            "output": None, "error": None, "reply_excerpt": None,
            # 0.4.5: which agent served the run; `model` is its file's pin (None for auto) unless
            # the turn itself reports one (model_of). Cost: timing, size and error_class.
            "agent": AGENT_FOR[action],
            "timing": {"queued_ms": None, "turn_ms": None, "save_ms": None, "total_ms": None},
            "size": {"message_chars": None, "result_chars": None}, "error_class": None, "scrub": None,
        }
        run["session_key"] = session_key(run)
        return run

    def live_conflict(self, run: dict) -> str | None:
        key = live_key(run)
        for r in self.store.get("runs").values():
            if r["state"] in LIVE and live_key(r) == key:
                return r["id"]
        return None

    async def launch(self, run_id: str) -> None:
        """Start the host job for a queued run and store its id. A start that fails fails the run."""
        run = self.store.get("runs")[run_id]
        if self.jobs is None:
            await self._fail(run_id, "agent_error", "This app has no job runner (the jobs permission is off).")
            return
        try:
            job_id = await self.jobs.start_async(run["action"], dedupe_key=live_key(run),
                                                 params={"run_id": run_id})
        except Exception as exc:  # noqa: BLE001 - a refused start must fail the run, not the route
            self.app.ctx.logger.warning("run %s: job start failed: %s", run_id, type(exc).__name__)
            await self._fail(run_id, "turn_refused")
            return
        job = self.jobs.get(job_id)
        if job is not None and (job.params or {}).get("run_id") != run_id:
            # dedupe adopted a job of an earlier run that is still stopping (p1: adopt in-flight only)
            await self._fail(run_id, "turn_refused", "An earlier run of this is still stopping. Try again in a minute.")
            return
        await self._set(run_id, job_id=job_id)

    def job_status(self, run: dict) -> str | None:
        if not run.get("job_id") or self.jobs is None:
            return None
        try:
            job = self.jobs.get(run["job_id"])
        except Exception:  # noqa: BLE001 - a debug view must not fail on a bad job file
            return None
        return getattr(job, "status", None) if job is not None else None

    # -- the job runner (worker thread) --------------------------------------
    def _runner(self, handle) -> None:
        run_id = (getattr(handle, "params", None) or {}).get("run_id")
        if not isinstance(run_id, str):
            raise RuntimeError("job has no run_id")
        fut = asyncio.run_coroutine_threadsafe(self.body(run_id), self.loop)
        self.futures[run_id] = fut
        try:
            while True:
                try:
                    fut.result(timeout=1.0)
                    run = self.store.get("runs").get(run_id) or {}
                    if run.get("state") == "failed":  # the job record and its log rows say failed too
                        raise RunFailed((run.get("error") or {}).get("code") or "failed")
                    handle.checkpoint()  # success: a cancel that landed during the save still counts
                    return
                except cf.CancelledError:
                    handle.checkpoint()  # a user cancel raises JobCancelled here; a shutdown just ends
                    return
                except cf.TimeoutError:
                    if handle.cancelled.is_set():
                        fut.cancel()
                        handle.checkpoint()  # raises JobCancelled: the job records cancelled
        finally:
            self.futures.pop(run_id, None)

    # -- state changes --------------------------------------------------------
    async def _set(self, run_id: str, only_if: tuple = LIVE, **fields) -> dict | None:
        async with self.store.lock:
            runs = self.store.get("runs")
            run = runs.get(run_id)
            if run is None or run["state"] not in only_if:
                return None
            run.update(fields)
            if run["state"] in TERMINAL:
                self._ended(run)
            if run.get("portrait") and run["state"] not in LIVE:
                from .portrait import clear_inputs
                clear_inputs(self.run_dir(run_id))
            self.store.put("runs", runs)
            return run

    async def _fail(self, run_id: str, code: str, message: str | None = None,
                    error_class: str | None = None) -> None:
        fields = {"error_class": error_class} if error_class else {}
        await self._set(run_id, state="failed", finished_at=now_iso(),
                        error={"code": code, "message": message or MESSAGES[code]}, **fields)

    def _ended(self, run: dict) -> None:
        """Every terminal write (store lock held): total time, then one run_end log row."""
        t = run.get("timing")
        if isinstance(t, dict):
            t["total_ms"] = ms_between(run.get("created_at"), run.get("finished_at"))
        self.app.audit("run_end", run["state"], run["id"], (run.get("error") or {}).get("code", ""))
        self._tell_owner(copy.deepcopy(run))

    def _tell_owner(self, run: dict) -> None:
        """Ring the owner's bell for a finished run, off the store lock. Best effort (notify.py)."""
        from .notify import tell_owner
        try:
            task = asyncio.get_running_loop().create_task(tell_owner(self.app.ctx, run))
        except RuntimeError:
            return  # no loop (a sync caller): no note
        self.notes.add(task)
        task.add_done_callback(self.notes.discard)

    async def body(self, run_id: str) -> None:
        """queued -> running -> turn -> reply.txt -> saving -> check -> stored draft -> succeeded."""
        async with self.slots:
            run = await self._set(run_id, only_if=("queued",), state="running", started_at=now_iso())
            if run is None:
                return  # cancelled while queued
            from .prompts import SkillUnreadable
            try:
                prompt = self.prepare(run)
            except SkillUnreadable as exc:
                self.app.ctx.logger.warning("run %s: skill unreadable: %s", run_id, exc)
                await self._fail(run_id, "skill_unreadable")
                return
            except Exception as exc:  # noqa: BLE001 - a missing file must fail the run, not the job
                await self._fail(run_id, "agent_error", f"The run could not start: {exc}")
                return
            t0 = time.monotonic()
            try:
                reply = await self.turn(run, prompt)
            except asyncio.CancelledError:
                raise  # user cancel (state already set) or shutdown (next start marks it interrupted)
            except Exception as exc:  # noqa: BLE001 - every failure becomes a plain sentence
                self.app.ctx.logger.warning("run %s failed: %s", run_id, type(exc).__name__)
                await self._fail(run_id, error_code_for(exc), error_class=type(exc).__name__)
                return
            turn_ms = int((time.monotonic() - t0) * 1000)
            try:
                await self.after_turn(run, prompt, reply, turn_ms)
            except asyncio.CancelledError:
                raise
            except Exception as exc:  # noqa: BLE001 - a throw after the turn must not leave the run live
                self.app.ctx.logger.warning("run %s: save step failed: %s", run_id, type(exc).__name__)
                await self._fail(run_id, "save_failed", error_class=type(exc).__name__)

    async def turn(self, run: dict, text: str):
        budget = LITE_TIMEOUT if run["action"] in LITE else TURN_TIMEOUT
        return await asyncio.wait_for(
            self.app.ctx.turns.run(run["session_key"], text, agent=AGENT_FOR[run["action"]], timeout_secs=budget),
            timeout=budget + (OUTER_TIMEOUT - TURN_TIMEOUT))

    def scrubbed(self, reply) -> tuple[str, dict]:
        r = self.app.ctx.scrub.outbound(str(reply or ""))
        return r.text, {k: getattr(r, k, 0) for k in ("credentials_removed", "urls_removed")}

    async def after_turn(self, run: dict, prompt: str, reply, turn_ms: int) -> None:
        run_id = run["id"]
        text, scrub = self.scrubbed(reply)
        d = self.run_dir(run_id)
        d.mkdir(parents=True, exist_ok=True)
        (d / "reply.txt").write_text(text.encode("utf-8")[:REPLY_MAX].decode("utf-8", "ignore"), encoding="utf-8")
        timing = {**(run.get("timing") or {}), "queued_ms": ms_between(run["created_at"], run["started_at"]), "turn_ms": turn_ms}
        if await self._set(run_id, only_if=("running",), state="saving", reply_excerpt=text[:400],
                           model=model_of(reply) or run.get("model"), scrub=scrub, timing=timing,
                           size={"message_chars": len(prompt), "result_chars": len(text)}) is None:
            return
        t0 = time.monotonic()
        try:
            await self.save(run_id, last_json_block(text), repair=True)
        finally:
            await self._time_save(run_id, int((time.monotonic() - t0) * 1000))

    async def _time_save(self, run_id: str, save_ms: int) -> None:
        async with self.store.lock:
            runs = self.store.get("runs")
            run = runs.get(run_id)
            if run is None or not isinstance(run.get("timing"), dict):
                return
            run["timing"]["save_ms"] = save_ms
            self.store.put("runs", runs)

    async def repair(self, run_id: str, problem: str):
        """One more turn on the same session (it still holds the image and the skill) asking
        for the json block only. Returns the new block, or None when that turn fails too."""
        run = self.store.get("runs")[run_id]
        try:
            reply = await self.turn(run, REPAIR_ASK.format(problem=problem, run_id=run_id))
        except asyncio.CancelledError:
            raise
        except Exception as exc:  # noqa: BLE001 - the first failure stands
            self.app.ctx.logger.warning("run %s: repair turn failed: %s", run_id, type(exc).__name__)
            return None
        text, _ = self.scrubbed(reply)
        if self.store.get("runs").get(run_id, {}).get("state") != "saving":
            return None
        async with self.store.lock:
            runs = self.store.get("runs")
            runs[run_id]["repaired"] = True
            self.store.put("runs", runs)
        return last_json_block(text)

    def prepare(self, run: dict) -> str:
        from .prompts import build_prompt

        d = self.run_dir(run["id"])
        d.mkdir(parents=True, exist_ok=True)
        prompt = build_prompt(self.app, run, d)
        (d / "prompt.txt").write_text(prompt, encoding="utf-8")
        return prompt

    def expect(self, run: dict) -> dict:
        out = {"run_id": run["id"], "action": run["action"], "patient_id": run["patient_id"],
               "image_id": run["image_id"]}
        if run["action"] == "analyze_image":
            out["image_path"] = self.app.find_image(run["image_id"])[1]["path"]
        return out

    def payload_of(self, action: str, block):
        """The reply's json block as the 0.3 save-tool arguments, so checks.check_payload applies."""
        if action == "analyze_image":
            return {"result": block}
        return block

    async def save(self, run_id: str, block, repair: bool = False) -> None:
        run = self.store.get("runs")[run_id]
        problem = self.check(run, block)
        if problem is not None and repair:
            fixed = await self.repair(run_id, problem[1])
            if fixed is not None and self.store.get("runs")[run_id]["state"] == "saving":
                block = fixed
        if block is None:
            await self._fail(run_id, "no_output")
            return
        action = run["action"]
        print_bytes = None
        if run.get("portrait"):
            from .portrait import check_design, render
            problem = check_design(block)
            if problem:
                await self._fail(run_id, "invalid_output", problem)
                return
            try:
                print_bytes = await asyncio.to_thread(render, self.run_dir(run_id), block)
            except (OSError, ValueError):
                await self._fail(run_id, "invalid_output", "The portrait could not be printed. Try again.")
                return
            payload = dict(title=block["title"], caption=block["caption"], poem=None, costume=None, svg=None)
            bad = None
        elif action == "ask":
            bad = check_answer(block)
            payload = block
        else:
            payload = self.payload_of(action, block)
            if action == "draft_post_op" and isinstance(payload, dict):
                payload.setdefault("title", "Post-op message")
            bad = checks.check_payload(TOOL_FOR[action], action, payload, self.expect(run), str(self.app.app_root))
        if bad:
            await self._fail(run_id, "invalid_output", f"The result did not pass the check: {bad[1]}")
            return
        async with self.store.lock:
            runs = self.store.get("runs")
            if runs[run_id]["state"] != "saving":
                return
            if print_bytes is not None:
                directory = self.run_dir(run_id)
                try:
                    tmp = directory / "print.part"
                    tmp.write_bytes(print_bytes)
                    tmp.replace(directory / "print.jpg")
                except OSError:
                    from .portrait import clear_inputs
                    clear_inputs(directory)
                    runs[run_id].update(state="failed", finished_at=now_iso(),
                                        error={"code": "storage_error", "message": "Could not save the portrait."})
                    self._ended(runs[run_id])
                    self.store.put("runs", runs)
                    return
            if action == "ask":
                text = payload["answer"].rstrip()
                output = {"kind": "answer", "text": text if text.endswith(DEMO_LINE) else f"{text}\n\n{DEMO_LINE}"}
            else:
                output = self._store_output(runs[run_id], payload)
            runs[run_id].update(state="succeeded", finished_at=now_iso(), output=output)
            self._ended(runs[run_id])
            self.store.put("runs", runs)
            if run.get("portrait"):
                from .portrait import clear_inputs
                clear_inputs(self.run_dir(run_id))

    def check(self, run: dict, block) -> tuple[str, str] | None:
        """(code, problem) when *block* would fail the save checks, else None. No side effects."""
        if block is None:
            return ("no_output", "the reply had no ```json block, or it was not valid JSON")
        action = run["action"]
        if run.get("portrait"):
            from .portrait import check_design
            p = check_design(block)
            return ("invalid_output", p) if p else None
        if action == "ask":
            return check_answer(block)
        payload = self.payload_of(action, copy.deepcopy(block))
        if action == "draft_post_op" and isinstance(payload, dict):
            payload.setdefault("title", "Post-op message")
        return checks.check_payload(TOOL_FOR[action], action, payload, self.expect(run), str(self.app.app_root))

    def _store_output(self, run: dict, payload: dict) -> dict:
        """Every output is a draft; a person accepts it (findings, notes, messages, packets, cards)."""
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
        if run.get("portrait"):
            items[hid]["portrait"] = True
        s.put("halloween", items)
        return {"kind": "halloween", "id": hid}

    # -- cancel, sweep, shutdown ----------------------------------------------
    async def cancel(self, run_id: str) -> dict | None:
        run = await self._set(run_id, state="cancelled", finished_at=now_iso(),
                              error={"code": "cancelled_by_user", "message": MESSAGES["cancelled_by_user"]})
        if run is None:
            return None
        if run.get("job_id") and self.jobs is not None:
            try:
                await self.jobs.cancel_async(run["job_id"])
            except Exception:  # noqa: BLE001 - our record already says cancelled
                pass
        fut = self.futures.get(run_id)
        if fut is not None:
            fut.cancel()  # stops the turn now; the job sees the cancel at its next 1 s step
        return run

    async def sweep(self) -> int:
        """Startup: a live run is failed/interrupted (spec section 5: host reconcile runs after
        on_startup, so its job is missing, terminal or still marked live; none still runs).
        Runs past 30 days are deleted with their folder (prompt, reply, booth print), and so is
        any run folder with no record whose files are past 30 days."""
        cutoff = datetime.now().astimezone() - timedelta(days=KEEP_DAYS)
        gone: list[str] = []
        async with self.store.lock:
            runs = self.store.get("runs")
            flipped = dropped = 0
            for run in list(runs.values()):
                if run.get("portrait"):
                    from .portrait import clear_inputs
                    clear_inputs(self.run_dir(run["id"]))
                if run["state"] in LIVE:
                    run.update(state="failed", finished_at=now_iso(),
                               error={"code": "interrupted", "message": MESSAGES["interrupted"]})
                    self._ended(run)
                    flipped += 1
                elif datetime.fromisoformat(run["created_at"]) < cutoff:
                    del runs[run["id"]]
                    gone.append(run["id"])
                    dropped += 1
            if flipped or dropped:  # d-wire: a start with nothing to sweep leaves runs.json byte-identical
                self.store.put("runs", runs)
            known = set(runs)
        self.prune_run_dirs(gone, known, cutoff.timestamp())
        return flipped

    def prune_run_dirs(self, gone: list[str], known: set, cutoff_ts: float) -> int:
        """Delete run folders: those of *gone* runs, and record-less ones older than *cutoff_ts*.
        Only a real folder named R-<12 hex> directly in <data>/runs is ever removed."""
        root = (self.app.data_dir / "runs").resolve()
        if not root.is_dir():
            return 0
        removed = 0
        for d in root.iterdir():
            if not RUN_DIR_RE.match(d.name) or d.is_symlink() or not d.is_dir():
                continue
            if d.resolve().parent != root:
                continue
            if d.name in known:
                continue
            if d.name not in gone:
                try:
                    newest = max([d.stat().st_mtime] + [f.stat().st_mtime for f in d.iterdir()])
                except OSError:
                    continue
                if newest >= cutoff_ts:
                    continue  # a fresh folder with no record yet (a run being created)
            try:
                shutil.rmtree(d)
                removed += 1
            except OSError as exc:
                self.app.ctx.logger.warning("dental-crew: could not prune %s: %s", d.name, type(exc).__name__)
        return removed

    async def shutdown(self) -> None:
        for run_id, fut in list(self.futures.items()):
            fut.cancel()
        await asyncio.sleep(0)
