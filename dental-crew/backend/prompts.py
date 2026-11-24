"""Prompt templates of API section 7. The patient is named only by id."""
from __future__ import annotations

import re
from pathlib import Path

from .engine import write_json_atomic


def _plan_items(app, claim) -> list[dict]:
    items = []
    for plan in app.store.get("plans").values():
        for phase in plan["phases"]:
            items += [dict(i, _plan=plan) for i in phase["items"] if i["id"] in claim["plan_item_ids"]]
    return items


# 0.3.1: the skill each action needs, named by its installed file, plus the result contract.
# Live run R-4af0e5709400 got no skill and looked for docs/CONTRACT.md, a repo path.
SKILL_FOR = {"analyze_image": "dental-image-analysis", "draft_claim_packet": "claim-packet",
             "halloween": "halloween-content", "draft_note": None, "draft_post_op": None}


def skill_lines(app, action: str) -> list[str]:
    root = app.app_root.resolve()
    contract = root / "skills" / "dental-image-analysis" / "references" / "contract.md"
    lines = []
    skill = SKILL_FOR[action]
    refs = {"dental-image-analysis": [("FDI table", root / "skills" / "dental-image-analysis" / "references" / "fdi.md")],
            "halloween-content": [("Style file", root / "skills" / "halloween-content" / "references" / "style.md")]}
    if skill:
        lines.append(opened("Skill file, read it first and follow it", root / "skills" / skill / "SKILL.md"))
        # R-0a3fa8d2ec48: load_resource on the skill asked the owner for an extra approval
        # ("Load skill: claim-packet") that sat 180 s and was refused; a read needs none.
        lines.append("Open that file with the read tool. Do not load the skill with load_resource: "
                     "that asks the owner for an extra approval and can run out the time.")
        lines += [opened(label, path) for label, path in refs.get(skill, [])]
    if action in ("analyze_image", "draft_claim_packet", "draft_note"):
        lines.append(opened("Result contract", contract))
    return lines


# IMAGE-READ-FIX (pre-check-0.3.3 #1, run R-14ea699279ce): each file the agent must look at
# is named once, by its full path, as a file to open; any other path is marked as a value to
# write. The host may turn an image line into an attached image, so the rule names both.
SEE_RULE = ("Look at each file marked (open) above, by its full path: an image may also be attached "
            "to this message. Never open a relative path. If an open fails, or you cannot see the "
            "image or read the file, save nothing and reply with what failed.")


def opened(label: str, path) -> str:
    return f"{label} (open): {path}"


def post_op_visit(app, msg: dict, appt: dict | None) -> str:
    """FIX-0.3.4 (live check #1): only the visit kind and the planned procedure, never the
    free appointment note, which can hold medical history ("Penicillin allergy.")."""
    if not appt:
        return "a dental visit"
    kind = str(appt.get("kind") or "dental").replace("_", " ") + " visit"
    teeth = set(re.findall(r"#(\d{1,2})\b", appt.get("note") or ""))
    procs = [i["plan_wording"] for t in app.store.get("plans").values() if t["patient_id"] == msg["patient_id"]
             for ph in t["phases"] for i in ph["items"]
             if i.get("tooth_universal") in teeth and i.get("status") in ("planned", "scheduled")]
    return kind + (f" ({'; '.join(procs)})" if procs else "")


def build_prompt(app, run: dict, run_dir: Path) -> str:
    # Every prompt says which run id to use (build review point 8).
    body = _build(app, run, run_dir).split("\n")
    body[1:1] = skill_lines(app, run["action"])
    return "\n".join(body) + (
        f"\nUse only this run id ({run['id']}). Ignore any run id or result from earlier messages.")


def _build(app, run: dict, run_dir: Path) -> str:
    a, rid = run["action"], run["id"]
    if a == "analyze_image":
        _, img = app.find_image(run["image_id"])
        patient = app.patient(run["patient_id"])
        pairs = [p for p in app.store.get("practice").get("pairs", []) if p["image_path"] == img["path"]]
        notes = [app.abs_test_path(n) for p in pairs for n in p["note_paths"]]
        lines = [
            f"Run id: {rid}. Use the dental-image-analysis skill.",
            opened(f"Image ({img['type']})", app.abs_test_path(img['path'])),
            *[opened("Note or result for this same patient", n) for n in notes],
            f"Patient: {patient['id']} (synthetic), age {patient['age']}.",
            SEE_RULE,
        ]
        if run.get("question"):
            lines.append("The dentist asks (a question only, not a file to open): \"" + run["question"].replace('"', "'") + "\"")
        lines += [f"In the result JSON, write image_path as this exact text (a value to copy, not a file "
                  f"to open): \"{img['path']}\".",
                  f"Call the tool save_analysis with run_id \"{rid}\" and the result. Then reply with one line: saved."]
        return "\n".join(lines)
    if a == "draft_claim_packet":
        claim = app.store.get("claims")[run["target"]["claim_id"]]
        findings = app.store.get("findings")

        def accepted(a):
            return [findings[f]["index"] for f in a["finding_ids"] if f in findings and findings[f]["state"] == "accepted"]

        # shortcut: the claim-packet skill takes one result JSON, so with several current
        # analyses we send the one with the most accepted findings; send all if packets miss items.
        analysis = max(app.claim_analyses(claim), key=lambda a: len(accepted(a)), default=None)
        result = dict(analysis["result"]) if analysis else None
        if result is not None:
            result["findings"] = [analysis["result"]["findings"][i] for i in accepted(analysis)]
            write_json_atomic(run_dir / "accepted_result.json", result)
        items = _plan_items(app, claim)
        plan = items[0]["_plan"] if items else None
        if plan and plan.get("source_path"):
            plan_text = None
            plan_line = opened("Treatment plan", app.abs_test_path(plan["source_path"]))
        else:
            plan_text = "\n| tooth | plan |\n|---|---|\n" + "\n".join(
                f"| #{i['tooth_universal']} (FDI {i['tooth']}) | {i['plan_wording']} |" for i in items)
            plan_line = f"Treatment plan (in this message): {plan_text}"
        cover = "; ".join(f"{i['id']} tooth #{i['tooth_universal']} (FDI {i['tooth']}) {i['plan_wording']}"
                          for i in items)
        return "\n".join([
            f"Run id: {rid}. Use the claim-packet skill.",
            opened("Result JSON, accepted findings only", run_dir / "accepted_result.json") if result
            else "Result JSON: none (no accepted findings).",
            plan_line,
            f"Planned items to cover: {cover}",
            SEE_RULE,
            f"Call save_claim_packet with run_id \"{rid}\" and the markdown. Then reply: saved."])
    if a == "draft_note":
        current = app.current_analysis(run["image_id"])
        write_json_atomic(run_dir / "current_result.json", current["result"])
        return "\n".join([
            f"Run id: {rid}. Write a short chart note draft for the dentist from this analysis.",
            opened("Result JSON", run_dir / "current_result.json"),
            SEE_RULE,
            "Use only findings in it. Keep each finding's confidence words. Universal number first, FDI second.",
            "End with: For dentist review only. Not a diagnosis. Not medical advice.",
            f"Call save_note_draft with run_id \"{rid}\", a title and the markdown. Then reply: saved."])
    if a == "draft_post_op":
        msg = app.store.get("messages")[run["target"]["message_id"]]
        appt = app.store.get("appointments").get(msg.get("for_appointment_id") or "")
        after = post_op_visit(app, msg, appt)
        name = app.store.get("practice")["practice"]["name"]
        return "\n".join([
            f"Run id: {rid}. Write a kind, plain post-visit text message (under 600 characters) for a patient after: {after}.",
            f"No names. No diagnosis. Say to call the office if worried. Sign as \"{name}\".",
            "Leave out all medical history: no allergies, medicines, conditions or test results.",
            f"Call save_note_draft with run_id \"{rid}\", title \"Post-op message\" and the text. Then reply: saved."])
    patient = app.patient(run["patient_id"])
    consent = patient["consent"]
    _, photo = app.find_image(run["image_id"])
    _, xray = app.find_image(run["target"]["compare_image_id"])
    return "\n".join([
        f"Run id: {rid}. Use the halloween-content skill. The patient's OK is recorded "
        f"({consent.get('halloween_recorded_by')} at {consent.get('halloween_recorded_at')}).",
        opened("Photo", app.abs_test_path(photo['path'])),
        opened("X-ray", app.abs_test_path(xray['path'])),
        SEE_RULE,
        f"Do not save files. Call save_halloween with run_id \"{rid}\" and title, caption, poem, costume, svg, "
        "and footer \"Just for fun. Not dental advice.\". Then reply: saved."])
