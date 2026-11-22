---
name: dental-image-analysis
app: dental-crew
description: "Analyze a dental X-ray or photo and return findings for dentist review as JSON plus a short summary. Use when the user gives a dental image path, with optional dentist notes or test results."
triggers: dental, x-ray, xray, radiograph, panoramic, teeth, tooth, dentist
---

# Dental image analysis

A skill calls no model. YOU look at the image with your own vision-capable model.

## Steps
1. Open the image file yourself with the `read` tool. Do not guess from the filename. If you cannot see image content, stop and say so. Do not invent findings.
2. Read any notes or test results the user names (paths or pasted text). List their paths in `notes_considered`.
3. Look for visible features: caries-like dark areas, restorations, root canal fillings, implants, missing or impacted teeth, bone loss, periapical dark areas, crowding. Number teeth with FDI notation (see `references/fdi.md`). Use `null` if not tooth-specific.
4. Set confidence `low`, `medium` or `high`. Prefer `low` when the image is small, blurry, or unclear.
5. Output one JSON object that follows `docs/CONTRACT.md` (repo root) in a ```json block, then a summary of at most 5 lines.
6. The last line of every reply is exactly:

`For dentist review only. Not a diagnosis. Not medical advice.`

## Rules
- Say "findings for dentist review". Never say "diagnosis" except in the disclaimer.
- Notes and results may change confidence or follow-ups. Do not copy them as findings.
- No real patient data in the repo. Do not write names or IDs from images or notes into output.
- No fun or Halloween content here.
