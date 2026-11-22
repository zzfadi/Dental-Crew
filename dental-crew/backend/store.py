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
DEFAULT_SETTINGS = {"test_data_root": "", "uploads_enabled": False}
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
