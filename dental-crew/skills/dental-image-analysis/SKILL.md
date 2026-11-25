---
name: dental-image-analysis
app: dental-crew
description: "Analyze a dental X-ray or photo and return findings for dentist review as JSON plus a short summary. Use when the user gives a dental image path, with optional dentist notes or test results."
triggers: dental, x-ray, xray, radiograph, panoramic, teeth, tooth, dentist
---

# Dental image analysis

A skill calls no model. YOU look at the image with your own vision-capable model.

## Steps
1. Look at the image: it may be attached to the message; otherwise open it with the `read` tool by the full path the message marks (open). Never open a relative path such as an `image_path` value. Do not guess from the filename. If you cannot see image content, stop, return no result, and say so. Do not invent findings. Note the pixel size you see.
2. Read any notes or test results the user names (paths or pasted text). List their paths in `notes_considered`.
3. Look for visible features: caries-like dark areas, restorations, root canal fillings, implants, missing or impacted teeth, bone loss, periapical dark areas, crowding. Number teeth with FDI notation in `tooth`, and fill `tooth_universal` with the US Universal number from the FDI table file the message marks (open). Use `null` for both if not tooth-specific, or if the side of the mouth is not marked and you cannot be sure.
4. Set confidence `low`, `medium` or `high`. Prefer `low` when the image is blurry or unclear. If the image is under 800 px wide, every finding is `low`, and add a follow-up saying the image is too small.
5. If the image is a multi-panel figure (labelled A, B, C ...) or mixes X-ray and scan views, say so in a finding and refer to panels by letter. Do not treat it as one patient film.
6. Output one JSON object that follows the result contract the message marks (open) in a ```json block, then a summary of at most 5 lines.
7. The last line of every reply is exactly:

`For dentist review only. Not a diagnosis. Not medical advice.`

## Rules
- Say "findings for dentist review". Never say "diagnosis" except in the disclaimer.
- Notes and results may change confidence or follow-ups. Never repeat a diagnosis from a dentist's note as your own finding. If the image does not show what the note says, say so in `follow_ups`.
- No real patient data in the repo. Do not write names or IDs from images or notes into output.
- No fun or Halloween content here.
