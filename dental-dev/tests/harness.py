"""Fake ctx and an aiohttp server that dispatches like kiro_crew's route_registry."""
from __future__ import annotations

import asyncio
import json
import logging
import os
import tempfile
from pathlib import Path
from types import SimpleNamespace

from aiohttp import web
from aiohttp.test_utils import TestClient, TestServer

from kiro_crew.apps.route_registry import _compile_pattern, _has_params, _route_fields

REPO = Path(__file__).resolve().parents[2]
APP_ROOT = REPO / "dental-crew"  # 0.4.5: the tests live outside the app folder, so install does not copy them
TEST_DATA = REPO / "test-data"


class FakeStorage:
    """Same contract as AppStorage: data/kv/<key>.json, atomic set."""

    def __init__(self, data_dir: Path):
        self.kv = Path(data_dir) / "kv"
        self.writes: list[str] = []
        self.run_states: dict[str, list[str]] = {}

    def get(self, key):
        p = self.kv / f"{key}.json"
        return json.loads(p.read_text()) if p.is_file() else None

    def set(self, key, value):
        self.kv.mkdir(parents=True, exist_ok=True)
        fd, tmp = tempfile.mkstemp(dir=self.kv)
        with os.fdopen(fd, "w") as f:
            json.dump(value, f)
        os.replace(tmp, self.kv / f"{key}.json")
        self.writes.append(str(self.kv / f"{key}.json"))
        if key.startswith("runs."):
            seen = self.run_states.setdefault(key[len("runs."):], [])
            if not seen or seen[-1] != value["state"]:
                seen.append(value["state"])

    def delete(self, key):
        p = self.kv / f"{key}.json"
        if not p.is_file():
            return False
        p.unlink()
        return True

    def list_keys(self):
        return sorted(p.stem for p in self.kv.glob("*.json")) if self.kv.is_dir() else []


class FakeAudit:
    def __init__(self):
        self.events: list[tuple[str, str, str]] = []

    def record(self, operation, outcome, *, resources="", error=""):
        self.events.append((operation, outcome, resources))


class FakeScrub:
    def outbound(self, text):
        return SimpleNamespace(text=text.replace("SECRET", "[redacted]"), credentials_removed=0,
                               urls_removed=0, redacted="SECRET" in text)


class FakeHealth:
    def __init__(self):
        self.reasons: list[str] = []

    def mark_degraded(self, reason):
        self.reasons.append(reason)


class FakeTurns:
    """ctx.turns stand-in. `script` is an async callable (key, text, run_id) -> reply.
    run_oneshot records key None and agent "kirocrew-lite", as the SDK runs it."""

    def __init__(self):
        self.calls: list[dict] = []
        self.script = None

    async def run(self, key, text, *, agent="", timeout_secs=None, cancel_ack_secs=5.0):
        run_id = text.split("Run id: ", 1)[1].split(".", 1)[0]
        self.calls.append({"key": key, "text": text, "agent": agent, "timeout_secs": timeout_secs, "run_id": run_id})
        if timeout_secs is None:
            return await self.script(key, text, run_id)
        return await asyncio.wait_for(self.script(key, text, run_id), timeout_secs)  # the SDK's own budget

    async def run_oneshot(self, prompt, *, label="oneshot"):
        run_id = prompt.split("Run id: ", 1)[1].split(".", 1)[0]
        self.calls.append({"key": None, "text": prompt, "agent": "kirocrew-lite", "label": label,
                           "timeout_secs": None, "run_id": run_id})
        return await self.script(None, prompt, run_id)


class FakeOwner:
    """ctx.require_owner stand-in: None for an owner request, else a 403 owner_only response,
    the shape K dashboard/handlers/_shared.require_owner_dashboard_request returns."""

    def __init__(self):
        self.owner = True
        self.asked: list[str] = []

    async def __call__(self, request, operation):
        self.asked.append(operation)
        if self.owner:
            return None
        return web.json_response({"error": "owner only", "code": "owner_only"}, status=403)


def fake_untrusted():
    """ctx.untrusted with the host's real screen, neutralizer and fence; record_dropped only lists,
    so a test never writes the owner's security event log."""
    from kiro_crew.apps.untrusted_text_sdk import UntrustedTextSDK

    class FakeUntrusted(UntrustedTextSDK):
        __slots__ = ("dropped",)

        def __init__(self):
            super().__init__("dental-crew")
            self.dropped: list[dict] = []

        def record_dropped(self, surface, *, session_key="", sample=""):
            self.dropped.append({"surface": surface, "session_key": session_key, "sample": sample})

    return FakeUntrusted()


def make_ctx(data_dir: Path, jobs: bool = True, untrusted: bool = True):
    """A fake ctx with the host's real JobSDK on its own data folder (as /tmp/v04-probe/p1).
    untrusted=False is an older host with no ctx.untrusted."""
    from kiro_crew.apps.job_sdk import JobSDK

    data_dir = Path(data_dir)
    ctx = SimpleNamespace(name="dental-crew", data_dir=data_dir, storage=FakeStorage(data_dir),
                          audit=FakeAudit(), scrub=FakeScrub(), health=FakeHealth(), turns=FakeTurns(),
                          job=JobSDK("dental-crew", data_dir) if jobs else None, require_owner=FakeOwner(),
                          logger=logging.getLogger("test.dental-crew"), config={})
    if untrusted:
        ctx.untrusted = fake_untrusted()
    return ctx


def set_root(ctx, root) -> None:
    """What the gateway's PUT /api/apps/dental-crew/config writes: data/config.json, unchecked."""
    p = Path(ctx.data_dir) / "config.json"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps({"test_data_root": str(root)}, indent=2) + "\n")


def build_http_app(routes, ctx, before=()) -> web.Application:
    """*before*: (method, path, handler) routes added first, e.g. a stand-in for a gateway route."""
    table = []
    for r in routes:
        fields = _route_fields(r)
        assert fields is not None, f"route_registry would skip {r!r}"
        method, path, handler = fields
        compiled = _compile_pattern(path) if _has_params(path) else None
        table.append((method, path, handler, compiled))

    async def dispatch(request: web.Request):
        path = "/" + request.match_info.get("path", "")
        for method, p, handler, compiled in table:
            if method == request.method and p == path and compiled is None:
                return await handler(request, ctx)
        for method, p, handler, compiled in table:
            if method != request.method or compiled is None:
                continue
            m = compiled[0].match(path)
            if m:
                for name, value in zip(compiled[1], m.groups()):
                    request.match_info[name] = value
                return await handler(request, ctx)
        return web.json_response({"error": "not found"}, status=404)

    http = web.Application()
    for method, path, handler in before:
        http.router.add_route(method, path, handler)
    http.router.add_route("*", "/api/apps/dental-crew/{path:.*}", dispatch)
    return http


async def make_client(routes, ctx) -> TestClient:
    client = TestClient(TestServer(build_http_app(routes, ctx)))
    await client.start_server()
    return client


async def wait_for(pred, timeout=5.0):
    loop = asyncio.get_running_loop()
    end = loop.time() + timeout
    while loop.time() < end:
        if pred():
            return True
        await asyncio.sleep(0.01)
    return False
