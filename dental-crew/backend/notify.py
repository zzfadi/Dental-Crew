"""Tell the owner when a run ends: one bell note through the gateway's own push route.

0.13.1 has no ctx helper for a bell note. The only path is an HTTP POST to
/api/notifications/push on the gateway's own loopback origin with this app's token
(K dashboard/handlers/notifications_push.py:70-230, K apps/context.py app_token and
gateway_origin). The channel is declared in app.json notifications.channels.
Best effort: no origin or token means skip, and any failure is logged and dropped,
so a run never fails because of it.
"""
from __future__ import annotations

import re

import aiohttp

CHANNEL = "runs"
PUSH_PATH = "/api/notifications/push"
# gateway_origin() answers http://127.0.0.1:<port> or http://[::1]:<port>, else "".
LOOPBACK = re.compile(r"http://(?:127\.0\.0\.1|\[::1\]):\d{1,5}")
TIMEOUT_SECS = 5
SKIP_CODES = ("interrupted", "gateway_restart", "cancelled_by_user")  # a restart sweep would ring once per run

LABELS = {"analyze_image": "Image reading", "draft_claim_packet": "Claim packet", "draft_note": "Chart note",
          "draft_post_op": "Post-op note", "halloween": "Pumpkin portrait", "ask": "Ask Kiro"}


def note_for(run: dict) -> dict | None:
    """The bell note for a finished run, or None when this end needs none."""
    state = run.get("state")
    code = (run.get("error") or {}).get("code")
    if state not in ("succeeded", "failed") or code in SKIP_CODES:
        return None
    what = LABELS.get(run.get("action"), "AI run")
    if state == "succeeded":
        title, body = f"Dental Crew: {what} is ready", f"Run {run.get('id')} finished. Review the draft in Dental."
    else:
        title, body = f"Dental Crew: {what} failed", f"Run {run.get('id')} failed ({code}). Open Dental to try again."
    return {"channel": CHANNEL, "title": title, "body": body, "url": "/apps/dental-crew"}


async def tell_owner(ctx, run: dict) -> bool:
    """Push the note for *run*. True when the gateway took it; never raises."""
    note = note_for(run)
    if note is None:
        return False
    try:
        origin = ctx.gateway_origin() if callable(getattr(ctx, "gateway_origin", None)) else ""
        if not isinstance(origin, str) or not LOOPBACK.fullmatch(origin):
            return False  # no base URL: skip silently
        token = await ctx.app_token() if callable(getattr(ctx, "app_token", None)) else ""
        if not token:
            return False  # app not enabled, or no token here: skip silently
        return await post_note(origin, token, note)
    except Exception as exc:  # noqa: BLE001 - best effort, never fails a run
        logger = getattr(ctx, "logger", None)
        if logger is not None:
            logger.warning("run %s: owner note not sent: %s", run.get("id"), type(exc).__name__)
        return False


async def post_note(origin: str, token: str, note: dict) -> bool:
    """The app's one outbound HTTP call (pinned by TestStaticRules): loopback gateway only."""
    if not LOOPBACK.fullmatch(origin):
        raise ValueError("not the gateway's loopback origin")
    timeout = aiohttp.ClientTimeout(total=TIMEOUT_SECS)
    async with aiohttp.ClientSession(timeout=timeout) as s:
        async with s.post(origin + PUSH_PATH, params={"token": token}, json=note, allow_redirects=False) as r:
            return 200 <= r.status < 300
