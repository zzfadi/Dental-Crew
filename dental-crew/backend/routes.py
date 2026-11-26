"""In-process routes (API section 3), mounted at /api/apps/dental-crew/.

register_routes(ctx) is called sync and returns a list of objects with
method, path and handler attributes (kiro_crew/apps/route_registry.py:43-66,
:189, :200). Each handler is async and takes (request, ctx).
"""
from __future__ import annotations

import asyncio
import re
import secrets
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path
from typing import Any, Callable

from aiohttp import web

from .core import LICENSE_URLS, PATIENT_TAG, ApiError, check_root, get_app, safe_url, view_label
from .engine import ACTIONS, LIVE
from .store import RUN_ID, STORE_VERSION, SeedError, remove_run_dir, norm_test_path, build_seed, now_iso, review_of

MAX_IMAGE_BYTES = 15 * 1024 * 1024
FACT_LABEL = "Demo only. Not FDA-cleared. Not for clinical decisions."
#: The agent backends that apply our agent files (model pin, tools list, prompt). By source reading,
#: claude, codex and copilot drop them (K agent_sdk/spec_builtin_tools.py:4-21, model_scope.py:91-122).
#: shortcut: not yet confirmed by a live run on another backend; the owner runs that check.
AGENT_BACKENDS = ("kas", "kiro")


@dataclass(frozen=True)
class Route:
    method: str
    path: str
    handler: Callable[..., Any]


_TABLE: list[tuple[str, str, Callable]] = []


def route(method: str, path: str, raw_body: bool = False):
    """raw_body: the handler reads the request body itself (a binary upload), so none is parsed here."""
    def deco(fn):
        async def handler(request: web.Request, ctx) -> web.Response:
            app = get_app(ctx)
            try:
                body: dict = {}
                if method in ("POST", "PUT", "PATCH") and not raw_body:
                    try:
                        body = await request.json() if request.can_read_body else {}
                    except (ValueError, UnicodeDecodeError):
                        raise ApiError(400, "bad_request", "The request body is not JSON.")
                    if not isinstance(body, dict):
                        raise ApiError(400, "bad_request", "The request body must be a JSON object.")
                out = await fn(app, request, body)
                if isinstance(out, web.StreamResponse):  # the host's own refusal (ctx.require_owner)
                    return out
                status, payload = out
                return web.json_response(payload, status=status)
            except ApiError as e:
                out = {"error": e.message, "code": e.code}
                if e.details:
                    out["details"] = e.details
                return web.json_response(out, status=e.status)

        handler.__name__ = fn.__name__
        _TABLE.append((method, path, handler))
        return fn

    return deco


def register_routes(ctx) -> list[Route]:
    return [Route(m, p, h) for m, p, h in _TABLE]


# -- helpers ----------------------------------------------------------------

async def _owner_only(app, request, operation: str = "debug"):
    """None for the dashboard owner, else the refusal to return (ctx.require_owner, K apps/context.py:187-210).
    The only real permission check: the body's user_id is a demo identity, never trusted for access.
    A ctx with no gate (an older host) refuses with 403."""
    gate = getattr(app.ctx, "require_owner", None)
    if gate is None:
        raise ApiError(403, "owner_only", "Only the Kiro Crew owner can do this.")
    return await gate(request, operation)


def owner_route(operation: str):
    """Wrap a route handler so ctx.require_owner runs before it reads the body's demo identity."""
    def wrap(fn):
        async def gated(app, request, body):
            denied = await _owner_only(app, request, operation)
            return denied if denied is not None else await fn(app, request, body)
        gated.__name__ = fn.__name__
        return gated
    return wrap


def need(body: dict, field: str, kind=str):
    if body.get(field) is None:
        raise ApiError(400, "missing_field", f"Please fill in {field}.", field=field)
    if not isinstance(body[field], kind):
        raise ApiError(400, "bad_request", f"{field} has the wrong type.", field=field)
    return body[field]


def opt(body: dict, field: str, kind=str):
    v = body.get(field)
    if v is not None and not isinstance(v, kind):
        raise ApiError(400, "bad_request", f"{field} has the wrong type.", field=field)
    return v


def get_or_404(coll: dict, key: str, kind: str) -> dict:
    if key not in coll:
        raise ApiError(404, "not_found", f"That {kind.replace('_', ' ')} is not on file.", kind=kind)
    return coll[key]


def patient_name(p: dict | None) -> str | None:
    return f"{p['first_name']} {p['last_name']}" if p else None


def drafts_for(findings: dict, **match) -> int:
    return sum(1 for f in findings.values() if f["state"] == "draft"
               and all(f.get(k) == v for k, v in match.items()))


def claim_findings(app, claim: dict) -> list[dict]:
    return [f for a in app.claim_analyses(claim) for f in findings_of(app, a)]


def mi(request: web.Request, name: str) -> str:
    return request.match_info.get(name, "")


def parse_date(value: str | None, default: str) -> str:
    if not value:
        return default
    try:
        date.fromisoformat(value)
    except ValueError:
        raise ApiError(400, "bad_request", "Dates look like 2026-11-23.")
    return value


# -- 3.1 health, practice, settings, context -------------------------------

@route("GET", "/health")
async def health(app, request, body):
    from .portrait import PILLOW_ERROR
    meta, s = app.store.get("meta"), app.settings()
    root = s.get("test_data_root") or ""
    try:  # pre-check #4: the same check_root every file read uses
        root_ok = bool(root) and bool(check_root(root))
    except ApiError:
        root_ok = False
    return 200, {"ok": meta.get("store_version") == STORE_VERSION and app.degraded is None, "synthetic": True,
                 "store_version": meta.get("store_version"), "seeded_at": meta.get("seeded_at"),
                 "fixture_schema": meta.get("fixture_schema"), "test_data_root_set": bool(root),
                 "test_data_root_ok": root_ok, "runs_active": app.engine.active_count(),
                 "jobs_ok": app.engine.jobs is not None, "degraded": app.degraded,
                 "pillow_ok": PILLOW_ERROR is None, "pillow_error": PILLOW_ERROR,
                 "agent_backends": list(AGENT_BACKENDS)}


@route("GET", "/practice")
async def practice(app, request, body):
    p = app.store.get("practice")
    return 200, {"synthetic": True, **{k: p.get(k) for k in
                                       ("notice", "practice", "today", "week", "providers", "staff", "chairs")}}


# 0.4: GET/PUT /settings and /context are gone. Settings are the gateway's
# GET/PUT /api/apps/dental-crew/config (spec section 7); core.App.settings() reads it.


# -- 3.2 huddle and counts --------------------------------------------------

@route("GET", "/huddle")
async def huddle(app, request, body):
    pr = app.store.get("practice")
    day = parse_date(request.query.get("date"), pr["today"])
    patients, findings = app.store.get("patients"), app.store.get("findings")
    plans = app.store.get("plans").values()
    appts = sorted((a for a in app.store.get("appointments").values()
                    if a["start"][:10] == day and a["status"] != "cancelled"),
                   key=lambda a: (a["start"], a["chair_id"]))
    rows, seen, alerts = [], set(), 0
    for a in appts:
        p = patients.get(a["patient_id"])
        flags = []
        if a["status"] in ("unconfirmed", "scheduled"):
            flags.append("unconfirmed")
        if p and any(i.get("taken_on") == day for i in p["images"]):
            flags.append("new_image")
        if drafts_for(findings, patient_id=a["patient_id"]):
            flags.append("ai_draft")
        if any(t["patient_id"] == a["patient_id"] and i["status"] in ("planned", "scheduled")
               for t in plans for ph in t["phases"] for i in ph["items"]):
            flags.append("plan_today")
        if p and p.get("recall_due") and p["recall_due"] <= day:
            flags.append("recall_due")
        alerts += len(p["medical_alerts"]) if p else 0
        seen.add(a["patient_id"])
        rows.append({"appointment": a, "patient": {"id": p["id"], "name": patient_name(p), "age": p["age"]} if p else None,
                     "alerts": p["medical_alerts"] if p else [], "flags": flags})
    claims, messages = app.store.get("claims"), app.store.get("messages")
    needs = []
    # Only patients seen that day, like stats.ai_drafts; name and image label for the huddle (UX review point 1).
    for pid in sorted(p for p in seen if p):
        by_img: dict = {}
        for f in findings.values():
            if f["state"] == "draft" and f["patient_id"] == pid:
                by_img[f["image_id"]] = by_img.get(f["image_id"], 0) + 1
        imgs = {i["id"]: i for i in patients[pid]["images"]} if pid in patients else {}
        needs += [{"kind": "ai_draft", "patient_id": pid, "image_id": i, "count": n,
                   "patient_name": patient_name(patients.get(pid)),
                   "image_type": imgs.get(i, {}).get("type"), "taken_on": imgs.get(i, {}).get("taken_on")}
                  for i, n in by_img.items()]
    needs += [{"kind": "claim_draft", "claim_id": c["id"]} for c in claims.values()
              if (c.get("packet") or {}).get("state") == "draft"]
    needs += [{"kind": "message_draft", "message_id": m["id"]} for m in messages.values()
              if m["status"] == "draft"]
    d = date.fromisoformat(day)
    return 200, {
        "synthetic": True, "date": day,
        "closed": day in pr["practice"].get("closed_dates", []) or d.weekday() >= 5,
        "stats": {"appointments": len(rows),
                  "unconfirmed": sum(1 for r in rows if "unconfirmed" in r["flags"]),
                  "alerts": alerts,
                  "ai_drafts": sum(drafts_for(findings, patient_id=pid) for pid in seen),
                  "claims_to_review": sum(1 for c in claims.values() if (c.get("packet") or {}).get("state") == "draft"),
                  "recalls_due": sum(1 for m in messages.values() if m["kind"] == "recall"
                                     and m["status"] == "to_send" and m.get("due", "9999") <= day)},
        "appointments": rows, "needs_you": needs}


@route("GET", "/counts")
async def counts(app, request, body):
    return 200, {"findings_draft": drafts_for(app.store.get("findings")),
                 "claims_draft": sum(1 for c in app.store.get("claims").values()
                                     if (c.get("packet") or {}).get("state") == "draft"),
                 "messages_draft": sum(1 for m in app.store.get("messages").values()
                                       if m["status"] == "draft"),
                 "runs_active": app.engine.active_count()}


# -- 3.3 patients -----------------------------------------------------------

@route("GET", "/patients")
async def list_patients(app, request, body):
    q = (request.query.get("q") or "").lower()
    prov = request.query.get("provider_id")
    has_alert = request.query.get("has_alert") == "true"
    findings, appts = app.store.get("findings"), app.store.get("appointments").values()
    today = app.store.get("practice")["today"]
    out = []
    for p in app.store.get("patients").values():
        hay = [p["first_name"], p["last_name"], p.get("preferred_name") or "", p["id"]]
        if q and not any(q in h.lower() for h in hay):
            continue
        if prov and p["primary_provider_id"] != prov:
            continue
        if has_alert and not p["medical_alerts"]:
            continue
        nxt = min((a for a in appts if a["patient_id"] == p["id"] and a["start"][:10] >= today
                   and a["status"] not in ("cancelled", "done", "no_show")),
                  key=lambda a: a["start"], default=None)
        out.append({"id": p["id"], "name": patient_name(p), "preferred_name": p.get("preferred_name"),
                    "age": p["age"], "primary_provider_id": p["primary_provider_id"],
                    "alerts": len(p["medical_alerts"]),
                    "next_appointment": {"id": nxt["id"], "start": nxt["start"]} if nxt else None,
                    "recall_due": p.get("recall_due"), "images": len(p["images"]),
                    "findings_draft": drafts_for(findings, patient_id=p["id"]), "synthetic": True})
    out.sort(key=lambda r: (r["name"].split(" ")[-1], r["name"]))
    return 200, {"synthetic": True, "patients": out}


@route("GET", "/patients/{patient_id}")
async def get_patient(app, request, body):
    p = app.patient(mi(request, "patient_id"))
    findings = app.store.get("findings")
    images = []
    for img in p["images"]:
        cur = app.current_analysis(img["id"])
        images.append({"image": img, "current_analysis_id": cur["id"] if cur else None,
                       "findings_draft": drafts_for(findings, image_id=img["id"])})
    return 200, {
        "synthetic": True, "patient": p,
        "treatment_plans": [t for t in app.store.get("plans").values() if t["patient_id"] == p["id"]],
        "appointments": sorted((a for a in app.store.get("appointments").values() if a["patient_id"] == p["id"]),
                               key=lambda a: a["start"]),
        "claims": [{"id": c["id"], "status": c["status"], "carrier": c["carrier"], "updated_on": c["updated_on"]}
                   for c in app.store.get("claims").values() if c["patient_id"] == p["id"]],
        "images": images,
        # d-wire (review r5 #7): synthetic files whose manifest label ends "patient: <this id>".
        "files": [{"path": "test-data/" + e["path"], "type": e["type"], "labels": e["labels"]}
                  for e in app.manifest_entries()
                  if e["type"] in ("note", "result") and (t := PATIENT_TAG.search(e["labels"])) and t.group(1) == p["id"]]}


@route("GET", "/credits")
async def credits(app, request, body):
    """About -> Credits, from manifest.json at runtime (review r5 #14). 409 while the folder is unset."""
    app.test_root()
    groups: dict = {}
    for e in app.manifest_entries():
        if e["type"] not in ("xray", "photo"):
            continue
        key = (e.get("author") or "", e["license"])
        g = groups.setdefault(key, {"author": key[0] or None, "license": e["license"],
                                    "license_url": LICENSE_URLS.get(e["license"]),
                                    "source_url": safe_url(e.get("source_url")), "images": 0})
        g["images"] += 1
    return 200, {"credits": sorted(groups.values(), key=lambda g: -g["images"]),
                 "note": "Images resized, metadata removed."}


@route("POST", "/patients/{patient_id}/notes")
async def add_note(app, request, body):
    uid, role = app.user(body)
    pid = mi(request, "patient_id")
    app.patient(pid)
    kind = need(body, "kind")
    if kind not in ("clinical", "admin", "plan"):
        raise ApiError(400, "bad_request", "kind must be clinical, admin or plan.", field="kind")
    app.allow(role, "note_admin" if kind == "admin" else "note_clinical", "note_add", pid)
    title, text = need(body, "title"), need(body, "text")
    if len(text) > 20000 or len(title) > 200:
        raise ApiError(400, "too_long", "That note is too long (20 000 characters at most).")
    note = {"id": "N-" + secrets.token_hex(4), "date": now_iso()[:10], "author_id": uid, "kind": kind,
            "title": title, "text": text, "state": "final", "source": "human"}
    async with app.store.lock:
        patients = app.store.get("patients")
        patients[pid]["notes"].append(note)
        app.store.put("patients", patients)
    app.audit("note_add", "completed", note["id"])
    return 201, {"note": note}


@route("POST", "/patients/{patient_id}/images")
async def attach_image(app, request, body):
    uid, role = app.user(body)
    pid = mi(request, "patient_id")
    app.patient(pid)
    path, kind = need(body, "path"), need(body, "type")
    taken_on = parse_date(opt(body, "taken_on"), app.store.get("practice")["today"])
    if kind not in ("xray", "photo") or Path(path).suffix.lower() not in (".jpg", ".jpeg", ".png"):
        raise ApiError(400, "bad_type", "Only an X-ray or photo in .jpg, .jpeg or .png.")
    path = app.canonical_test_path(path)  # one spelling per file: no ./, .. or missing prefix copies
    listed = {norm_test_path(e["path"])[len("test-data/"):] for e in app.manifest_entries() if e["type"] in ("xray", "photo")}
    if path[len("test-data/"):] not in listed:  # pre-check 0.3.0 #8: no manifest entry, no credit
        raise ApiError(400, "not_in_manifest", "That file is not listed in test-data/manifest.json.")
    async with app.store.lock:
        patients = app.store.get("patients")
        if any(norm_test_path(i["path"]) == path for i in patients[pid]["images"]):
            raise ApiError(409, "already_attached", "That image is already in this chart.")
        img = {"id": "IMG-" + secrets.token_hex(4), "path": path, "type": kind, "taken_on": taken_on,
               "result_path": None, "demo_link": True}
        patients[pid]["images"].append(img)
        app.store.put("patients", patients)
    app.audit("image_attach", "completed", img["id"])
    return 201, {"image": img}


# -- 3.4 appointments and plans ---------------------------------------------

APPT_MOVES = {"scheduled": {"confirmed", "cancelled"}, "unconfirmed": {"confirmed", "cancelled"},
              "confirmed": {"checked_in", "cancelled", "no_show"}, "checked_in": {"in_chair"},
              "in_chair": {"done"}}


@route("GET", "/appointments")
async def list_appointments(app, request, body):
    week = app.store.get("practice")["week"]
    lo = parse_date(request.query.get("from"), week["start"])
    hi = parse_date(request.query.get("to"), week["end"])
    patients = app.store.get("patients")
    out = []
    for a in app.store.get("appointments").values():
        if not lo <= a["start"][:10] <= hi:
            continue
        if any(request.query.get(k) and a.get(k) != request.query.get(k)
               for k in ("chair_id", "provider_id", "patient_id")):
            continue
        p = patients.get(a["patient_id"])
        out.append({**a, "patient_name": patient_name(p), "alerts": len(p["medical_alerts"]) if p else 0})
    out.sort(key=lambda a: a["start"])
    return 200, {"synthetic": True, "appointments": out}


@route("PATCH", "/appointments/{appointment_id}")
async def patch_appointment(app, request, body):
    uid, role = app.user(body)
    status = need(body, "status")
    async with app.store.lock:
        appts = app.store.get("appointments")
        a = get_or_404(appts, mi(request, "appointment_id"), "appointment")
        if status not in APPT_MOVES.get(a["status"], set()):
            raise ApiError(409, "conflict", f"An appointment that is {a['status']} cannot become {status}.",
                           state=a["status"])
        a["status"] = status
        app.store.put("appointments", appts)
    app.audit("appointment_status", "completed", a["id"])
    return 200, {"appointment": a}


@route("GET", "/treatment-plans")
async def list_plans(app, request, body):
    pid = request.query.get("patient_id")
    if not pid:
        raise ApiError(400, "missing_field", "Pick a patient.", field="patient_id")
    return 200, {"synthetic": True,
                 "treatment_plans": [t for t in app.store.get("plans").values() if t["patient_id"] == pid],
                 "estimate_note": "Synthetic numbers. Not a fee schedule. Not billing advice."}


# -- 3.5 images and findings -------------------------------------------------

def findings_of(app, analysis: dict | None) -> list[dict]:
    if not analysis:
        return []
    fs = app.store.get("findings")
    return [fs[f] for f in analysis["finding_ids"] if f in fs]


@route("GET", "/images/{image_id}")
async def get_image(app, request, body):
    pid, img = app.find_image(mi(request, "image_id"))
    m = app.manifest_entry(img["path"]) or {}
    cur = app.current_analysis(img["id"])
    pairs = app.store.get("practice").get("pairs", [])
    lic = m.get("license")
    return 200, {"image": img, "patient_id": pid, "license": lic, "author": m.get("author"),
                 "license_url": LICENSE_URLS.get(lic), "view_label": view_label(img),
                 "source_url": safe_url(m.get("source_url")), "current_analysis": cur, "findings": findings_of(app, cur),
                 "pair_note_paths": [n for p in pairs if p["image_path"] == img["path"] for n in p["note_paths"]]}


@route("GET", "/images/{image_id}/file")
async def get_image_file(app, request, body):
    _, img = app.find_image(mi(request, "image_id"))
    real = app.resolve_image_file(img["path"])
    size = real.stat().st_size
    if size > MAX_IMAGE_BYTES:
        raise ApiError(413, "too_large", "That image is over 15 MB.")
    mime = "image/png" if real.suffix.lower() == ".png" else "image/jpeg"
    return image_response(await asyncio.to_thread(real.read_bytes), mime)


def image_response(data: bytes, mime: str) -> web.Response:
    """The raw image bytes for api.raw() and a blob URL in the page (no base64 in JSON)."""
    return web.Response(body=data, content_type=mime,
                        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})


@route("GET", "/images/{image_id}/analyses")
async def list_analyses(app, request, body):
    _, img = app.find_image(mi(request, "image_id"))
    mine = sorted((a for a in app.store.get("analyses").values() if a["image_id"] == img["id"]),
                  key=lambda a: a["created_at"], reverse=True)
    return 200, {"analyses": [{"analysis": a, "findings": findings_of(app, a)} for a in mine]}


async def decide_finding(app, request, body, state):
    uid, role = app.user(body)
    fid = mi(request, "finding_id")
    op = f"finding_{'accept' if state == 'accepted' else 'reject'}"
    app.allow(role, "decide_finding_or_packet", op, fid)
    reason = opt(body, "reason")
    if reason and len(reason) > 500:
        raise ApiError(400, "too_long", "Keep the reason under 500 characters.")
    async with app.store.lock:
        findings = app.store.get("findings")
        f = get_or_404(findings, fid, "finding")
        if f["state"] != "draft":
            f.setdefault("history", []).append({"state": f["state"], "by": f["decided_by"],
                                                "at": f["decided_at"], "reason": f["reject_reason"]})
        f.update(state=state, decided_by=uid, decided_at=now_iso(), seeded=False,
                 reject_reason=reason if state == "rejected" else None)
        app.store.put("findings", findings)
        analyses = app.store.get("analyses")
        a = analyses[f["analysis_id"]]
        a["review"] = review_of(a, findings)
        app.store.put("analyses", analyses)
        if state == "accepted" and f["tooth"] and f["patient_id"]:
            patients = app.store.get("patients")
            conds = patients[f["patient_id"]]["conditions"]
            c = next((c for c in conds if c.get("tooth") == f["tooth"]), None)
            if c is None:
                c = {"tooth": f["tooth"], "tooth_universal": f["tooth_universal"]}
                conds.append(c)
            c.update(status="watch", label=f["finding"], source="ai_accepted")
            app.store.put("patients", patients)
    app.audit(op, "completed", fid)
    return 200, {"finding": f}


@route("POST", "/findings/{finding_id}/accept")
@owner_route("decide")
async def accept_finding(app, request, body):
    return await decide_finding(app, request, body, "accepted")


@route("POST", "/findings/{finding_id}/reject")
@owner_route("decide")
async def reject_finding(app, request, body):
    return await decide_finding(app, request, body, "rejected")


# -- 3.6 runs -----------------------------------------------------------------

# Pre-check #1 and r2 #3, #4: an allowlist, so no accepted question holds a path, a file name
# with an extension, or an encoded path. ASCII letters, digits, space and . , ? ! ' - # ( ) : / % & +
# only (the curly apostrophe is mapped to '). "/" only in one digit pair (18/19). "." only between
# two digits (2.5) or before a space or the end. "%" only right after a digit and not before a
# letter or digit (50%, never %2F or 5%2F). "&" only with a space on each side (no &#47; or &amp;).
# No backslash, ";", "<", "~" or quote marks. A file named in plain words is a README known limit.
QUESTION_OK = re.compile(r"[A-Za-z0-9 .,?!'\-#():/%&+]*")


def clean_question(q: str) -> str:
    return q.replace("\u2019", "'")


def question_ok(q: str) -> bool:
    if not QUESTION_OK.fullmatch(q):
        return False
    if re.search(r"\(\s*open\s*\)", q, re.I):  # IMAGE-READ-FIX break try: the "(open)" file marker
        return False
    # "/" only inside one pair of whole numbers (18/19). Break-try fix: "usr1/2bin" glued digits on.
    if "/" in re.sub(r"(?<![A-Za-z0-9/])\d+/\d+(?![A-Za-z0-9/])", "", q):
        return False
    if re.search(r"\.(?![\s]|$)(?!(?<=\d\.)\d)", q):
        return False
    if re.search(r"(?<!\d)%|%(?=[A-Za-z0-9%])", q):
        return False
    return not re.search(r"(?<! )&|&(?! )", q)


@route("POST", "/runs")
@owner_route("run_start")
async def start_run(app, request, body):
    uid, role = app.user(body)
    action = need(body, "action")
    if action not in ACTIONS:
        raise ApiError(400, "bad_request", "That is not an action this app can run.", field="action")
    app.allow(role, "run_clinical" if action in ("analyze_image", "draft_note", "halloween") else "run_office")
    if opt(body, "provider_notice_ack", bool) is not True:
        raise ApiError(400, "notice_not_acknowledged", "Please read and confirm the notice first.")
    pid = need(body, "patient_id")
    patient = app.patient(pid)
    image_id = opt(body, "image_id")
    target = {"claim_id": opt(body, "claim_id"), "message_id": opt(body, "message_id"),
              "compare_image_id": opt(body, "compare_image_id")}
    question = opt(body, "question")
    if isinstance(question, str):
        question = clean_question(question)
    if action == "ask" and not question:
        raise ApiError(400, "missing_field", "Type a question first.", field="question")
    if question and (action not in ("analyze_image", "ask") or len(question) > 500):
        raise ApiError(400, "too_long" if len(question) > 500 else "bad_request",
                       "A question is for an image read or Ask Kiro and must be under 500 characters.")
    if question and not question_ok(question):
        raise ApiError(400, "bad_request",
                       "Ask in plain words: letters, numbers, spaces and . , ? ! ' - # ( ) : % & +, no file names or paths.",
                       field="question")
    # The gateway's prompt-injection screen (K apps/untrusted_text_sdk.py:59), after the allowlist.
    # An older host or a ctx without ctx.untrusted keeps the checks above only.
    untrusted = getattr(app.ctx, "untrusted", None)
    if question and untrusted is not None and untrusted.flagged(question):
        untrusted.record_dropped(f"{action}_question", session_key=str(uid), sample=question)
        raise ApiError(400, "question_refused",
                       "That question reads like an instruction to the AI. Ask about the chart in plain words.",
                       field="question")

    def own_image(iid):
        ipid, img = app.find_image(iid)
        if ipid != pid:
            raise ApiError(400, "image_not_patient", "That image is not in this patient's chart.")
        return img

    if action == "analyze_image":
        img = own_image(need(body, "image_id"))
        app.resolve_test_file(img["path"])
        for pair in app.store.get("practice").get("pairs", []):  # notes sent with the image (#8)
            if pair["image_path"] == img["path"]:
                for note in pair["note_paths"]:
                    app.resolve_test_file(note)
    elif action == "draft_note":
        own_image(need(body, "image_id"))
        if app.current_analysis(image_id) is None:
            raise ApiError(409, "no_analysis", "Run an AI read on this image first.")
    elif action == "draft_claim_packet":
        claim = get_or_404(app.store.get("claims"), need(body, "claim_id"), "claim")
        if claim["patient_id"] != pid:
            raise ApiError(400, "item_not_patient", "That claim is for another patient.")
        for t in app.store.get("plans").values():  # plan file named in the prompt (#8)
            if t.get("source_path") and any(i["id"] in claim["plan_item_ids"] for ph in t["phases"] for i in ph["items"]):
                app.resolve_test_file(t["source_path"])
        if claim["status"] != "draft":
            raise ApiError(409, "conflict", "Only a draft claim can get a new packet.", state=claim["status"])
        n = sum(1 for f in claim_findings(app, claim) if f["state"] == "draft")
        if n:
            raise ApiError(409, "findings_pending", "Accept or reject the AI findings first.", count=n)
    elif action == "draft_post_op":
        m = get_or_404(app.store.get("messages"), need(body, "message_id"), "message")
        if m["kind"] != "post_op" or m["status"] != "draft" or m["patient_id"] != pid:
            raise ApiError(409, "conflict", "Only a post-op draft for this patient can be drafted.", state=m["status"])
    elif action == "ask":
        image_id = None
    else:
        if patient.get("consent", {}).get("halloween") is not True:
            raise ApiError(403, "consent_required", "This patient has not said yes to Halloween cards.")
        photo = own_image(need(body, "image_id"))
        xray = own_image(need(body, "compare_image_id"))
        if photo["type"] != "photo" or xray["type"] != "xray":
            raise ApiError(400, "bad_type", "Pick one smile photo and one X-ray.")
        app.resolve_image_file(photo["path"])
        app.resolve_image_file(xray["path"])
    run = app.engine.new_run(action, uid, pid, image_id, target, True, question)
    async with app.store.lock:
        other = app.engine.live_conflict(run)
        if other:
            raise ApiError(409, "run_in_progress", "This is already running.", run_id=other)
        runs = app.store.get("runs")
        runs[run["id"]] = run
        app.store.put("runs", runs)
    await app.engine.launch(run["id"])
    app.audit("run_start", "started", run["id"])
    return 202, {"run": app.store.get("runs")[run["id"]]}


@route("GET", "/runs")
async def list_runs(app, request, body):
    try:
        limit = max(1, min(100, int(request.query.get("limit") or 20)))
    except ValueError:
        raise ApiError(400, "bad_request", "limit must be a number.")
    runs = [r for r in app.store.get("runs").values()
            if all(not request.query.get(k) or r.get(k) == request.query.get(k) for k in ("patient_id", "state"))]
    runs.sort(key=lambda r: r["created_at"], reverse=True)
    return 200, {"runs": runs[:limit]}


@route("GET", "/runs/{run_id}")
async def get_run(app, request, body):
    return 200, {"run": get_or_404(app.store.get("runs"), mi(request, "run_id"), "run")}


# -- 0.4: file menu and debug -------------------------------------------------

@route("POST", "/file-read")
@owner_route("file_read")
async def file_read(app, request, body):
    """File menu "Read X-ray" (spec section 4): open Imaging on the chart image at *path*.

    The host posts {item_id, surface, path, kind}. *path* is untrusted: it must resolve,
    through the same root check as every read, to a file inside the test-data folder that
    a chart already holds. Nothing is read, sent or started here; the person starts a run.
    """
    path = need(body, "path")
    for f in ("item_id", "surface", "kind"):
        opt(body, f)
    if "\x00" in path or len(path) > 4096:
        raise ApiError(400, "outside_test_data", "That file is outside the test-data folder.")
    root = app.test_root()
    if path.startswith("/"):
        real = Path(path).resolve()
        if not real.is_relative_to(root):
            raise ApiError(400, "outside_test_data", "That file is outside the test-data folder.")
        if not real.is_file():
            raise ApiError(404, "file_missing", "That file is not there.")
        canon = "test-data/" + real.relative_to(root).as_posix()
    else:
        canon = app.canonical_test_path(path)
    for p in app.store.get("patients").values():
        for img in p["images"]:
            if norm_test_path(img["path"]) == canon:
                return 200, {"message": f"Opening {view_label(img)} {img['id']} for {p['id']} in Dental.",
                             "url": f"/apps/dental-crew#/imaging/{img['id']}"}
    raise ApiError(400, "bad_request", "That file is not an image in any chart. Attach it in Dental first.")


IMPORT_KIND = "folder_scan"
IMPORT_MAX_FILES = 20000
IMPORT_KEEP = 20
IMPORT_IMAGE = {".jpg", ".jpeg", ".png", ".tif", ".tiff", ".dcm", ".bmp"}


def _scan_folder(handle, root: Path) -> dict:
    """Count the files under *root* by type: names only, no file is opened. Hidden entries and
    symlinks are skipped. shortcut: counts only; reading charts is the import flow still to plan."""
    import os

    counts = {"images": 0, "pdf": 0, "json": 0, "other": 0}
    seen = 0
    for top, dirs, files in os.walk(root, followlinks=False):
        dirs[:] = [d for d in dirs if not d.startswith(".")]
        for name in files:
            if name.startswith(".") or os.path.islink(os.path.join(top, name)):
                continue
            ext = os.path.splitext(name)[1].lower()
            kind = "images" if ext in IMPORT_IMAGE else "pdf" if ext == ".pdf" else "json" if ext == ".json" else "other"
            counts[kind] += 1
            seen += 1
            if seen % 500 == 0:
                handle.checkpoint()
            if seen >= IMPORT_MAX_FILES:
                return {"files": seen, "counts": counts, "truncated": True}
    return {"files": seen, "counts": counts, "truncated": False}


async def _set_import(app, iid: str, **fields) -> None:
    async with app.store.lock:
        imports = app.store.get("imports")
        if iid in imports:
            imports[iid].update(fields)
            app.store.put("imports", imports)


def _import_runner(app):
    def run(handle) -> None:
        iid = handle.params["import_id"]
        loop = app.engine.loop

        def save(**fields):
            asyncio.run_coroutine_threadsafe(_set_import(app, iid, **fields), loop).result(timeout=10)

        save(state="running")
        try:
            out = _scan_folder(handle, Path(handle.params["path"]))
        except Exception as exc:  # noqa: BLE001 - the record says failed; a cancel re-raises to the SDK
            save(state="failed", finished_at=now_iso(), error=type(exc).__name__)
            raise
        save(state="succeeded", finished_at=now_iso(), **out)
    return run


@route("POST", "/file-import")
@owner_route("import")
async def file_import(app, request, body):
    """File menu "Import into Dental" on a folder: start a host job that counts what the folder
    holds. The host posts {item_id, surface, path, kind}; *path* is untrusted (owner-only route)."""
    path = need(body, "path")
    for f in ("item_id", "surface", "kind"):
        opt(body, f)
    if body.get("kind") not in (None, "dir") or "\x00" in path or len(path) > 4096 or not path.startswith("/"):
        raise ApiError(400, "not_a_folder", "Choose a folder to import.")
    folder = Path(path)
    if folder.is_symlink() or not await asyncio.to_thread(folder.is_dir):
        raise ApiError(404, "folder_missing", "That folder is not there.")
    jobs = app.engine.jobs
    if jobs is None or app.engine.loop is None:
        raise ApiError(503, "jobs_off", "This app has no job runner (the jobs permission is off).")
    if IMPORT_KIND not in jobs.kinds():
        jobs.register(IMPORT_KIND, _import_runner(app), cancellable=True, retention=IMPORT_KEEP)
    iid = "IM-" + secrets.token_hex(6)
    rec = {"id": iid, "path": str(folder.resolve()), "state": "queued", "created_at": now_iso(),
           "finished_at": None, "job_id": None, "files": None, "counts": None, "truncated": None, "error": None}
    async with app.store.lock:
        imports = app.store.get("imports")
        imports[iid] = rec
        for old in sorted(imports.values(), key=lambda r: r["created_at"])[:-IMPORT_KEEP]:
            del imports[old["id"]]
        app.store.put("imports", imports)
    rec["job_id"] = await jobs.start_async(IMPORT_KIND, params={"import_id": iid, "path": rec["path"]})
    await _set_import(app, iid, job_id=rec["job_id"])
    app.audit("import_scan", "started", iid)
    return 202, {"import": rec, "message": f"Counting the files in {folder.name}."}


@route("GET", "/imports")
@owner_route("import")
async def list_imports(app, request, body):
    items = sorted(app.store.get("imports").values(), key=lambda r: r["created_at"], reverse=True)
    return 200, {"imports": items}




def _debug_text(app, path: Path) -> str | None:
    try:
        return app.ctx.scrub.outbound(path.read_text(encoding="utf-8")[:20000]).text
    except OSError:
        return None


@route("GET", "/debug/runs")
async def debug_runs(app, request, body):
    denied = await _owner_only(app, request)
    if denied is not None:
        return denied
    _, out = await list_runs(app, request, body)
    return 200, {"runs": [{**r, "job_status": app.engine.job_status(r)} for r in out["runs"]]}


@route("GET", "/debug/runs/{run_id}")
async def debug_run(app, request, body):
    denied = await _owner_only(app, request)
    if denied is not None:
        return denied
    run = get_or_404(app.store.get("runs"), mi(request, "run_id"), "run")
    d = app.engine.run_dir(run["id"])
    return 200, {"run": {**run, "job_status": app.engine.job_status(run)},
                 "reply": _debug_text(app, d / "reply.txt"), "prompt": _debug_text(app, d / "prompt.txt")}


@route("POST", "/debug/prune-backups")
@owner_route("debug")
async def prune_old_backups(app, request, body):
    """Owner only: delete the older pre-0.4 backups in data/backups, keeping the newest *keep* (default 1)."""
    from .store import prune_backups

    keep = body.get("keep", 1)
    if not isinstance(keep, int) or isinstance(keep, bool) or not 0 <= keep <= 10:
        raise ApiError(400, "bad_request", "keep is a number from 0 to 10.", field="keep")
    out = await asyncio.to_thread(prune_backups, app.data_dir, keep)
    app.audit("prune_backups", "completed", ",".join(out["removed"]))
    return 200, out


@route("POST", "/debug/load-test-practice")
async def load_test_practice(app, request, body):
    """Owner only: load the fake practice from <test-data folder>/practice/ into an empty store.

    The folder goes through the same check as every image read (check_root on the saved config,
    each file resolved inside it). Refused when the store already holds patients.
    """
    denied = await _owner_only(app, request)
    if denied is not None:
        return denied
    root = app.test_root()
    try:
        seed = build_seed(root, now_iso())
    except (SeedError, OSError, ValueError, KeyError) as exc:
        raise ApiError(400, "bad_request", f"The test practice in the test-data folder could not be read: {exc}")
    async with app.store.lock:
        if app.store.has_patients():
            raise ApiError(409, "conflict", "The app already holds patients. The test practice loads only into an empty app.",
                           state="has_patients")
        app.store.apply_seed(seed)
    app.audit("load_test_practice", "completed", "practice/practice.json")
    return 200, {"ok": True, "patients": len(seed["patients"]), "images": sum(len(p["images"]) for p in seed["patients"].values())}


@route("POST", "/runs/{run_id}/cancel")
@owner_route("run_cancel")
async def cancel_run(app, request, body):
    rid = mi(request, "run_id")
    run = get_or_404(app.store.get("runs"), rid, "run")
    if run.get("portrait"):
        _, denied = await booth_actor(app, request, body)
        if denied is not None:
            return denied
    else:
        app.user(body)
    done = await app.engine.cancel(rid)
    if done is None:
        raise ApiError(409, "conflict", "That run has already finished.", state=run["state"])
    app.audit("run_cancel", "completed", rid)
    return 200, {"run": done}


# -- 3.7 notes ----------------------------------------------------------------

def find_note(patients: dict, nid: str) -> dict:
    for p in patients.values():
        for n in p["notes"]:
            if n["id"] == nid:
                return n
    raise ApiError(404, "not_found", "That note is not on file.", kind="note")


async def decide_note(app, request, body, accept: bool):
    uid, role = app.user(body)
    nid = mi(request, "note_id")
    op = f"note_{'accept' if accept else 'reject'}"
    app.allow(role, "accept_draft", op, nid)
    text = opt(body, "text")
    async with app.store.lock:
        patients = app.store.get("patients")
        n = find_note(patients, nid)
        if n.get("state") != "draft":
            raise ApiError(409, "conflict", "Only a draft note can be decided.", state=n.get("state"))
        if accept:
            n.update(state="final", accepted_by=uid, accepted_at=now_iso())
            if text is not None:
                n.update(text=text, edited=True)
        else:
            n.update(state="rejected", rejected_by=uid, rejected_at=now_iso())
        app.store.put("patients", patients)
    app.audit(op, "completed", nid)
    return 200, {"note": n}


@route("POST", "/notes/{note_id}/accept")
@owner_route("decide")
async def accept_note(app, request, body):
    return await decide_note(app, request, body, True)


@route("POST", "/notes/{note_id}/reject")
@owner_route("decide")
async def reject_note(app, request, body):
    return await decide_note(app, request, body, False)


# -- 3.8 claims ----------------------------------------------------------------

CLAIM_MOVES = {"ready": {"sent"}, "sent": {"paid", "denied", "needs_info"}, "needs_info": {"sent"}}


def claim_out(c: dict) -> dict:
    return {k: v for k, v in c.items() if k != "packet"}


@route("GET", "/claims")
async def list_claims(app, request, body):
    patients = app.store.get("patients")
    out = []
    for c in app.store.get("claims").values():
        if any(request.query.get(k) and c.get(k) != request.query.get(k) for k in ("status", "patient_id")):
            continue
        out.append({**claim_out(c), "patient_name": patient_name(patients.get(c["patient_id"])),
                    "packet_state": (c.get("packet") or {}).get("state")})
    return 200, {"synthetic": True, "claims": out}


@route("GET", "/claims/{claim_id}")
async def get_claim(app, request, body):
    c = get_or_404(app.store.get("claims"), mi(request, "claim_id"), "claim")
    items = [i for t in app.store.get("plans").values() for ph in t["phases"] for i in ph["items"]
             if i["id"] in c["plan_item_ids"]]
    fs = claim_findings(app, c)
    return 200, {"claim": claim_out(c), "packet": c.get("packet"), "plan_items": items,
                 "accepted_findings": [f for f in fs if f["state"] == "accepted"],
                 "drafts_pending": sum(1 for f in fs if f["state"] == "draft"),
                 "fact_label": FACT_LABEL}


@route("POST", "/claims")
async def create_claim(app, request, body):
    uid, role = app.user(body)
    pid = need(body, "patient_id")
    p = app.patient(pid)
    ids = need(body, "plan_item_ids", list)
    if not ids or not all(isinstance(i, str) for i in ids):
        raise ApiError(400, "bad_request", "Pick at least one plan item.", field="plan_item_ids")
    aid = opt(body, "analysis_id")
    if aid:
        get_or_404(app.store.get("analyses"), aid, "analysis")
    items = {i["id"]: (t, i) for t in app.store.get("plans").values() for ph in t["phases"] for i in ph["items"]}
    for iid in ids:
        if iid not in items:
            raise ApiError(404, "not_found", "That plan item is not on file.", kind="plan_item")
        t, i = items[iid]
        if t["patient_id"] != pid:
            raise ApiError(400, "item_not_patient", "That plan item is for another patient.", item=iid)
        if i["status"] not in ("planned", "scheduled"):
            raise ApiError(400, "item_not_planned", "That item is not planned.", item=iid)
    c = {"id": "CL-" + secrets.token_hex(4), "patient_id": pid, "plan_item_ids": ids,
         "carrier": p.get("insurance", {}).get("carrier"), "status": "draft", "packet_path": None,
         "analysis_result_path": None, "analysis_id": aid, "source_note_paths": [], "accepted_by": None,
         "accepted_at": None, "amount_billed": None, "amount_paid": None, "updated_on": now_iso()[:10],
         "packet": None, "created_by": uid}
    async with app.store.lock:
        claims = app.store.get("claims")
        claims[c["id"]] = c
        app.store.put("claims", claims)
    app.audit("claim_create", "completed", c["id"])
    return 201, {"claim": claim_out(c)}


async def decide_claim(app, request, body, accept: bool):
    uid, role = app.user(body)
    cid = mi(request, "claim_id")
    op = f"claim_packet_{'accept' if accept else 'reject'}"
    app.allow(role, "decide_finding_or_packet", op, cid)
    async with app.store.lock:
        claims = app.store.get("claims")
        c = get_or_404(claims, cid, "claim")
        pk = c.get("packet")
        if not pk or pk["state"] != "draft":
            raise ApiError(409, "conflict", "There is no draft packet to decide.",
                           state=pk["state"] if pk else None)
        if accept:
            pk.update(state="accepted", accepted_by=uid, accepted_at=now_iso())
            c.update(status="ready", accepted_by=uid, accepted_at=pk["accepted_at"], updated_on=now_iso()[:10])
        else:
            pk.update(state="rejected", reject_reason=opt(body, "reason"))
        app.store.put("claims", claims)
    app.audit(op, "completed", cid)
    return 200, {"claim": claim_out(c)}


@route("POST", "/claims/{claim_id}/accept")
@owner_route("decide")
async def accept_claim(app, request, body):
    return await decide_claim(app, request, body, True)


@route("POST", "/claims/{claim_id}/reject")
@owner_route("decide")
async def reject_claim(app, request, body):
    return await decide_claim(app, request, body, False)


@route("PATCH", "/claims/{claim_id}")
@owner_route("signed_change")
async def patch_claim(app, request, body):
    uid, _ = app.user(body)
    status = need(body, "status")
    async with app.store.lock:
        claims = app.store.get("claims")
        c = get_or_404(claims, mi(request, "claim_id"), "claim")
        if c["status"] == "draft":
            raise ApiError(409, "not_accepted", "A dentist must accept the packet first.", state="draft")
        if status not in CLAIM_MOVES.get(c["status"], set()):
            raise ApiError(409, "conflict", f"A {c['status']} claim cannot become {status}.", state=c["status"])
        c.update(status=status, updated_on=now_iso()[:10])
        app.store.put("claims", claims)
    app.audit("claim_status", "completed", c["id"])
    return 200, {"claim": claim_out(c)}


# -- 3.9 messages ----------------------------------------------------------------

@route("GET", "/messages")
async def list_messages(app, request, body):
    patients = app.store.get("patients")
    out = [{**m, "patient_name": patient_name(patients.get(m["patient_id"]))}
           for m in app.store.get("messages").values()
           if all(not request.query.get(k) or m.get(k) == request.query.get(k)
                  for k in ("kind", "status", "patient_id"))]
    out.sort(key=lambda m: m.get("due") or "")
    return 200, {"synthetic": True, "messages": out}


@route("PATCH", "/messages/{message_id}")
@owner_route("signed_change")
async def patch_message(app, request, body):
    uid, _ = app.user(body)
    text, status = opt(body, "body"), opt(body, "status")
    if text is None and status is None:
        raise ApiError(400, "missing_field", "Send a body or a status.", field="status")
    if text is not None and len(text) > 1000:
        raise ApiError(400, "too_long", "Keep the message under 1 000 characters.")
    async with app.store.lock:
        messages = app.store.get("messages")
        m = get_or_404(messages, mi(request, "message_id"), "message")
        if status is not None:
            ok = (m["status"] == "to_send" and status == "sent") or (
                m["status"] == "draft" and status == "to_send" and m.get("accepted_by"))
            if not ok:
                raise ApiError(409, "conflict", f"A {m['status']} message cannot become {status}.", state=m["status"])
            m["status"] = status
            if status == "sent":
                m["sent_at"] = now_iso()
        if text is not None:
            m["body"] = text
        app.store.put("messages", messages)
    app.audit("message_update", "completed", m["id"])
    return 200, {"message": m}


async def decide_message(app, request, body, accept: bool):
    uid, role = app.user(body)
    mid = mi(request, "message_id")
    op = f"message_{'accept' if accept else 'reject'}"
    app.allow(role, "accept_draft", op, mid)
    text = opt(body, "body")
    async with app.store.lock:
        messages = app.store.get("messages")
        m = get_or_404(messages, mid, "message")
        if m["status"] != "draft" or not m.get("body"):
            raise ApiError(409, "conflict", "Only a message draft can be decided.", state=m["status"])
        if accept:
            if text is not None:
                m["body"] = text[:1000]
            m.update(status="to_send", accepted_by=uid, accepted_at=now_iso(), state="final")
        else:
            m.update(body="", status="draft", draft_from=None, state=None)
        app.store.put("messages", messages)
    app.audit(op, "completed", mid)
    return 200, {"message": m}


@route("POST", "/messages/{message_id}/accept")
@owner_route("decide")
async def accept_message(app, request, body):
    return await decide_message(app, request, body, True)


@route("POST", "/messages/{message_id}/reject")
@owner_route("decide")
async def reject_message(app, request, body):
    return await decide_message(app, request, body, False)


# -- 3.10 Halloween ---------------------------------------------------------------

async def booth_actor(app, request, body):
    """The booth always asks ctx.require_owner; the body's person is only the demo label."""
    denied = await _owner_only(app, request, "halloween")
    if denied is not None:
        return None, denied
    practice = app.store.get("practice")
    if practice.get("providers") or practice.get("staff"):
        uid, role = app.user(body)
        app.allow(role, "run_clinical")
        return uid, None
    return "booth-owner", None


@route("POST", "/halloween/portraits", raw_body=True)
@owner_route("halloween")  # before the upload is read
async def start_portrait(app, request, body):
    from .portrait import clean_photo, clear_inputs, read_booth_form
    body = await read_booth_form(request)
    uid, denied = await booth_actor(app, request, body)
    if denied is not None:
        return denied
    if body.get("consent") is not True or body.get("provider_notice_ack") is not True:
        raise ApiError(403, "consent_required", "Get permission to send the images and save the portrait first.")
    look = need(body, "look")
    if look not in ("Lantern keeper", "Moonlit phantom", "Midnight familiar"):
        raise ApiError(400, "bad_request", "Choose one of the booth costumes.")
    pid = opt(body, "patient_id") or "booth"
    chart_xray = opt(body, "xray_image_id")
    if pid != "booth" and not app.patient(pid).get("consent", {}).get("halloween"):
        raise ApiError(403, "consent_required", "This patient has not agreed to Halloween portraits.")
    face = await asyncio.to_thread(clean_photo, need(body, "face", bytes))
    xray = None
    if chart_xray:
        if pid == "booth" or body.get("xray"):
            raise ApiError(400, "bad_request", "Choose one X-ray for this person.")
        owner, img = app.find_image(chart_xray)
        if owner != pid or img["type"] != "xray":
            raise ApiError(400, "image_not_patient", "Choose an X-ray from this person's chart.")
        from .portrait import chart_photo
        xray = await asyncio.to_thread(chart_photo, app.resolve_image_file(img["path"]))
    elif body.get("xray") is not None:
        xray = await asyncio.to_thread(clean_photo, body["xray"])
    run = app.engine.new_run("halloween", uid, pid, None, {"compare_image_id": chart_xray}, True, None)
    run["portrait"] = {"look": look, "xray": xray is not None}
    directory = app.engine.run_dir(run["id"])
    async with app.store.lock:
        conflict = app.engine.live_conflict(run)
        if conflict:
            raise ApiError(409, "run_in_progress", "Your portrait is already in progress.", run_id=conflict)
        directory.mkdir(parents=True, exist_ok=False)
        try:
            (directory / "face.jpg").write_bytes(face)
            if xray is not None:
                (directory / "xray.jpg").write_bytes(xray)
            runs = app.store.get("runs")
            runs[run["id"]] = run
            app.store.put("runs", runs)
        except OSError:
            clear_inputs(directory)
            raise ApiError(500, "storage_error", "Could not store the images for this turn.")
    await app.engine.launch(run["id"])
    app.audit("portrait_start", "started", run["id"])
    return 202, {"run": app.store.get("runs")[run["id"]]}


@route("GET", "/halloween/{item_id}/portrait")
@owner_route("halloween")
async def portrait_file(app, request, body):
    item = get_or_404(app.store.get("halloween"), mi(request, "item_id"), "halloween_item")
    if (not item.get("portrait") or item["status"] == "discarded" or
            (item["patient_id"] != "booth" and not app.patient(item["patient_id"]).get("consent", {}).get("halloween"))):
        raise ApiError(404, "not_found", "This portrait is unavailable.")
    if not RUN_ID.fullmatch(item.get("run_id") or ""):
        raise ApiError(404, "not_found", "This portrait is unavailable.")
    path = app.engine.run_dir(item["run_id"]) / "print.jpg"
    if item["run_id"] not in app.store.get("runs"):  # the 30-day sweep took the run and its print
        raise ApiError(404, "portrait_expired", "This portrait was cleared after 30 days. Make a new one in the booth.")
    if path.is_symlink() or not path.is_file():
        raise ApiError(404, "file_missing", "The portrait file is missing.")
    return image_response(await asyncio.to_thread(path.read_bytes), "image/jpeg")


@route("GET", "/halloween")
async def list_halloween(app, request, body):
    items = list(app.store.get("halloween").values())
    consent = [p["id"] for p in app.store.get("patients").values() if p.get("consent", {}).get("halloween") is True]
    return 200, {"items": items, "consent_patients": consent}


async def decide_halloween(app, request, body, keep: bool):
    hid = mi(request, "item_id")
    item = get_or_404(app.store.get("halloween"), hid, "halloween_item")
    op = f"halloween_{'keep' if keep else 'discard'}"
    if item.get("portrait"):
        uid, denied = await booth_actor(app, request, body)
        if denied is not None:
            return denied
    else:
        uid, role = app.user(body)
        app.allow(role, "accept_draft", op, hid)
    async with app.store.lock:
        items = app.store.get("halloween")
        h = get_or_404(items, hid, "halloween_item")
        if h.get("portrait") and h["status"] == "discarded":
            raise ApiError(409, "conflict", "This print was discarded.")
        h.update(status="kept" if keep else "discarded", decided_by=uid, decided_at=now_iso())
        app.store.put("halloween", items)
        if h.get("portrait") and not keep:  # the whole run folder: print, prompt, reply, any input left
            await asyncio.to_thread(remove_run_dir, app.data_dir, h["run_id"])
    app.audit(op, "completed", hid)
    return 200, {"item": h}


@route("POST", "/halloween/{item_id}/accept")
@owner_route("decide")
async def keep_halloween(app, request, body):
    return await decide_halloween(app, request, body, True)


@route("POST", "/halloween/{item_id}/reject")
@owner_route("decide")
async def discard_halloween(app, request, body):
    return await decide_halloween(app, request, body, False)


# 0.4: /admin/reseed is gone (the app ships no demo data). The owner loads the fake practice
# from the test-data folder with POST /debug/load-test-practice.
