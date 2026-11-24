# Dental Crew: dentist review kit (20 minutes)

## 1. Note to the dentist

Thank you for looking. Dental Crew is a demo office system (version 0.2.0). An AI reads X-rays and photos. Each read is a draft. The dentist accepts or rejects every finding.

> Demo only. Not FDA-cleared. Not for clinical decisions.
>
> It is not FDA-cleared. No one has asked the FDA to clear it.
>
> "For dentist review only. Not a diagnosis. Not medical advice."

- Every patient is made up. The images are public test images.
- It takes about 20 minutes over screen share. The owner drives.
- Please bring no real patient images or details.
- The owner will ask before recording the call.

## 2. The 20-minute tour (owner drives)

| # | screen | min | what to try |
|---|---|---|---|
| 1 | About | 2 | Read the fact label. Show Settings: test-data folder. |
| 2 | Today | 2 | Huddle cards, alerts, "Needs you" list. |
| 3 | Patients + chart | 3 | Search "Morgan". Open the chart, Perio and Notes tabs. |
| 4 | Imaging | 6 | IMG-001: zoom, invert. Run one AI read live. Accept one finding, reject one. Compare P-010 before/after. |
| 5 | Plans | 1 | P-001 plan by phase, estimates. |
| 6 | Claims | 3 | CL-001: draft packet, accept it. |
| 7 | Messages | 2 | Draft a post-op note. Peek at the Halloween corner. |
| 8 | Wrap-up | 1 | Overall questions below. |
|   | **total** | **20** | Grading sheet: during Imaging or after the call. |

## 3. Questions per screen (4 each)

Ask the same four on every screen. The owner writes short answers.

1. Real office? Does it look and work like a real office tool?
2. Missing or wrong? What would you need that is not here?
3. Wording? Any words a dentist or patient would not use?
4. Safety? Could anything here mislead, harm, or leak patient data?

| screen | Q1 | Q2 | Q3 | Q4 |
|---|---|---|---|---|
| About | | | | |
| Today | | | | |
| Patients + chart | | | | |
| Imaging | | | | |
| Plans | | | | |
| Claims | | | | |
| Messages | | | | |

Wrap-up: Would you use any part of this? Which part first?

## 4. Grading sheet: 10 images

Your own read is the reference. No expert labels are needed.

Grade each finding: **A** agree, **P** partly, **D** disagree. Add **M** (missed something) per image, with a few words. Then rate usefulness **1-5** (1 = no use, 5 = would use).

AI findings come from `dental-crew/reports/batch/`. Confidence is in brackets. A finding with no tooth is "general".

**1. `test-data/xray/panoramic/commons_basic_panoramic_radiograph.jpg`** (panoramic, IMG-001)
- 18 third molar high, crown tilted [medium] __
- 28 third molar high, crown tilted [medium] __
- 48 tilted mesially against 47, partly impacted look [medium] __
- 38 tilted mesially against 37, partly impacted look [medium] __
- general: full adult set, no large restorations or PA lesions [low] __
- general: small metal-dense object at lower midline, maybe bite block [low] __
- general: even bone height, no generalized loss [low] __
- Missed: ____ Usefulness 1-5: __

**2. `test-data/xray/panoramic/age_9_5.jpg`** (panoramic, 400 px, IMG-002)
- mixed dentition, many permanent crowns unerupted [low] __
- 16 first molars erupted or erupting [low] __
- no second or third molar seen; stage about 8-10 years [low] __
- too small to judge caries, restorations, bone [low] __
- Missed: ____ Usefulness 1-5: __

**3. `test-data/xray/panoramic/age_18_1.jpg`** (panoramic, 400 px, IMG-006)
- full permanent set incl. second molars [low] __
- third molar crowns formed, roots partial; stage 16-19 years [low] __
- too small to judge caries, restorations, bone [low] __
- Missed: ____ Usefulness 1-5: __

**4. `test-data/xray/periapical/denpar_test_1000.jpg`** (periapical, IMG-010)
- upper centrals, bone near the necks, no clear loss [low] __
- cingulum or palatal pit shape, maybe normal [low] __
- round dark spot above, probably incisive canal [low] __
- tooth at left edge cut off [low] __
- Missed: ____ Usefulness 1-5: __

**5. `test-data/xray/periapical/denpar_test_1007.jpg`** (periapical, IMG-007)
- marked bone loss between upper anteriors, half the root or more [medium] __
- dark gap between central roots, wide space or bone loss [medium] __
- tilted or overlapped tooth at left edge, filling-like areas [low] __
- small calculus-like spots on right, near a tooth neck [low] __
- Missed: ____ Usefulness 1-5: __

**6. `test-data/xray/periapical/denpar_test_1027.jpg`** (periapical, IMG-008)
- root canal filling, lower molar, two roots [high] __
- dark area at the apex of that molar, maybe PA lesion [low] __
- large filling on right lower molar crown [high] __
- lower bone between middle teeth, possible vertical defect [medium] __
- filling-like material in the middle tooth crown [medium] __
- Missed: ____ Usefulness 1-5: __

**7. `test-data/xray/periapical/commons_xray_dental_calculus.jpg`** (periapical, IMG-014)
- long metal band over crowns: splint, bridge or joined crowns [medium] __
- wedge-shaped bone loss next to several teeth [medium] __
- spur-like deposits at necks, maybe calculus [low] __
- bone below the crown necks on most teeth [medium] __
- Missed: ____ Usefulness 1-5: __

**8. `test-data/photo/commons_gingivitis_before.jpg`** (photo, IMG-012)
- red, puffy gum margin on anteriors [high] __
- plaque or calculus line on lower anteriors [high] __
- yellow-grey deposit at margin of one upper central [medium] __
- mild anterior crowding [medium] __
- Missed: ____ Usefulness 1-5: __

**9. `test-data/photo/commons_gingivitis_after.jpg`** (photo, IMG-013)
- pale pink, tight margin, no clear plaque line [medium] __
- slight redness may remain at upper margin [low] __
- lower crowding, small diastema between upper centrals [medium] __
- Missed: ____ Usefulness 1-5: __

**10. `test-data/photo/commons_intraoral_mesiodens.jpg`** (photo, 600 px, IMG-003)
- small cone-shaped extra tooth between upper centrals [low] __
- upper anteriors crowded or rotated [low] __
- gum pink, no clear redness at this size [low] __
- Missed: ____ Usefulness 1-5: __

All 10 have stored AI reads. A read you want redone: run it live in the tour.

## 5. How feedback comes back

- Best: the owner fills this sheet during the call.
- Or: the dentist prints `review-kit.html`, fills it, and sends a photo or scan.
- The sheet holds grades and short notes only. It holds no patient data.

## 6. Where to find a reviewer

- The owner's own dentist, after a routine visit.
- A dental school: ask a faculty member or senior student.
- A dentist friend or family member.

## For the checker

- Images (10; 3 panoramic, 4 periapical, 3 photo):
  `test-data/xray/panoramic/commons_basic_panoramic_radiograph.jpg`, `test-data/xray/panoramic/age_9_5.jpg`, `test-data/xray/panoramic/age_18_1.jpg`, `test-data/xray/periapical/denpar_test_1000.jpg`, `test-data/xray/periapical/denpar_test_1007.jpg`, `test-data/xray/periapical/denpar_test_1027.jpg`, `test-data/xray/periapical/commons_xray_dental_calculus.jpg`, `test-data/photo/commons_gingivitis_before.jpg`, `test-data/photo/commons_gingivitis_after.jpg`, `test-data/photo/commons_intraoral_mesiodens.jpg` (paths in `manifest.json` drop the `test-data/` prefix).
- Minutes: About 2, Today 2, Patients + chart 3, Imaging 6, Plans 1, Claims 3, Messages 2, Wrap-up 1. Total 20.
- Questions: 4 per screen, 7 screens (28), plus 1 wrap-up question.
- Grade scale: per finding A agree / P partly / D disagree; per image M missed something; usefulness 1-5 per image.
- Feedback route: owner fills the sheet live, or dentist returns the printed sheet. No patient data.
- Demo line (FACT-LABEL.md): "Demo only. Not FDA-cleared. Not for clinical decisions."
- Not-FDA-cleared line (FACT-LABEL.md): "It is not FDA-cleared. No one has asked the FDA to clear it."
- Synthetic line (UI-V2-SPEC.md §7 banner): "SYNTHETIC DEMO — made-up patients, public test images"
