"""JSON store over ctx.storage and the test-practice loader.

0.4: the app ships no data. A fresh store is empty. The fake practice lives in the repo's
test-data/practice/ and is loaded only by tests, the harness and the owner's debug action.

The Store is the only writer of data/kv/. Every write happens under one
asyncio.Lock; ctx.storage.set already writes atomically (tmp + rename).
"""
from __future__ import annotations

import asyncio
import copy
import hashlib
import json
import re
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

from . import checks

TZ = ZoneInfo("America/Los_Angeles")
FIXTURE_SCHEMA = "dental-crew/practice@1"
STORE_VERSION = 2  # 0.4: empty start; older stores are moved to data/backups/pre-0.4-<time>/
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


def app_rel(root: Path, rel_path: str) -> Path:
    """A fixture path like practice/batch/x.json, resolved (symlinks too) inside the test-data *root*."""
    p = (Path(root) / rel_path).resolve()
    if not p.is_relative_to(Path(root).resolve()) or not p.is_file():
        raise SeedError(f"not a file inside the test-data folder: {rel_path}")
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


PRACTICE_FILE = "practice/practice.json"


def build_seed(root: Path, seeded_at: str) -> dict:
    """Every store key's value for the fake practice in <test-data root>/practice/practice.json."""
    raw = app_rel(root, PRACTICE_FILE).read_bytes()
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
        result = json.loads(app_rel(root, img["result_path"]).read_text(encoding="utf-8"))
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
                           "markdown": app_rel(root, c["packet_path"]).read_text(encoding="utf-8"),
                           "run_id": None, "created_at": seeded_at, "accepted_by": None,
                           "accepted_at": None, "reject_reason": None}
        claims[c["id"]] = c

    halloween = {}
    for h in fx.get("halloween", []):
        h = {"title": None, "caption": None, "poem": None, "costume": None, "svg": None,
             "run_id": None, "decided_by": None, "decided_at": None, **copy.deepcopy(h)}
        # samples are read once, here: the store holds their text, not a path
        if h.get("content_path"):
            h.update({k: v for k, v in sample_text(app_rel(root, h["content_path"]).read_text(encoding="utf-8")).items()
                      if h.get(k) is None})
        if h.get("svg_path") and h.get("svg") is None:
            h["svg"] = app_rel(root, h["svg_path"]).read_text(encoding="utf-8")
        h["content_path"] = h["svg_path"] = None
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


def sample_text(md: str) -> dict:
    import re

    out = {"title": None, "caption": None, "poem": None, "costume": None}
    m = re.search(r"^#\s+(.+)$", md, re.M)
    out["title"] = m.group(1).strip() if m else None
    m = re.search(r"\*\*Caption:\*\*\s*(.+)", md)
    out["caption"] = m.group(1).strip().strip('"') if m else None
    m = re.search(r"\*\*Poem:\*\*\s*\n(.*?)(?:\n\s*\n|\Z)", md, re.S)
    out["poem"] = m.group(1).strip() if m else None
    m = re.search(r"\*\*Costume idea:\*\*\s*(.+)", md)
    out["costume"] = m.group(1).strip() if m else None
    return out


def review_of(analysis: dict, findings: dict) -> str:
    states = [findings[f]["state"] for f in analysis["finding_ids"] if f in findings]
    return "pending" if "draft" in states else "done"


#: Collections kept as one storage key per item ("patients.<id>", "runs.<id>"), so a click
#: rewrites one patient or one run, not the whole collection. get()/put() still hand callers
#: the whole dict; put() writes only the items that changed and deletes the ones dropped.
PER_ITEM = ("patients", "runs")


def item_key(coll: str, item_id: str) -> str:
    return f"{coll}.{item_id}"


class Store:
    """Cached view of data/kv/. Reads return copies; writes go through put() under lock."""

    def __init__(self, storage, data_dir: Path):
        self.storage = storage
        self.data_dir = Path(data_dir)
        self.lock = asyncio.Lock()
        self._cache: dict = {}

    def _load_items(self, coll: str) -> dict:
        """Every "<coll>.<id>" key. A 0.4.4 store holds the whole collection under <coll>: it is
        split into item keys here and the old key deleted. Sync (no await), so no other task runs
        in between: the same guarantee the lock gives a write."""
        old = self.storage.get(coll)
        if isinstance(old, dict):
            for item_id, item in old.items():
                self.storage.set(item_key(coll, item_id), item)
            self.storage.delete(coll)
        prefix = coll + "."
        out = {}
        for k in self.storage.list_keys():
            if k.startswith(prefix):
                v = self.storage.get(k)
                if isinstance(v, dict):
                    out[k[len(prefix):]] = v
        return out

    def get(self, key: str):
        if key not in self._cache:
            v = self._load_items(key) if key in PER_ITEM else self.storage.get(key)
            if v is None:
                v = {} if key != "settings" else dict(DEFAULT_SETTINGS)
            self._cache[key] = v
        v = copy.deepcopy(self._cache[key])
        if key == "practice":
            v = {**empty_practice(), **v}  # an empty store still has a today, a week and no people
        return v

    def put(self, key: str, value) -> None:
        if not self.lock.locked():
            raise RuntimeError("store write outside the lock")
        if key in PER_ITEM:
            if key not in self._cache:
                self.get(key)
            old = self._cache[key]
            for item_id, item in value.items():
                if old.get(item_id) != item:
                    self.storage.set(item_key(key, item_id), item)
            for item_id in old.keys() - value.keys():
                self.storage.delete(item_key(key, item_id))
                if key == "runs":
                    remove_run_dir(self.data_dir, item_id)  # photos, print, prompt and reply go with the record
        else:
            self.storage.set(key, value)
        self._cache[key] = copy.deepcopy(value)

    def seeded(self) -> bool:
        return bool(self.get("meta").get("seeded_at"))

    def has_patients(self) -> bool:
        return bool(self.get("patients"))

    def apply_seed(self, seed: dict) -> None:
        """Write a build_seed() result. Settings and context are kept."""
        unassigned = seed.pop("_unassigned_images", [])
        practice = seed["practice"]
        practice["unassigned_images"] = unassigned
        for key in SEED_KEYS:
            self.put(key, seed[key])
        if not self.storage.get("settings"):
            self.put("settings", dict(DEFAULT_SETTINGS))


RUN_ID = re.compile(r"R-[0-9a-f]{6,32}")


def remove_run_dir(data_dir: Path, run_id: str) -> bool:
    """Delete data/runs/<run_id>/ (booth photos, print, prompt and reply). Only a well-formed run id
    naming a real folder directly under data/runs is touched. True when a folder was removed."""
    import shutil

    if not RUN_ID.fullmatch(run_id or ""):
        return False
    runs = Path(data_dir) / "runs"
    d = runs / run_id
    if d.is_symlink() or not d.is_dir() or d.resolve().parent != runs.resolve():
        return False
    shutil.rmtree(d, ignore_errors=True)
    return not d.exists()


def norm_test_path(p: str) -> str:
    """One spelling for a stored test-data path, without touching the disk."""
    import posixpath

    rel = p[len("test-data/"):] if p.startswith("test-data/") else p
    return "test-data/" + posixpath.normpath(rel).lstrip("/")


# -- 0.4: empty start (data/config.json stays) ---------------------------------------

def empty_practice() -> dict:
    """The practice of an empty store: today and this week, no people, no chairs."""
    from datetime import timedelta

    now = datetime.now(TZ)
    monday = (now - timedelta(days=now.weekday())).date()
    return {"schema": None, "notice": "No practice data yet.",
            "practice": {"id": None, "name": "Your practice", "timezone": str(TZ), "closed_dates": []},
            "today": now.date().isoformat(),
            "week": {"start": monday.isoformat(), "end": (monday + timedelta(days=4)).isoformat()},
            "providers": [], "staff": [], "chairs": [], "pairs": [], "unassigned_images": []}


OLD_DATA = ("kv", "runs", "inbox")


def empty_start(store: "Store", at: str) -> str | None:
    """First 0.4 start: move an older store's files (data/kv, runs, inbox) into
    data/backups/pre-0.4-<time>/ and start empty. Returns the backup's data-relative path, or None.
    data/config.json, data/jobs (host-owned) and data/backups stay. Call under store.lock."""
    import shutil

    if store.get("meta").get("store_version") == STORE_VERSION:
        return None
    data = store.data_dir
    present = [n for n in OLD_DATA if (data / n).exists()]
    moved = None
    if any((data / n).is_dir() and any((data / n).iterdir()) for n in present):
        stamp = datetime.now(TZ).strftime("%Y-%m-%dT%H-%M-%S")
        target = data / "backups" / f"pre-0.4-{stamp}"
        n = 1
        while target.exists():
            target = data / "backups" / f"pre-0.4-{stamp}-{n}"
            n += 1
        target.mkdir(parents=True)
        for name in present:
            shutil.move(str(data / name), str(target / name))
        moved = f"data/backups/{target.name}"
    store._cache.clear()
    store.put("meta", {"store_version": STORE_VERSION, "seeded_at": None, "fixture_schema": None,
                       "created_at": at, "moved_old_data_to": moved})
    return moved


def prune_backups(data_dir: Path, keep: int = 1) -> dict:
    """Delete all but the newest *keep* data/backups/pre-0.4-* folders (names sort by time).
    Only real folders directly under data/backups are touched."""
    import shutil

    root = Path(data_dir) / "backups"
    found = sorted(p for p in root.glob("pre-0.4-*") if p.is_dir() and not p.is_symlink()) if root.is_dir() else []
    old = found[:-keep] if keep else found
    for p in old:
        shutil.rmtree(p, ignore_errors=True)
    return {"removed": [p.name for p in old if not p.exists()], "kept": [p.name for p in found if p.exists()]}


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
