"""Prompt templates of API section 7. The patient is named only by id."""
from __future__ import annotations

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
    if skill:
        lines.append(f"Skill file (read it first and follow it): {root / 'skills' / skill / 'SKILL.md'}")
        # R-0a3fa8d2ec48: load_resource on the skill asked the owner for an extra approval
        # ("Load skill: claim-packet") that sat 180 s and was refused; a read needs none.
        lines.append("Open that file with the read tool. Do not load the skill with load_resource: "
                     "that asks the owner for an extra approval and can run out the time.")
    if action in ("analyze_image", "draft_claim_packet", "draft_note"):
        lines.append(f"Result contract: {contract}")
    return lines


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
            f"Image ({img['type']}): {app.abs_test_path(img['path'])}",
            f"Notes and results for this same patient: {', '.join(notes) or 'none'}",
            f"Patient: {patient['id']} (synthetic), age {patient['age']}.",
        ]
        if run.get("question"):
            lines.append("The dentist asks (a question only, not a file to open): \"" + run["question"].replace('"', "'") + "\"")
        lines += [f"Write the result JSON for image_path \"{img['path']}\".",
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
            plan_text = app.abs_test_path(plan["source_path"])
        else:
            plan_text = "\n| tooth | plan |\n|---|---|\n" + "\n".join(
                f"| #{i['tooth_universal']} (FDI {i['tooth']}) | {i['plan_wording']} |" for i in items)
        cover = "; ".join(f"{i['id']} tooth #{i['tooth_universal']} (FDI {i['tooth']}) {i['plan_wording']}"
                          for i in items)
        return "\n".join([
            f"Run id: {rid}. Use the claim-packet skill.",
            f"Result JSON (accepted findings only): {run_dir / 'accepted_result.json' if result else 'none'}",
            f"Treatment plan: {plan_text}",
            f"Planned items to cover: {cover}",
            f"Call save_claim_packet with run_id \"{rid}\" and the markdown. Then reply: saved."])
    if a == "draft_note":
        current = app.current_analysis(run["image_id"])
        write_json_atomic(run_dir / "current_result.json", current["result"])
        return "\n".join([
            f"Run id: {rid}. Write a short chart note draft for the dentist from this analysis.",
            f"Result JSON: {run_dir / 'current_result.json'}",
            "Use only findings in it. Keep each finding's confidence words. Universal number first, FDI second.",
            "End with: For dentist review only. Not a diagnosis. Not medical advice.",
            f"Call save_note_draft with run_id \"{rid}\", a title and the markdown. Then reply: saved."])
    if a == "draft_post_op":
        msg = app.store.get("messages")[run["target"]["message_id"]]
        appt = app.store.get("appointments").get(msg.get("for_appointment_id") or "")
        after = appt["kind"] if appt else "a dental visit"
        if appt and appt.get("note"):
            after += f", {appt['note']}"
        name = app.store.get("practice")["practice"]["name"]
        return "\n".join([
            f"Run id: {rid}. Write a kind, plain post-visit text message (under 600 characters) for a patient after: {after}.",
            f"No names. No diagnosis. Say to call the office if worried. Sign as \"{name}\".",
            f"Call save_note_draft with run_id \"{rid}\", title \"Post-op message\" and the text. Then reply: saved."])
    patient = app.patient(run["patient_id"])
    consent = patient["consent"]
    _, photo = app.find_image(run["image_id"])
    _, xray = app.find_image(run["target"]["compare_image_id"])
    return "\n".join([
        f"Run id: {rid}. Use the halloween-content skill. The patient's OK is recorded "
        f"({consent.get('halloween_recorded_by')} at {consent.get('halloween_recorded_at')}).",
        f"Photo: {app.abs_test_path(photo['path'])}",
        f"X-ray: {app.abs_test_path(xray['path'])}",
        f"Do not save files. Call save_halloween with run_id \"{rid}\" and title, caption, poem, costume, svg, "
        "and footer \"Just for fun. Not dental advice.\". Then reply: saved."])
