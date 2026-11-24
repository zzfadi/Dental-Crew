"""Harness only (not shipped behaviour): the real backend on a temp data folder plus the harness page,
on one origin, so harness/live.mjs can check that real test-data images are served and drawn.
Run from dental-crew/ with the gateway Python:  .../bin/python3 ui/harness/live_server.py 8766"""
import asyncio
import shutil
import sys
import tempfile
from pathlib import Path

from aiohttp import web

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from backend import core, hooks, routes  # noqa: E402
from backend.tests.harness import build_http_app, make_ctx  # noqa: E402


async def main(port: int) -> None:
    tmp = Path(tempfile.mkdtemp(prefix="dc-live-"))
    ctx = make_ctx(tmp / "data")
    await hooks.on_startup(ctx)  # settings start empty, as right after install
    core.get_app(ctx).degraded = None  # harness only: the temp data folder is not <app>/data on purpose
    http = build_http_app(routes.register_routes(ctx), ctx)
    http.router.add_static("/", "/tmp/dc-harness")
    runner = web.AppRunner(http)
    await runner.setup()
    await web.TCPSite(runner, "127.0.0.1", port).start()
    print("live on", port, "data", tmp, flush=True)
    try:
        await asyncio.Event().wait()
    finally:
        await runner.cleanup()
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    asyncio.run(main(int(sys.argv[1]) if len(sys.argv) > 1 else 8766))
