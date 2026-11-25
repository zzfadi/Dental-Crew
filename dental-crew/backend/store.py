"""JSON store over ctx.storage (API section 5) and the fixture seed.

The Store is the only writer of data/kv/. Every write happens under one
asyncio.Lock; ctx.storage.set already writes atomically (tmp + rename).
"""
from __future__ import annotations

import asyncio
import copy
import hashlib
import io
import json
import tarfile
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from . import checks

TZ = ZoneInfo("America/Los_Angeles")
FIXTURE_SCHEMA = "dental-crew/practice@1"
STORE_VERSION = 1
COLLECTIONS = ("patients", "appointments", "plans", "analyses", "findings",
               "claims", "messages", "halloween", "runs")
SEED_KEYS = ("meta", "practice") + COLLECTIONS
DEFAULT_SETTINGS = {"test_data_root": ""}
PROVIDER_NOTICE = ("Images and notes you send go to the model provider your Crew agent uses. "
                   "They leave this machine.")


def now_iso() -> str:
    return datetime.now(TZ).isoformat(timespec="seconds")


def short_hash(*parts: str, n: int = 8) -> str:
    return hashlib.sha256("|".join(parts).encode()).hexdigest()[:n]


class SeedError(Exception):
    pass


def app_rel(app_root: Path, repo_path: str) -> Path:
    """A fixture path like dental-crew/reports/x.json, resolved under the app root."""
    rel = repo_path[len("dental-crew/"):] if repo_path.startswith("dental-crew/") else repo_path
    p = (app_root / rel).resolve()
    if not p.is_relative_to(app_root.resolve()):
        raise SeedError(f"path leaves the app folder: {repo_path}")
    return p


def make_findings(analysis: dict) -> dict:
    out = {}
    for i, f in enumerate(analysis["result"]["findings"]):
        fid = "F-" + short_hash(analysis["id"], str(i))
        out[fid] = {
            "id": fid, "analysis_id": analysis["id"], "image_id": analysis["image_id"],
            "patient_id": analysis["patient_id"], "index": i,
            "tooth": f["tooth"], "tooth_universal": f.get("tooth_universal"),
            "finding": f["finding"], "confidence": f["confidence"],
            "location_note": f["location_note"], "state": "draft",
            "decided_by": None, "decided_at": None, "reject_reason": None, "seeded": False,
        }
        analysis["finding_ids"].append(fid)
    return out


def build_seed(app_root: Path, seeded_at: str) -> dict:
    """Every seeded key's value, from <app root>/fixtures/practice.json (API section 5)."""
    raw = (app_root / "fixtures" / "practice.json").read_bytes()
    fx = json.loads(raw)
    if fx.get("schema") != FIXTURE_SCHEMA:
        raise SeedError(f"fixture schema is {fx.get('schema')!r}, not {FIXTURE_SCHEMA}")
    if not all(p.get("synthetic") is True for p in fx["patients"]):
        raise SeedError("a fixture patient lacks synthetic: true")

    patients, analyses, findings = {}, {}, {}
    images = [(p["id"], img) for p in fx["patients"] for img in p["images"]]
    images += [(None, img) for img in fx.get("unassigned_images", [])]
    for p in fx["patients"]:
        p = copy.deepcopy(p)
        for n in p["notes"]:
            n.setdefault("state", "final")
            n.setdefault("source", "human")
        patients[p["id"]] = p
    result_to_analysis = {}
    for pid, img in images:
        if not img.get("result_path"):
            continue
        result = json.loads(app_rel(app_root, img["result_path"]).read_text(encoding="utf-8"))
        err = checks.check_result(result)
        if err:
            raise SeedError(f"{img['result_path']} fails the contract: {err}")
        aid = "AN-" + short_hash(img["id"], "seed")
        a = {"id": aid, "image_id": img["id"], "patient_id": pid, "source": "batch_seed",
             "run_id": None, "created_at": seeded_at, "result": result,
             "finding_ids": [], "review": "pending"}
        findings.update(make_findings(a))
        analyses[aid] = a
        result_to_analysis[img["result_path"]] = aid
    # Seed rule 4: ai_accepted conditions accept the matching seeded findings.
    for p in patients.values():
        for c in p["conditions"]:
            if c.get("source") != "ai_accepted":
                continue
            for f in findings.values():
                if f["patient_id"] == p["id"] and f["tooth"] == c.get("tooth"):
                    f.update(state="accepted", decided_by=p["primary_provider_id"], decided_at=seeded_at, seeded=True)
    # Seed rule 6 (UX review point 2): the rest start accepted by the demo dentist, except kept images.
    review = fx.get("seed_review") or {}
    if review:
        keep = set(review.get("keep_draft_image_ids", []))
        for f in findings.values():
            if f["state"] == "draft" and f["image_id"] not in keep:
                f.update(state="accepted", decided_by=review["decided_by"], decided_at=review["decided_at"], seeded=True)
    for a in analyses.values():
        a["review"] = review_of(a, findings)

    claims = {}
    for c in fx["claims"]:
        c = copy.deepcopy(c)
        c["analysis_id"] = result_to_analysis.get(c.get("analysis_result_path"))
        c["packet"] = None
        if c.get("packet_path"):
            c["packet"] = {"state": "draft",
                           "markdown": app_rel(app_root, c["packet_path"]).read_text(encoding="utf-8"),
                           "run_id": None, "created_at": seeded_at, "accepted_by": None,
                           "accepted_at": None, "reject_reason": None}
        claims[c["id"]] = c

    halloween = {}
    for h in fx.get("halloween", []):
        h = {"title": None, "caption": None, "poem": None, "costume": None, "svg": None,
             "run_id": None, "decided_by": None, "decided_at": None, **copy.deepcopy(h)}
        halloween[h["id"]] = h

    return {
        "meta": {"store_version": STORE_VERSION, "seeded_at": seeded_at,
                 "fixture_schema": fx["schema"], "fixture_sha256": hashlib.sha256(raw).hexdigest()},
        "practice": {k: fx[k] for k in ("schema", "notice", "practice", "today", "week",
                                        "providers", "staff", "chairs", "pairs")},
        "patients": patients,
        "appointments": {a["id"]: a for a in copy.deepcopy(fx["appointments"])},
        "plans": {t["id"]: t for t in copy.deepcopy(fx["treatment_plans"])},
        "analyses": analyses,
        "findings": findings,
        "claims": claims,
        "messages": {m["id"]: m for m in copy.deepcopy(fx["messages"])},
        "halloween": halloween,
        "runs": {},
        "_unassigned_images": fx.get("unassigned_images", []),
    }


def review_of(analysis: dict, findings: dict) -> str:
    states = [findings[f]["state"] for f in analysis["finding_ids"] if f in findings]
    return "pending" if "draft" in states else "done"


class Store:
    """Cached view of data/kv/. Reads return copies; writes go through put() under lock."""

    def __init__(self, storage, data_dir: Path):
        self.storage = storage
        self.data_dir = Path(data_dir)
        self.lock = asyncio.Lock()
        self._cache: dict = {}

    def get(self, key: str):
        if key not in self._cache:
            v = self.storage.get(key)
            if v is None:
                v = {} if key != "settings" else dict(DEFAULT_SETTINGS)
            self._cache[key] = v
        return copy.deepcopy(self._cache[key])

    def put(self, key: str, value) -> None:
        if not self.lock.locked():
            raise RuntimeError("store write outside the lock")
        self.storage.set(key, value)
        self._cache[key] = copy.deepcopy(value)

    def seeded(self) -> bool:
        return bool(self.get("meta").get("seeded_at"))

    def apply_seed(self, seed: dict) -> None:
        """Write a build_seed() result. Settings and context are kept."""
        unassigned = seed.pop("_unassigned_images", [])
        practice = seed["practice"]
        practice["unassigned_images"] = unassigned
        for key in SEED_KEYS:
            self.put(key, seed[key])
        if not self.storage.get("settings"):
            self.put("settings", dict(DEFAULT_SETTINGS))

    def backup(self, stamp: str) -> str:
        """Copy data/kv/ into data/backups/<stamp>.tar; returns the data-relative path."""
        kv = self.data_dir / "kv"
        folder = self.data_dir / "backups"
        folder.mkdir(parents=True, exist_ok=True)
        target = folder / f"{stamp}.tar"
        n = 1
        while target.exists():
            target = folder / f"{stamp}-{n}.tar"
            n += 1
        buf = io.BytesIO()
        with tarfile.open(fileobj=buf, mode="w") as tar:
            if kv.is_dir():
                tar.add(kv, arcname="kv")
        tmp = target.with_suffix(".tmp")
        tmp.write_bytes(buf.getvalue())
        tmp.replace(target)
        return f"data/backups/{target.name}"


def norm_test_path(p: str) -> str:
    """One spelling for a stored test-data path, without touching the disk."""
    import posixpath

    rel = p[len("test-data/"):] if p.startswith("test-data/") else p
    return "test-data/" + posixpath.normpath(rel).lstrip("/")


def migrate_additive(store: "Store", seed: dict, at: str) -> dict:
    """Bring an already-seeded store up to a newer fixture by adding only (review r5 #10).

    Adds patients whose id is not in the store, and, on stored patients, images whose id
    and path are both new. Nothing else is written: runs, analyses, findings, claims,
    settings, practice, meta and every existing patient field stay as they are. The
    applied fixture hash is recorded in a new key, "migrations". Before the first write
    data/kv is copied once to data/backups/pre-migrate-<hash>/. Running it again, or on a
    partly migrated store, adds only what is still missing. Call it under store.lock.
    """
    sha = seed["meta"]["fixture_sha256"]
    done = store.get("migrations")
    if not isinstance(done, dict):  # break try: a corrupt value must not stop every start
        done = {}
    if store.get("meta").get("fixture_sha256") == sha or sha in done:
        return {"applied": False, "reason": "up to date", "patients": [], "images": []}
    patients = store.get("patients")
    seen_ids = {i["id"] for p in patients.values() for i in p["images"]}
    seen_ids |= {i["id"] for i in store.get("practice").get("unassigned_images", [])}
    add_patients, add_images = [], []
    for pid, sp in seed["patients"].items():
        if pid not in patients:
            if any(i["id"] in seen_ids for i in sp["images"]):
                continue  # an id clash: leave it for a person to look at
            add_patients.append(pid)
            continue
        paths = {norm_test_path(i["path"]) for i in patients[pid]["images"]}
        add_images += [(pid, i) for i in sp["images"] if i["id"] not in seen_ids and norm_test_path(i["path"]) not in paths]
    if add_patients or add_images:
        _backup_once(store.data_dir, sha)
        for pid in add_patients:
            patients[pid] = copy.deepcopy(seed["patients"][pid])
        for pid, img in add_images:
            patients[pid]["images"].append(copy.deepcopy(img))
        store.put("patients", patients)
    done[sha] = {"applied_at": at, "patients": add_patients, "images": [i["id"] for _, i in add_images]}
    store.put("migrations", done)
    return {"applied": True, "patients": add_patients, "images": [i["id"] for _, i in add_images]}


def _backup_once(data_dir: Path, sha: str) -> Path:
    """Copy data/kv to data/backups/pre-migrate-<sha12>/ unless that copy already exists."""
    import shutil

    target = Path(data_dir) / "backups" / f"pre-migrate-{sha[:12]}"
    if not target.exists():
        tmp = target.with_name(target.name + ".tmp")
        shutil.rmtree(tmp, ignore_errors=True)
        shutil.copytree(Path(data_dir) / "kv", tmp)
        tmp.rename(target)
    return target


# -- 0.4: run record v2 (spec section 1) and settings -> data/config.json (section 7) ------

RUNS_V2 = "runs-v2"
LIVE_V1 = ("queued", "running", "saving")
RESTART_MESSAGE = "Kiro Crew restarted while this run was going. Start it again."


def run_v2(r: dict) -> dict:
    """One 0.3 run record in the v2 shape. Outputs, errors and times are kept as they are."""
    if r.get("v") == 2:
        return r
    state, error = r.get("state"), r.get("error")
    if state in LIVE_V1:
        state = "failed"
        error = {"code": "gateway_restart", "message": RESTART_MESSAGE}
    out = {k: v for k, v in r.items() if k != "agent"}
    out.update(v=2, state=state, error=error, job_id=None, model=None,
               runner="agent:dental-analyst", question=r.get("question"),
               target={"claim_id": None, "message_id": None, "compare_image_id": None, **(r.get("target") or {})})
    if state == "failed" and r.get("state") in LIVE_V1:
        out["finished_at"] = r.get("finished_at") or now_iso()
    return out


def migrate_runs_v2(store: "Store", at: str) -> dict:
    """Once: copy data/kv to data/backups/pre-runs-v2/, then turn every run into v2.

    Recorded under migrations["runs-v2"]; a second start writes nothing. A copy left by an
    earlier, half-done start is kept, not replaced (it is the older state). Call under store.lock.
    """
    import shutil

    done = store.get("migrations")
    if not isinstance(done, dict):
        done = {}
    if RUNS_V2 in done:
        return {"applied": False, "runs": 0}
    target = store.data_dir / "backups" / "pre-runs-v2"
    kv = store.data_dir / "kv"
    if not target.exists() and kv.is_dir():
        tmp = target.with_name(target.name + ".tmp")
        shutil.rmtree(tmp, ignore_errors=True)
        shutil.copytree(kv, tmp)
        tmp.rename(target)
    runs = store.get("runs")
    new = {rid: run_v2(r) for rid, r in runs.items()}
    if new != runs:
        store.put("runs", new)
    done[RUNS_V2] = {"applied_at": at, "runs": len(new)}
    store.put("migrations", done)
    return {"applied": True, "runs": len(new)}


CONFIG_MAX_BYTES = 64 * 1024


def read_config(data_dir: Path) -> dict:
    """data/config.json as the gateway's config route wrote it (K apps/routes_listing.py:459-530).

    Untrusted: any owner PUT lands here unchecked. Callers re-run core.check_root on every use.
    """
    p = Path(data_dir) / "config.json"
    try:
        if p.stat().st_size > CONFIG_MAX_BYTES:
            return {}
        v = json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return v if isinstance(v, dict) else {}


def migrate_settings_to_config(store: "Store") -> bool:
    """Copy test_data_root from the 0.3 settings key into data/config.json when config lacks it."""
    import os
    import tempfile

    cfg = read_config(store.data_dir)
    old = store.get("settings").get("test_data_root") or ""
    if cfg.get("test_data_root") or not old:
        return False
    cfg["test_data_root"] = old
    store.data_dir.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=store.data_dir, prefix=".config-")
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        f.write(json.dumps(cfg, indent=2) + "\n")
    os.replace(tmp, store.data_dir / "config.json")
    return True
