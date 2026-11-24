"""Lifecycle hooks: seed on first start, sweep stale runs, cancel runs on shutdown."""
from __future__ import annotations

from pathlib import Path

from .core import drop_app, get_app
from .store import SeedError, build_seed, migrate_additive, now_iso


def _degrade(app, ctx, reason: str) -> None:
    app.degraded = reason
    health = getattr(ctx, "health", None)
    if health is not None and hasattr(health, "mark_degraded"):
        health.mark_degraded(reason)


async def on_startup(ctx) -> None:
    app = get_app(ctx)
    # The MCP server finds <app root>/data from its own path; it must be ctx.data_dir.
    if Path(ctx.data_dir).resolve() != (app.app_root / "data").resolve():
        _degrade(app, ctx, f"data folder {ctx.data_dir} is not {app.app_root / 'data'}; MCP saves would be lost")
    if not app.store.seeded():
        try:
            seed = build_seed(app.app_root, now_iso())
        except (SeedError, OSError, ValueError, KeyError) as exc:
            _degrade(app, ctx, f"seed failed: {exc}")
            return
        async with app.store.lock:
            app.store.apply_seed(seed)
    else:
        # Additive migration to a newer fixture (review r5 #10): add new patients and images only.
        try:
            seed = build_seed(app.app_root, now_iso())
            async with app.store.lock:
                out = migrate_additive(app.store, seed, now_iso())
            if out["applied"]:
                ctx.logger.info("dental-crew: migration added %d patient(s), %d image(s)",
                                len(out["patients"]), len(out["images"]))
        except Exception as exc:  # noqa: BLE001 - a bad store must degrade, never stop the start or the sweep
            _degrade(app, ctx, f"migration failed: {type(exc).__name__}: {exc}")
    flipped = await app.engine.sweep()
    if flipped:
        ctx.logger.info("dental-crew: %d run(s) marked failed/gateway_restart", flipped)
    app.started = True


async def on_shutdown(ctx) -> None:
    app = get_app(ctx)
    await app.engine.shutdown()
    drop_app(ctx)
