"""Lifecycle hooks: empty start (old data moved aside), register the job runners, mark stale runs."""
from __future__ import annotations

from pathlib import Path

from .core import drop_app, get_app, stored_app
from .store import empty_start, migrate_settings_to_config, now_iso


def _degrade(app, ctx, reason: str) -> None:
    app.degraded = reason
    health = getattr(ctx, "health", None)
    if health is not None and hasattr(health, "mark_degraded"):
        health.mark_degraded(reason)


async def on_startup(ctx) -> None:
    app = get_app(ctx)
    # Our files live in <app root>/data; the agents' agentReadOnlyDirs are relative to it.
    if Path(ctx.data_dir).resolve() != (app.app_root / "data").resolve():
        _degrade(app, ctx, f"data folder {ctx.data_dir} is not {app.app_root / 'data'}")
    try:
        # Keep the test-data folder setting, then move any pre-0.4 store aside and start empty.
        if migrate_settings_to_config(app.store):
            ctx.logger.info("dental-crew: test_data_root copied to data/config.json")
        async with app.store.lock:
            moved = empty_start(app.store, now_iso())
        if moved:
            ctx.logger.info("dental-crew: pre-0.4 data moved to %s; the app starts empty", moved)
    except Exception as exc:  # noqa: BLE001 - a bad store must degrade, never stop the start
        _degrade(app, ctx, f"empty start failed: {type(exc).__name__}: {exc}")
    flipped = await app.engine.sweep()
    if flipped:
        ctx.logger.info("dental-crew: %d run(s) marked failed/interrupted", flipped)
    if not app.engine.register():
        _degrade(app, ctx, "ctx.job is missing: the jobs permission is not granted, so AI runs cannot start")
    app.started = True


async def on_shutdown(ctx) -> None:
    app = stored_app(ctx)  # not get_app: a fresh shutdown ctx would build an App with no live turns
    await app.engine.shutdown()
    drop_app(ctx)
