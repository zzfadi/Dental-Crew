> **Superseded:** the app is now installed and enabled, and the skill is registered (commit 9797227).

# Smoke test: dental-image-analysis

Date: 2026-11-22. Result: **vision OK, schema OK, install BLOCKED by sandbox.**

## Install
Command: `kirocrew app install ./dental-crew` (from repo root).
Result: failed. `gateway refused: The gateway could not verify this process as the local owner. Make this request inside the gateway's own host or container, not from an agent's shell or a sandbox. Nothing was installed.`
Also `~/.kiro/crew/member-records` is not readable from the worker sandbox.
I did not try `POST /api/apps/install` or other routes: same owner check, and it would bypass it.
So "skill is listed" is **not confirmed**. Run this from a normal terminal:
```
kirocrew app install ./dental-crew && kirocrew app list | grep dental
```

### Install follow-up (owner installed it)
- `kirocrew app list` from the worker sandbox crashes (`PermissionError ... member-records/.moved-from-trust`) and prints no `dental-crew` line. Not confirmed through `list`.
- `kirocrew app info dental-crew` works: version 0.1.0, source `/Users/fadialzuabi/Developer/kiroween2026/dental-crew`, agents `agents/dental-analyst.json`, skills `skills/dental-image-analysis`.
- `~/.kiro/crew/apps/dental-crew/installed.json` exists: `"enabled": false`, installed 2026-11-22T14:50:29Z. `skills/dental-image-analysis` is present in the installed copy.
- The app is installed but **disabled** (`defaultEnabled: false`). The skill should list once the owner enables it: `kirocrew app enable dental-crew`.

### Enabled (owner clicked Enable in Apps > Library)
- `~/.kiro/crew/apps/dental-crew/installed.json`: `"enabled": true`, version 0.1.0.
- Skill registered: `~/.kiro/crew/skills/dental-image-analysis` exists, and `~/.kiro/crew/skills/dental-crew/dental-image-analysis` (app family) exists.
- `kirocrew app list` still crashes in the worker sandbox (prints nothing for `dental-crew`), so the listing is confirmed from these files, not from that command.

## Image used
- Path: `dental-crew/reports/fixtures/basic-panoramic-radiograph.jpg` (resized to 1280px wide, 1280x623; the full 2843px original is `test-data/xray/panoramic/commons_basic_panoramic_radiograph.jpg`)
- Source: https://commons.wikimedia.org/wiki/File:Basic_panoramic_radiograph.jpg
- Author: Coronation Dental Specialty Group. License: [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Public, de-identified panoramic X-ray. Full credit in `dental-crew/reports/fixtures/ATTRIBUTION.md`.
- The fixture was made before `test-data/` existed; the same image now also lives there at full size.

## Did the model see the image?
Yes. I opened the file with the `read` tool. It showed an adult panoramic X-ray with all teeth, and four third molars (upper ones high, lower ones tilted). The findings below come from that content.
Model: the session's own model (`auto`). The image stayed on this machine and was read by that model only.
The skill was followed by hand in this session, not triggered through the installed app (not installed).

## JSON output
File: `dental-crew/reports/fixtures/smoke-result.json`
```json
{
  "image_path": "dental-crew/reports/fixtures/basic-panoramic-radiograph.jpg",
  "image_type": "xray",
  "findings": [
    {"tooth": "18", "finding": "Third molar sits high and tilted, crown appears not fully erupted", "confidence": "medium", "location_note": "Upper left of image (patient's right), above the second molar"},
    {"tooth": "28", "finding": "Third molar sits high, crown appears not fully erupted", "confidence": "medium", "location_note": "Upper right of image (patient's left)"},
    {"tooth": "48", "finding": "Third molar tilted toward the second molar, possible impaction", "confidence": "medium", "location_note": "Lower left of image (patient's right), near the mandibular angle"},
    {"tooth": "38", "finding": "Third molar tilted toward the second molar, possible impaction", "confidence": "medium", "location_note": "Lower right of image (patient's left)"},
    {"tooth": null, "finding": "Full adult set of teeth visible. No obvious restorations, implants or large dark lesions seen at this resolution", "confidence": "low", "location_note": "Whole arch; image is 1280x623 so small lesions may be missed"}
  ],
  "notes_considered": [],
  "follow_ups": [
    "Dentist to assess the four third molars for impaction and need for removal",
    "Check for small caries and bone level on bitewing or periapical films"
  ],
  "disclaimer": "For dentist review only. Not a diagnosis. Not medical advice."
}
```
Summary: Full adult set. Four third molars, probably not fully erupted, two lower ones tilted. Nothing else obvious at this size. Findings for dentist review.

For dentist review only. Not a diagnosis. Not medical advice.

## Contract validation
Validated: JSON Schema from `docs/CONTRACT.md` vs the JSON above, using python `jsonschema` Draft 2020-12. Result: VALID.

## Skipped / not checked
- App install, skill listing, agent listing in Crew (blocked, see above).
- Notes/test-results path (none given; `notes_considered` is empty).
- Accuracy of findings: not checked by a dentist. Third-molar calls are medium confidence.
- Manifest field names checked against installed examples and the apps overview page. The Manifest reference page returned 404, so `author`, `tags`, `defaultEnabled`, `license` and `minKiroCrewVersion` follow the examples only. The agent JSON format follows `pptx-maker` examples.
- `"permissions": {"network": false}` was copied from the docs example; nothing else is requested.
