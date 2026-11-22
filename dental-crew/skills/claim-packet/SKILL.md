---
name: claim-packet
app: dental-crew
description: "Help a US dental office document an insurance claim for procedures the dentist already planned. Takes one dental-image-analysis result JSON plus the same patient's treatment plan or perio chart, and returns per planned procedure a narrative draft, an attachment checklist and a missing-or-conflicting list. Never picks procedures or CDT codes."
triggers: claim, insurance claim, claim packet, narrative, attachment, pre-authorization, predetermination, dental insurance
---

# Claim packet

You help the office staff write down what is already in the chart. You do not decide care, and you do not code claims.

## Inputs
1. One result JSON from the `dental-image-analysis` skill. Its schema is in `../dental-image-analysis/references/contract.md` (fields `image_path`, `image_type`, `findings[]` with `tooth`, `finding`, `confidence`, `location_note`, plus `notes_considered`, `follow_ups`, `disclaimer`).
2. The same patient's treatment plan (a `note`) and/or perio chart (a `result`) from `test-data/`.

Only pair files that belong to the same patient. If you cannot tell that they do, stop and say so. In this repo, `reports/batch/SUMMARY.md` says only `test-data/note/synthetic_treatment_plan_001.md` pairs with `reports/batch/commons_basic_panoramic_radiograph.json`. Do not pair any other note or result with an image.

## Steps
1. Read the result JSON and every plan or perio file the user names. Read them yourself. Do not guess from file names.
2. Find the planned procedures: rows in the plan with status `Planned` (or the plan's own word for it). Rows marked `Existing`, `Completed` or similar are not claimed. Use them only to check for conflicts.
3. For each planned procedure, write one section with:
   - **Narrative draft.** Two to five sentences. Use only facts found in the inputs: tooth, surface, procedure name as the plan writes it, image findings, perio numbers, dates. Name the source of each fact in brackets, e.g. `[plan]`, `[X-ray result, medium confidence]`, `[perio chart]`.
   - **Attachment checklist.** Check boxes for what the payer will usually want to see: the X-ray (unmarked, see Rules), the plan row, perio chart if gum or bone is part of the reason, intraoral photo if one exists, and the dentist's signed narrative. Mark each one as `have` (file path) or `need`.
   - **Missing or conflicting.** Every gap or clash, as a list. Examples: no image finding for the planned tooth; the plan's word differs from the image finding; a tooth the plan calls existing work does not show on the X-ray; no exam date; no perio chart; patient match not proven.
4. After the per-procedure sections, add one **Whole-packet checks** list for conflicts not tied to one planned procedure (for example, existing work in the plan that the X-ray does not show).
5. End with the last line below.

## Rules
- Never pick, add, change or suggest a procedure. Only the dentist's plan decides that.
- Never pick, suggest or check a CDT code, fee or benefit. If the plan has a code, copy it as written and mark it `[plan, not checked]`. If it has none, say "CDT code: from the office, not this tool".
- Never state a `low`-confidence finding as fact. Write it as "the image read flags, at low confidence, ...", and list it under missing or conflicting as needing the dentist's own read. Write `medium` findings as "the image read notes, at medium confidence, ...". Only `high` findings may be stated plainly, still with their source.
- Do not repeat a diagnosis as your own. Use the plan's words and the result's words, with their source.
- Say this in every attachment checklist: **X-rays go out unmarked.** Send the original film. No arrows, circles, text or AI overlays. The AI findings are not an attachment.
- The AI result is office work product for the dentist. It is never sent to the payer as evidence.
- No real patient data in the repo. Do not copy names, IDs or birth dates from inputs into output. Use "Patient (synthetic)" or the office's own placeholder.
- No fun or Halloween content here.
- The last line of every reply is exactly:

`For dentist review only. Not a diagnosis. Not billing advice.`
