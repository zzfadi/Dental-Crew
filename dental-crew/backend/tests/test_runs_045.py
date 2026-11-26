"""0.4.5 run rows (L1): post-turn failures, shutdown, job outcome, repair turn, run_end row,
cost fields, agent and model, run-folder pruning, scripted-model replies."""
from __future__ import annotations

import asyncio
import json
import os
import tempfile
import time
import unittest
from pathlib import Path

from backend import core, engine, hooks
from backend.tests.harness import APP_ROOT, make_ctx, wait_for
from backend.tests.test_backend import Base, reply

ASK = {"action": "ask", "patient_id": "P-006", "question": "Summarize the gum chart."}
GOOD = {"answer": "Gum pockets are 4-5 mm on the back teeth. Findings for dentist review."}


class RunBase(Base):
    async def asyncTearDown(self):
        await super().asyncTearDown()
        core.drop_app(self.ctx)

    async def run_ask(self):
        s, b = await self.start(**ASK)
        self.assertEqual(s, 202, b)
        return await self.finished(b["run"]["id"])


class TestRuns045(RunBase):
    async def test_throw_after_turn_fails_the_run(self):
        self.scripted(lambda: GOOD)

        def boom(*a):
            raise KeyError("gone")

        self.app.engine.save = None  # not callable: TypeError inside after_turn
        run = await self.run_ask()
        self.assertEqual((run["state"], run["error"]["code"], run["error_class"]), ("failed", "save_failed", "TypeError"))
        await self.job_status(run["id"], "failed")
        del self.app.engine.save
        self.app.engine._store_output = boom  # a throw while saving, store lock held
        self.scripted(self.result_block)
        s, b = await self.start(action="analyze_image", patient_id="P-001", image_id="IMG-001")
        run = await self.finished(b["run"]["id"])
        self.assertEqual((run["state"], run["error"]["code"]), ("failed", "save_failed"))

    def result_block(self):
        from backend.tests.test_backend import BATCH
        return json.loads((BATCH / "commons_basic_panoramic_radiograph.json").read_text())

    async def test_failed_run_fails_its_job_and_success_is_done(self):
        async def nothing(*a):
            return "no block"
        self.ctx.turns.script = nothing
        run = await self.run_ask()
        await self.job_status(run["id"], "failed")
        self.scripted(lambda: GOOD)
        run = await self.run_ask()
        self.assertEqual(run["state"], "succeeded")
        await self.job_status(run["id"], "done")

    async def test_one_repair_turn(self):
        replies = iter(["I forgot the block.", reply(GOOD)])

        async def script(key, text, run_id):
            return next(replies)
        self.ctx.turns.script = script
        run = await self.run_ask()
        self.assertEqual((run["state"], run.get("repaired")), ("succeeded", True))
        calls = self.ctx.turns.calls
        self.assertEqual(len(calls), 2)
        self.assertEqual(calls[0]["key"], calls[1]["key"])  # same session: image and skill stay
        self.assertIn("did not pass the app's check", calls[1]["text"])

    async def test_repair_that_fails_again_keeps_the_first_error(self):
        async def script(key, text, run_id):
            return reply({"answer": ""})
        self.ctx.turns.script = script
        run = await self.run_ask()
        self.assertEqual((run["state"], run["error"]["code"]), ("failed", "invalid_output"))
        self.assertEqual(len(self.ctx.turns.calls), 2)  # one repair, never more

    async def test_run_end_row_and_cost_fields(self):
        self.scripted(lambda: GOOD)
        run = await self.run_ask()
        self.assertIn(("run_end", "succeeded", run["id"]), self.ctx.audit.events)
        self.assertEqual(set(run["timing"]), {"queued_ms", "turn_ms", "save_ms", "total_ms"})
        self.assertTrue(all(isinstance(v, int) and v >= 0 for v in run["timing"].values()), run["timing"])
        self.assertEqual(set(run["size"]), {"message_chars", "result_chars"})
        self.assertGreater(run["size"]["message_chars"], 100)
        self.assertEqual(run["size"]["result_chars"], len(reply(GOOD)))
        self.assertIsNone(run["error_class"])
        self.assertEqual(run["scrub"], {"credentials_removed": 0, "urls_removed": 0})

        async def boom(*a):
            raise RuntimeError("provider died")
        self.ctx.turns.script = boom
        run = await self.run_ask()
        self.assertIn(("run_end", "failed", run["id"]), self.ctx.audit.events)
        self.assertEqual(run["error_class"], "RuntimeError")

    async def test_run_end_safe_without_audit(self):
        self.ctx.audit = None
        self.scripted(lambda: GOOD)
        self.assertEqual((await self.run_ask())["state"], "succeeded")

    async def test_agent_and_model(self):
        self.scripted(lambda: GOOD)
        run = await self.run_ask()
        pin = json.loads((APP_ROOT / "agents" / "quick-writer.json").read_text())["model"]
        self.assertEqual((run["agent"], run["model"]), ("quick-writer", pin))
        for action, agent in engine.AGENT_FOR.items():
            self.assertTrue((APP_ROOT / "agents" / f"{agent}.json").is_file(), action)
        self.assertIsNone(engine.pinned_model("no-such-agent"))

    async def test_shutdown_with_fresh_ctx_stops_live_turns(self):
        gate, stopped = asyncio.Event(), asyncio.Event()

        async def slow(*a):
            try:
                await gate.wait()
            except asyncio.CancelledError:
                stopped.set()
                raise
        self.ctx.turns.script = slow
        s, b = await self.start(**ASK)
        rid = b["run"]["id"]
        self.assertTrue(await wait_for(lambda: self.app.store.get("runs")[rid]["state"] == "running"))
        await hooks.on_shutdown(make_ctx(self.ctx.data_dir))  # the host's shutdown ctx is a new object
        self.assertTrue(await wait_for(stopped.is_set))


class TestTellOwner(RunBase):
    """Row 8: a bell note when a run ends, best effort, loopback gateway only."""

    def wire(self, origin="http://127.0.0.1:7777", token="tok", status=None):
        from backend import notify
        sent = []

        async def fake_post(o, t, note):
            sent.append((o, t, note))
            if status is not None:
                raise status
            return True

        async def app_token():
            return token

        self.ctx.gateway_origin = lambda: origin
        self.ctx.app_token = app_token
        real, notify.post_note = notify.post_note, fake_post
        self.addCleanup(setattr, notify, "post_note", real)
        return sent

    async def drain(self):
        await asyncio.gather(*list(self.app.engine.notes))

    async def test_success_and_failure_ring_once(self):
        sent = self.wire()
        self.scripted(lambda: GOOD)
        run = await self.run_ask()
        await self.drain()
        self.assertEqual(len(sent), 1)
        origin, token, note = sent[0]
        self.assertEqual((origin, token, note["channel"], note["url"]), ("http://127.0.0.1:7777", "tok", "runs", "/apps/dental-crew"))
        self.assertIn(run["id"], note["body"])
        self.assertIn("ready", note["title"])

        async def nothing(*a):
            return "no block"
        self.ctx.turns.script = nothing
        run = await self.run_ask()
        await self.drain()
        self.assertEqual(len(sent), 2)
        self.assertIn("failed", sent[1][2]["title"])
        self.assertIn(run["error"]["code"], sent[1][2]["body"])

    async def test_no_origin_or_token_skips_silently(self):
        for origin, token in (("", "tok"), ("http://example.com:80", "tok"), ("http://127.0.0.1:7777", "")):
            sent = self.wire(origin, token)
            self.scripted(lambda: GOOD)
            self.assertEqual((await self.run_ask())["state"], "succeeded")
            await self.drain()
            self.assertEqual(sent, [], origin)

    async def test_push_error_never_fails_the_run(self):
        sent = self.wire(status=OSError("refused"))
        self.scripted(lambda: GOOD)
        run = await self.run_ask()
        await self.drain()
        self.assertEqual((run["state"], len(sent)), ("succeeded", 1))
        self.assertEqual(self.store_run(run["id"])["state"], "succeeded")

    def store_run(self, rid):
        return self.app.store.get("runs")[rid]

    def test_cancel_and_restart_ends_get_no_note(self):
        from backend.notify import note_for
        self.assertIsNone(note_for({"state": "cancelled", "error": {"code": "cancelled_by_user"}}))
        self.assertIsNone(note_for({"state": "failed", "error": {"code": "interrupted"}}))
        self.assertIsNotNone(note_for({"state": "failed", "action": "ask", "id": "R-1", "error": {"code": "timeout"}}))

    def test_channel_is_declared(self):
        from backend.notify import CHANNEL
        manifest = json.loads((APP_ROOT / "app.json").read_text())
        self.assertEqual([c["id"] for c in manifest["notifications"]["channels"]], [CHANNEL])


class TestPrune(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.tmp = Path(tempfile.mkdtemp(prefix="dental-crew-prune-"))
        self.ctx = make_ctx(self.tmp / "data")
        self.app = core.get_app(self.ctx)
        self.runs = self.ctx.data_dir / "runs"
        self.runs.mkdir(parents=True)

    async def asyncTearDown(self):
        core.drop_app(self.ctx)

    def folder(self, name, old):
        d = self.runs / name
        d.mkdir()
        (d / "reply.txt").write_text("x")
        if old:
            t = time.time() - 40 * 86400
            for p in (d / "reply.txt", d):
                os.utime(p, (t, t))
        return d

    async def test_sweep_prunes_only_old_run_folders_inside_data(self):
        old_rec, keep_rec = "R-" + "a" * 12, "R-" + "b" * 12
        old_at = "2020-01-01T00:00:00+00:00"
        async with self.app.store.lock:
            self.app.store.put("runs", {
                old_rec: {"id": old_rec, "state": "succeeded", "created_at": old_at},
                keep_rec: {"id": keep_rec, "state": "succeeded", "created_at": engine.now_iso()}})
        a = self.folder(old_rec, old=False)          # record past 30 days: folder goes with it
        b = self.folder(keep_rec, old=True)          # record kept: folder kept, however old
        c = self.folder("R-" + "c" * 12, old=True)   # no record, old: goes
        d = self.folder("R-" + "d" * 12, old=False)  # no record, fresh (being created): kept
        e = self.folder("notes", old=True)           # not a run folder name: kept
        outside = self.tmp / "outside"
        outside.mkdir()
        (outside / "keep.txt").write_text("x")
        (self.runs / ("R-" + "e" * 12)).symlink_to(outside)  # a link out of data/: never followed
        await self.app.engine.sweep()
        self.assertEqual([p.exists() for p in (a, b, c, d, e)], [False, True, False, True, True])
        self.assertTrue((outside / "keep.txt").exists())
        self.assertEqual(set(self.app.store.get("runs")), {keep_rec})

    async def test_sweep_with_no_runs_folder(self):
        self.runs.rmdir()
        self.assertEqual(await self.app.engine.sweep(), 0)


SCRIPT = {"replies": [{"when": "Run id: ", "text": reply(GOOD)}]}


class TestScriptedModel(unittest.TestCase):
    """The gateway's scripted stand-in model (K testing/scripted_replies.py, docs/scripted-test-model.md)."""

    def test_script_reply_passes_our_check(self):
        from kiro_crew.testing.scripted_replies import parse_script
        got = parse_script(json.dumps(SCRIPT), "replies.json").reply_for("s1", "... Run id: R-0. ...")
        self.assertEqual(engine.check_answer(engine.last_json_block(got.text)), None)

    @unittest.skipUnless(os.environ.get("DENTAL_SMOKE_DIR"), "opt-in: set DENTAL_SMOKE_DIR to write a smoke kit")
    def test_write_smoke_kit(self):
        """Writes replies.json and a scripted-model launcher. The live run (throwaway gateway,
        install, enable, one ask run) is the owner's step: see the printed lines."""
        import sys
        out = Path(os.environ["DENTAL_SMOKE_DIR"])
        out.mkdir(parents=True, exist_ok=True)
        (out / "replies.json").write_text(json.dumps(SCRIPT, indent=2))
        launcher = out / "scripted-model"
        launcher.write_text(f"#!/bin/sh\nexec {sys.executable} -m kiro_crew.testing.fake_acp_backend \"$@\"\n")
        launcher.chmod(0o755)
        print(f"\nexport KIROCREW_HOME={out}/home KIRO_HOME={out}/home/kiro "
              f"KIROCREW_KIRO_BIN={launcher} KIROCREW_FAKE_ACP_SCRIPT={out}/replies.json\nkirocrew gateway")


if __name__ == "__main__":
    unittest.main()
