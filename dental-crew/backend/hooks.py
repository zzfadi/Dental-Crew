"""Lifecycle hooks: seed or migrate on start, register the job runners, mark stale runs."""
from __future__ import annotations

from pathlib import Path

from .core import drop_app, get_app
from .store import SeedError, build_seed, migrate_additive, migrate_runs_v2, migrate_settings_to_config, now_iso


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
    if not app.store.seeded():
        try:
            seed = build_seed(app.app_root, now_iso())
        except (SeedError, OSError, ValueError, KeyError) as exc:
            _degrade(app, ctx, f"seed failed: {exc}")
            return
        async with app.store.lock:
            app.store.apply_seed(seed)
    try:
        async with app.store.lock:
            # 0.4 first: back up data/kv to backups/pre-runs-v2/, then runs -> v2 (spec section 1).
            out = migrate_runs_v2(app.store, now_iso())
        if out["applied"]:
            ctx.logger.info("dental-crew: %d run(s) moved to run record v2", out["runs"])
        if migrate_settings_to_config(app.store):
            ctx.logger.info("dental-crew: test_data_root copied to data/config.json")
    except Exception as exc:  # noqa: BLE001 - a bad store must degrade, never stop the start
        _degrade(app, ctx, f"runs v2 migration failed: {type(exc).__name__}: {exc}")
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
        ctx.logger.info("dental-crew: %d run(s) marked failed/interrupted", flipped)
    if not app.engine.register():
        _degrade(app, ctx, "ctx.job is missing: the jobs permission is not granted, so AI runs cannot start")
    app.started = True


async def on_shutdown(ctx) -> None:
    app = get_app(ctx)
    await app.engine.shutdown()
    drop_app(ctx)
