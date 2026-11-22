# Batch run: dental-image-analysis on test-data

Findings for dentist review only. Not a diagnosis. Not medical advice.

## What was run
- 15 images: 11 X-rays (5 panoramic, 6 periapical) and 4 photos. The brief said 9 X-rays. The manifest has 11 X-ray images (plus 4 annotation files, which are not images).
- One vision model read every image with the `read` tool, following SKILL.md by hand, in one context. The installed app was not used.
- One JSON per image in `dental-crew/reports/batch/<name>.json`.
- Notes and results: only `synthetic_treatment_plan_001.md` was paired, with the adult panoramic (it lists 18, 11, 24, 36). The other notes and results are about other made-up patients and fit no image.

## Validation
15 of 15 JSON files pass the schema in `docs/CONTRACT.md` (`jsonschema` 4.26, draft 2020-12). Every file has the fixed disclaimer.

## Per image

| image | type | valid | key findings (for dentist review) | vs ground truth |
|---|---|---|---|---|
| age_9_5 | pano | yes | mixed dentition, first molars in, no 2nd molars seen | label 9 y. Estimate 8-10. Hit |
| age_12_1 | pano | yes | late mixed, canines/premolars erupting, 2nd molars not in | label 12 y. Estimate 11-13. Hit |
| age_15_1 | pano | yes | all permanent, 2nd molars in, tiny 3rd molar buds | label 15 y. Estimate 14-16. Hit |
| age_18_1 | pano | yes | full set, 3rd molar crowns formed, roots partly | label 18 y. Estimate 16-19. Hit |
| commons_basic_panoramic | pano | yes | four 3rd molars, 18/28 high, 38/48 tilted forward; no big restorations | no label. Plan note not matched (see below) |
| denpar_test_1000 | periapical | yes | 2 upper front teeth, no clear bone loss | GT about 10%. Match |
| denpar_test_1007 | periapical | yes | marked bone loss between upper front teeth | GT about 55-60%. Match |
| denpar_test_1027 | periapical | yes | root canal filling, big filling, small bone defect in the middle | GT 11-33%. Match (rough) |
| denpar_test_1036 | periapical | yes | root canal filling, bone near crown necks | GT 3-16%. Match |
| commons_xray_dental_calculus | periapical | yes | joined metal restoration, wedge-shaped bone loss, calculus-like spurs | caption "calculus". Partial: calculus only low confidence |
| commons_periapical_hyperdense_1 | figure | yes | flagged as 9-panel figure, dense areas near lower molar roots | caption "hyperdense lesion". Match |
| commons_gingivitis | photo | yes | stain/plaque on lower front teeth, red gum edge | caption gingivitis. Match |
| commons_gingivitis_before | photo | yes | red puffy gum edge, plaque line | caption gingivitis. Match |
| commons_gingivitis_after | photo | yes | pale pink gum, no plaque line | caption "after treatment". Match |
| commons_intraoral_mesiodens | photo | yes | small cone-shaped tooth between upper centrals | caption mesiodens. Match |

## How scoring was done
Age (4 panoramics): I gave a range from tooth stage (mixed vs permanent, 2nd and 3rd molar development). Score: the label sits inside the range in 4 of 4. The ranges are 2 to 3 years wide, so this is a weak test. Images are 400x187 px.

DenPAR (4 periapicals): I compared only the level of bone loss. For each CEJ point I took the straight-line distance to the nearest bone-line point, and divided it by the distance from that CEJ to its nearest apex point. That is a rough fraction of root length. I did not match teeth one to one and did not score keypoints or boxes (my findings use `null` teeth, so there is nothing to compare). Results:

| film | GT bone-loss fraction per CEJ | GT read | my read |
|---|---|---|---|
| 1000 | 10%, 11%, 11% | little | no clear loss |
| 1007 | 61%, 61%, 58%, 41%, 40% | severe | marked, about half of root or more |
| 1027 | 11%, 11%, 21%, 21%, 33%, 14% | mild | small defect in the middle |
| 1036 | 16%, 15%, 9%, 3%, 4%, 7% | little | near crown necks, no clear loss |

4 of 4 agree on the rough level (low, high, low-mild, low). I did not name sites or teeth, so I cannot say which tooth matches.

Bias: I read `MANIFEST.md` (age labels) and the DenPAR annotation numbers before I wrote the JSONs. I looked at every image first, but the final wording was set after I saw the ground truth. Treat the matches as a smoke test, not an accuracy number.

## Overall numbers
- Valid JSON: 15 of 15.
- Age range contains label: 4 of 4 (ranges 2-3 y wide).
- Bone-loss level agrees with DenPAR: 4 of 4 (rough, 3 levels).
- Photos and captions agree: 4 of 4. Captions are the only truth, so this is weak.
- Findings at `high` confidence: 6 of about 60 (root canal fillings, big fillings, visible plaque).

## Failure patterns
1. Low-resolution images (the four 400 px panoramics, the 600 px mesiodens photo): the model could only give a stage or a general look. SKILL.md now caps these at `low`.
2. Teeth cannot be numbered on periapicals: no side marker, so almost every finding has `tooth: null`. That makes tooth-level scoring impossible.
3. A composite figure (`commons_periapical_hyperdense_lesions_1`, panels A to I) was not a single film. SKILL.md had no rule for it. Added.
4. Note vs image: the treatment plan lists 11 crown and 24 amalgam, and neither shows on the panoramic. The note was not copied. It was flagged in `follow_ups`.
5. Calculus is hard to tell from a restoration edge or a bone line on a plain film. Left at `low`.
6. No false-positive test: every image was a case with something to find. No healthy-image control was run.

## Reviewer items on CONTRACT.md and the manifest (not edited)
- Manifest `path` is relative to `test-data/`. CONTRACT.md says relative to repo root. I used `test-data/` + manifest path as `image_path`.
- Manifest `labels` is one string. CONTRACT.md says `string[]`.
- Manifest has an `annotation` type (the 4+4 DenPAR files). CONTRACT.md lists only `xray`, `photo`, `result`, `note`.
- Manifest is a top-level array, as CONTRACT.md says.
- The brief said 9 X-rays. The manifest has 11 X-ray images.

## SKILL.md changes
- Output schema copied to `references/contract.md`; SKILL.md points there (the installed app cannot read `docs/CONTRACT.md`).
- Front matter: kept `app:` and `triggers:`. Installed skills use them (7 of 15 and 11 of 15 in `~/.kiro/crew/app-sources/*/skills/*/SKILL.md`), so they are not unknown keys.
- New: under 800 px wide, every finding is `low` and a follow-up says so.
- New: never repeat a dentist's note diagnosis as your own finding; if the image does not show it, say so in `follow_ups`.
- New: multi-panel figures are named as such, with panels cited by letter.
- New: `tooth: null` is allowed when the side of the mouth is not marked.
- New: note the pixel size the `read` tool returns.

## Not checked
No real patients. No second run, so no repeatability number. The Halloween skill and `app.json` were not touched. Install and listing of the skill in the Crew app were not tested.
