# Output review r1
Seen at 2026-11-22 06:55 PST, HEAD c57c8ad. Other workers may have edited since.
Checks: app.json/agent vs installed apps (pptx-maker, auto-improvement); EXIF by JPEG-segment scan (exiftool and PIL absent): no APP1/APP2/APP13/COM in any .jpg.

1. HIGH docs/CONTRACT.md:3-13 vs test-data/manifest.json: paths are relative to `test-data/`, contract says repo root. Fix: say "relative to test-data/" (or prefix paths).
2. HIGH docs/CONTRACT.md:13 vs manifest.json: `labels` is a string in all 27 entries, contract says string[]. Fix: change contract to string (cheaper) or convert.
3. MED docs/CONTRACT.md:9 vs manifest.json: type `annotation` (8 DenPAR json) is not in the enum. Fix: add `annotation`.
4. MED manifest.json `license`: free text like "CC-BY-3.0 (Coronation Dental Specialty Group)". Fix: add an `author` field; keep `license` an SPDX id. Contract example says "CC-BY-4.0".
5. HIGH dental-crew/reports/smoke-test.md:34-36: CC BY 3.0 fixture has no author credit ("credit the Commons file page author" only). Fix: name Coronation Dental Specialty Group, link license and file page, add to `dental-crew/reports/fixtures/ATTRIBUTION.md`. Also say it was resized (1280px).
6. LOW smoke-test.md:34: "test-data/ did not exist" is stale; same image is in test-data/xray/panoramic. Fix: point fixture at it or drop the duplicate.
7. MED test-data/MANIFEST.md:3,5: says photos were EXIF-stripped; x-rays (Zenodo, Commons) are not claimed. Scan shows them clean too. Fix: state "all JPEGs scanned, no metadata segments". Not checked: DICOM-style burned-in text in pixels, PNG/TIFF.
8. LOW MANIFEST.md:3: "Total size about 6.4 MB" and "pixel sizes below in the listing script output" are vague. Fix: delete the sentence or list sizes.
9. MED SKILL.md:1-5: front matter has `app:` and `triggers:`. Unverified vs docs (Manifest page 404). Fix: compare with an installed skill's SKILL.md; keep only `name`, `description` if unsure.
10. MED SKILL.md:13: good (read tool, stop if no image). But the agent has `read` only through its tools list; add an explicit step to state image size and quality in `findings` when low-res (age_* are 400px). Fix: add "if width < 800px, cap confidence at low".
11. MED SKILL.md:17: points to `docs/CONTRACT.md` at repo root. That path is NOT in the installed app copy, so the installed skill cannot read it. Fix: copy the schema to `dental-crew/skills/dental-image-analysis/references/contract.md` and link there.
12. LOW SKILL.md:15: tooth-specific rule lacks "child teeth 51-85" hint in prose; the schema regex `^([1-4][1-8]|[5-8][1-5])$` is correct. No change needed beyond fdi.md link.
13. MED SKILL.md:23: forbids the word "diagnosis" but the manifest text notes ("dx:" in synthetic SOAP note) can leak. Fix: add "do not repeat diagnoses from notes as your own findings" (line 24 partly covers it). Disclaimer line is present and exact: OK.
14. LOW dental-crew/agents/dental-analyst.json:5: `write` tool is not needed for review and widens risk. Fix: remove `write` unless results are saved. No `mcpServers`/`resources`: fine; `model: auto` unverified.
15. LOW dental-crew/app.json: `license`, `minKiroCrewVersion`, `tags`, `author` match installed examples; no invented fields. `permissions.network:false` shape differs from examples (`permissions.api[]`). Fix: confirm the shape is accepted (install ran, so likely OK). `displayName` set: OK.
16. LOW README.md:13-14: privacy says "read by the model your Crew agent uses". Fix: add "Images may leave this machine to the model provider; do not use real patient photos without consent/approval." Also `private/` is ignored but test-data/ is tracked: OK.
17. LOW .gitignore: add `*.dcm`, `*.env`, and `private/**` already covered. LICENSE MIT covers code only. Fix: note in README that test-data keeps its own licenses (CC-BY needs credit on redistribution).
