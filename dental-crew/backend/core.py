"""One App object per data folder, shared by routes.py and hooks.py."""
from __future__ import annotations

import json
import logging
from pathlib import Path

from .store import Store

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
    "reseed": {"office_manager"},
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
        return self.store.get("settings")

    def test_root(self) -> Path:
        root = self.settings().get("test_data_root") or ""
        if not root:
            raise ApiError(409, "test_data_root_unset",
                           "The test-data folder is not set. Set it in About, under Settings, then try again.")
        return Path(root)

    def resolve_image_file(self, repo_path: str, allow_outside: bool = False) -> Path:
        root = self.test_root()
        rel = repo_path[len("test-data/"):] if repo_path.startswith("test-data/") else repo_path
        real = (root / rel).resolve()
        if not allow_outside and not real.is_relative_to(root.resolve()):
            raise ApiError(400, "outside_test_data", "That file is outside the test-data folder.")
        if not real.is_file():
            raise ApiError(404, "file_missing", "That file is not there.", path=repo_path)
        return real

    def abs_test_path(self, repo_path: str) -> str:
        rel = repo_path[len("test-data/"):] if repo_path.startswith("test-data/") else repo_path
        return str(self.test_root() / rel)

    def manifest_entry(self, repo_path: str) -> dict | None:
        root = self.settings().get("test_data_root") or ""
        if not root:
            return None
        try:
            entries = json.loads((Path(root) / "manifest.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return None
        rel = repo_path[len("test-data/"):] if repo_path.startswith("test-data/") else repo_path
        return next((e for e in entries if isinstance(e, dict) and e.get("path") == rel), None)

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


_apps: dict[str, App] = {}


def get_app(ctx) -> App:
    key = str(Path(ctx.data_dir).resolve())
    app = _apps.get(key)
    if app is None or app.ctx is not ctx:
        app = App(ctx)
        _apps[key] = app
    return app


def drop_app(ctx) -> None:
    _apps.pop(str(Path(ctx.data_dir).resolve()), None)
