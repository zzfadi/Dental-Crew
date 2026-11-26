"""One App object per data folder, shared by routes.py and hooks.py."""
from __future__ import annotations

import json
import re
import logging
from pathlib import Path

from .store import Store, read_config

APP_NAME = "dental-crew"
APP_ROOT = Path(__file__).resolve().parent.parent
log = logging.getLogger("kirocrew.app.dental-crew")

ROLE_RULES = {  # API section 6
    "note_admin": {"front_desk", "office_manager", "hygienist", "dentist"},
    "note_clinical": {"hygienist", "dentist"},
    "run_clinical": {"hygienist", "dentist"},
    "run_office": {"front_desk", "office_manager", "hygienist", "dentist"},
    "decide_finding_or_packet": {"dentist"},
    "accept_draft": {"hygienist", "dentist"},
    "settings": {"office_manager", "dentist"},
    "any": {"front_desk", "office_manager", "hygienist", "dentist"},
}


class ApiError(Exception):
    def __init__(self, status: int, code: str, message: str, **details):
        super().__init__(message)
        self.status, self.code, self.message, self.details = status, code, message, details


class App:
    def __init__(self, ctx, app_root: Path = APP_ROOT):
        from .engine import Engine

        self.ctx = ctx
        self.app_root = Path(app_root)
        self.data_dir = Path(ctx.data_dir)
        self.store = Store(ctx.storage, self.data_dir)
        self.engine = Engine(self)
        self.started = False
        self.degraded: str | None = None

    # -- people -------------------------------------------------------------
    def user(self, body: dict) -> tuple[str, str]:
        uid = body.get("user_id")
        if uid is None:
            raise ApiError(400, "missing_field", "Pick who you are first.", field="user_id")
        practice = self.store.get("practice")
        for person in practice.get("providers", []) + practice.get("staff", []):
            if person["id"] == uid:
                return uid, person["role"]
        raise ApiError(400, "unknown_user", "We do not know that person.", user_id=str(uid))

    def allow(self, role: str, rule: str, op: str = "", resource: str = "") -> None:
        if role not in ROLE_RULES[rule]:
            if op:
                self.audit(op, "denied", resource, f"role {role}")
            raise ApiError(403, "role_not_allowed", "Your role cannot do this. (Demo roles, not access control.)",
                           role=role)

    def audit(self, op: str, outcome: str, resource: str = "", error: str = "") -> None:
        if self.ctx.audit is not None:
            self.ctx.audit.record(op, outcome, resources=resource, error=error)

    # -- lookups ------------------------------------------------------------
    def patient(self, pid) -> dict:
        p = self.store.get("patients").get(pid)
        if p is None:
            raise ApiError(404, "not_found", "That patient is not in the chart.", kind="patient")
        return p

    def find_image(self, image_id) -> tuple[str | None, dict]:
        for p in self.store.get("patients").values():
            for img in p["images"]:
                if img["id"] == image_id:
                    return p["id"], img
        for img in self.store.get("practice").get("unassigned_images", []):
            if img["id"] == image_id:
                return None, img
        raise ApiError(404, "not_found", "That image is not on file.", kind="image")

    def settings(self) -> dict:
        """0.4: data/config.json, read fresh on every use (spec section 7). Untrusted."""
        return read_config(self.data_dir)

    def test_root(self) -> Path:
        """The owner's test-data folder, checked again on every use (build review r3 #5, #6, #8)."""
        root = self.settings().get("test_data_root") or ""
        if not root or not isinstance(root, str):
            raise ApiError(409, "test_data_root_unset",
                           "The test-data folder is not set. Set it in About, under Settings, then try again.")
        try:
            return check_root(root)[0]
        except ApiError:
            raise ApiError(409, "test_data_root_unset",
                           "The saved test-data folder is no longer valid. Set it again in About, under Settings.")

    def resolve_test_file(self, repo_path: str) -> Path:
        """One root check for every file the app reads, attaches or names in a prompt.
        The real path (symlinks resolved) must be a file inside the test-data folder."""
        root = self.test_root()
        if not isinstance(repo_path, str) or not repo_path or "\x00" in repo_path:
            raise ApiError(400, "outside_test_data", "That file is outside the test-data folder.")
        rel = repo_path[len("test-data/"):] if repo_path.startswith("test-data/") else repo_path
        real = (root / rel).resolve()
        if not real.is_relative_to(root):
            raise ApiError(400, "outside_test_data", "That file is outside the test-data folder.")
        if not real.is_file():
            raise ApiError(404, "file_missing", "That file is not there.", path=repo_path)
        return real

    resolve_image_file = resolve_test_file

    def canonical_test_path(self, repo_path: str) -> str:
        """test-data/ plus the real path inside the root, so one file has one spelling (break try d-wire)."""
        return "test-data/" + self.resolve_test_file(repo_path).relative_to(self.test_root()).as_posix()

    def abs_test_path(self, repo_path: str) -> str:
        return str(self.resolve_test_file(repo_path))

    def manifest_entry(self, repo_path: str) -> dict | None:
        try:
            entries = check_root(str(self.test_root()))[1]
        except ApiError:
            return None
        rel = repo_path[len("test-data/"):] if repo_path.startswith("test-data/") else repo_path
        return next((e for e in entries if e.get("path") == rel), None)

    def manifest_entries(self) -> list:
        try:
            return check_root(str(self.test_root()))[1]
        except ApiError:
            return []

    def current_analysis(self, image_id: str) -> dict | None:
        mine = [a for a in self.store.get("analyses").values() if a["image_id"] == image_id]
        return max(mine, key=lambda a: (a["created_at"], a["source"] == "run"), default=None)

    def claim_analyses(self, claim: dict) -> list[dict]:
        """The claim's own analysis, or, when it has no analysis_id, the current analysis
        of each of the patient's images (build review point 1)."""
        analyses = self.store.get("analyses")
        if claim.get("analysis_id"):
            a = analyses.get(claim["analysis_id"])
            return [a] if a else []
        images = [i["id"] for i in self.patient(claim["patient_id"])["images"]]
        return [a for a in (self.current_analysis(i) for i in images) if a]


MANIFEST_TYPES = {"xray", "photo", "result", "note", "annotation", "fixture"}  # fixture: test-data/practice/
MANIFEST_MAX_BYTES = 1024 * 1024


# d-wire credits (review r5 #14): license links come from this fixed map, never from manifest text.
LICENSE_URLS = {
    "CC0-1.0": "https://creativecommons.org/publicdomain/zero/1.0/",
    "CC-BY-2.0": "https://creativecommons.org/licenses/by/2.0/",
    "CC-BY-3.0": "https://creativecommons.org/licenses/by/3.0/",
    "CC-BY-4.0": "https://creativecommons.org/licenses/by/4.0/",
}
PATIENT_TAG = re.compile(r"(?:^|; )patient: (P-\d{3})\Z")  # \Z: a trailing newline does not count


def safe_url(u) -> str | None:
    """Only a plain https URL from the manifest becomes a link (no javascript:, data: or spaces)."""
    return u if isinstance(u, str) and re.fullmatch(r"https://[A-Za-z0-9.-]+(/[A-Za-z0-9._~%/:@!$&'()*+,;=?#-]*)?", u) else None


def view_label(img: dict) -> str:
    """How an image is named on screen (review r5 #13). Never 'bitewing' or 'periapical' for xray/intraoral/."""
    p = img.get("path", "")
    if img.get("type") == "photo":
        return "Intraoral photo"
    if "/panoramic/" in p:
        return "Panoramic X-ray"
    if "/periapical/" in p:
        return "Periapical X-ray"
    return "Intraoral X-ray (view not given)"


def check_root(root: str) -> tuple[Path, list]:
    """(resolved root, manifest entries) when *root* is a valid test-data folder, else ApiError 400.

    Valid: an absolute path whose real path (symlinks resolved) is a folder named
    test-data, holding a manifest.json (itself inside that folder) that is a non-empty
    list of {path, type, source_url, license, synthetic, labels} entries (docs/CONTRACT.md).
    """
    def no(code, msg):
        raise ApiError(400, code, msg)

    if not isinstance(root, str) or not root.startswith("/") or "\x00" in root:
        no("not_absolute", "Use a full path that starts with /.")
    real = Path(root).resolve()
    if real.name != "test-data" or not real.is_dir():
        no("not_test_data", "Pick the folder named test-data from this repo. Other folders are not allowed.")
    man = (real / "manifest.json").resolve()
    if not man.is_relative_to(real) or not man.is_file():
        no("no_manifest", "That test-data folder has no manifest.json.")
    try:
        if man.stat().st_size > MANIFEST_MAX_BYTES:
            raise ValueError
        entries = json.loads(man.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        no("bad_manifest", "That manifest.json could not be read as this app's test-data list.")
    ok = isinstance(entries, list) and entries and all(
        isinstance(e, dict)
        and isinstance(e.get("path"), str) and e["path"] and not e["path"].startswith("/")
        and ".." not in Path(e["path"]).parts
        and e.get("type") in MANIFEST_TYPES
        and isinstance(e.get("source_url"), str) and isinstance(e.get("license"), str)
        and isinstance(e.get("synthetic"), bool) and isinstance(e.get("labels"), str)
        and isinstance(e.get("author", ""), str)
        for e in entries)
    if not ok:
        no("bad_manifest", "That manifest.json is not this app's test-data list.")
    return real, entries


_apps: dict[str, App] = {}


def get_app(ctx) -> App:
    key = str(Path(ctx.data_dir).resolve())
    app = _apps.get(key)
    if app is None or app.ctx is not ctx:
        app = App(ctx)
        _apps[key] = app
    return app


def stored_app(ctx) -> App:
    """The App stored for ctx's data folder, whatever ctx it was built with. Shutdown gets a
    fresh ctx (K apps/hooks_integration.py:801-809), and only the stored App holds the live turns."""
    return _apps.get(str(Path(ctx.data_dir).resolve())) or get_app(ctx)


def drop_app(ctx) -> None:
    """Forget the App for ctx's data folder (on_shutdown, and test teardown)."""
    _apps.pop(str(Path(ctx.data_dir).resolve()), None)
