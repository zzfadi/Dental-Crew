"""Harness only (not shipped): the real 0.4 backend on a temp data folder plus the harness page, on one origin.

The backend runs as installed, through hooks.on_startup and register_routes, on the fake ctx of
dental-dev/tests/harness.py: the host's real JobSDK, a fake ctx.turns that answers each action with a
fixed reply after LIVE_TURN_SECS (default 4) seconds, and a fake ctx.require_owner. No AI turn runs and
no gateway is called. GET/PUT /api/apps/dental-crew/config stands in for the gateway's config route
(K apps/routes_listing.py:459-530): it reads and writes data/config.json, answers {} when unset, and
does no schema check.

Run from dental-crew/ with the gateway Python:  <gateway python3.12> -s ../dental-dev/ui-harness/live_server.py 8766
Harness-only switches: POST /__harness/owner {"owner": false} makes the debug routes and the config PUT
answer 403 owner_only.
"""
import asyncio
import json
import os
import re
import sys
import tempfile
from pathlib import Path

from aiohttp import web

APP = Path(__file__).resolve().parents[2] / "dental-crew"
sys.path.insert(0, str(APP))
sys.path.insert(0, str(APP.parent / "dental-dev"))
from backend import checks, core, hooks, routes  # noqa: E402
from tests.harness import build_http_app, make_ctx  # noqa: E402

TURN_SECS = float(os.environ.get("LIVE_TURN_SECS", "4"))
STATIC = os.environ.get("HARNESS_OUT", "/tmp/v04-ui-harness")
PACKET = (APP.parent / "test-data" / "practice" / "claims" / "sample-001.md").read_text(encoding="utf-8")
SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>'


def block(value) -> str:
    return "Harness reply, not a model.\n```json\n" + json.dumps(value) + "\n```\n"


def fake_reply(text: str) -> str:
    """The reply each action's turn text asks for, so the backend's real parse and checks run."""
    if "Use the dental-image-analysis skill" in text:
        path = re.search(r'write image_path as this exact text \(a value to copy, not a file to open\): "([^"]+)"', text).group(1)
        kind = re.search(r"^Image \((xray|photo)\) \(open\)", text, re.M).group(1)
        return block({"image_path": path, "image_type": kind, "notes_considered": [],
                      "findings": [{"tooth": None, "tooth_universal": None, "finding": "Harness finding, not a model read",
                                    "confidence": "low", "location_note": "Whole image"}],
                      "follow_ups": ["Harness reply: a dentist reads the real image"], "disclaimer": checks.DISCLAIMER})
    if "Use the claim-packet skill" in text:
        return block({"markdown": PACKET})
    if "Portrait booth mode" in text:
        return block({"title": "Harness moonlight", "caption": "Scripted lighting for the browser test.",
                      "layers": [{"shape": "ellipse", "points": [[90 + 40*i, 200], [320 + 70*i, 760]],
                                  "color": "#ffc645", "opacity": .65, "blur": 12, "blend": "screen"} for i in range(4)]})
    if "Use the halloween-content skill" in text:
        return block({"title": "Moon Grin", "caption": "A grin for the moon.", "poem": "Bats fly by,\nstars up high.",
                      "costume": "A white suit with a big smile.", "svg": SVG, "footer": checks.HALLOWEEN_FOOTER})
    if "chart note draft" in text:
        return block({"title": "Chart note (harness)", "markdown": "Harness note, not a model.\n\n" + checks.DISCLAIMER})
    if "post-visit text message" in text:
        return block({"title": "Post-op message", "markdown": "Rest today. Call the office if worried."})
    if "harness fail" in text:  # a question with these words gets a reply with no json block: failed/no_output
        return "Harness reply with no result block."
    return block({"answer": "Harness answer, not a model. Findings are for dentist review."})


FAILING = set()  # session keys whose first ask said "harness fail": the 0.4.5 repair turn fails too


async def script(key, text, run_id):
    await asyncio.sleep(TURN_SECS)
    if "harness fail" in text:
        FAILING.add(key)
    if key in FAILING:
        return "Harness reply with no result block."
    return fake_reply(text)


async def main(port: int) -> None:
    tmp = Path(tempfile.mkdtemp(prefix="dc-live-"))
    ctx = make_ctx(tmp / "data")
    ctx.turns.script = script
    await hooks.on_startup(ctx)  # store and config start empty, as right after install
    core.get_app(ctx).degraded = None  # harness only: the temp data folder is not <app>/data on purpose
    cfg = ctx.data_dir / "config.json"

    async def config(request):
        if request.method == "GET":
            if not cfg.is_file():
                cfg.write_text("{}\n")
                return web.json_response({})
            return web.json_response(json.loads(cfg.read_text()))
        if not ctx.require_owner.owner:
            return web.json_response({"error": "owner only", "code": "owner_only"}, status=403)
        body = await request.json()
        if not isinstance(body, dict):
            return web.json_response({"error": "config must be a JSON object", "code": "body_not_object"}, status=400)
        cfg.write_text(json.dumps(body, indent=2) + "\n")
        return web.json_response({"ok": True, "name": "dental-crew"})

    async def owner(request):
        ctx.require_owner.owner = bool((await request.json()).get("owner"))
        return web.json_response({"owner": ctx.require_owner.owner})

    http = build_http_app(routes.register_routes(ctx), ctx, before=[
        ("GET", "/api/apps/dental-crew/config", config), ("PUT", "/api/apps/dental-crew/config", config),
        ("POST", "/__harness/owner", owner)])
    http.router.add_static("/", STATIC)
    runner = web.AppRunner(http)
    await runner.setup()
    await web.TCPSite(runner, "127.0.0.1", port).start()
    print("live on", port, "data", tmp, flush=True)
    try:
        await asyncio.Event().wait()
    finally:
        await hooks.on_shutdown(ctx)
        await runner.cleanup()


if __name__ == "__main__":
    asyncio.run(main(int(sys.argv[1]) if len(sys.argv) > 1 else 8766))
