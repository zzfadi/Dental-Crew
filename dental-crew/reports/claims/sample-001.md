# Claim packet sample 001 (SYNTHETIC)

> SYNTHETIC SAMPLE. Made by following `dental-crew/skills/claim-packet/SKILL.md` by hand. Not a real patient. Not a real claim.

## Inputs
- Result JSON: `dental-crew/reports/batch/commons_basic_panoramic_radiograph.json` (panoramic X-ray, image `test-data/xray/panoramic/commons_basic_panoramic_radiograph.jpg`)
- Plan: `test-data/note/synthetic_treatment_plan_001.md`
- Perio chart: none. `reports/batch/SUMMARY.md` pairs only the plan with this image. `test-data/result/synthetic_perio_chart_001.json` is a different made-up patient and is not used.
- Patient: Patient (synthetic). Patient match between image and plan is not proven (see Whole-packet checks).

Planned procedures in the plan: 36 MOD composite restoration, 18 surgical extraction (impacted). Rows for 11 and 24 are `Existing` and are not claimed.

---

## 1. Tooth 36, surface MOD: Composite restoration [plan, status Planned]

**Narrative draft**

The treatment plan lists a composite restoration on tooth 36, surfaces MOD, status planned [plan]. The panoramic image read has no finding for tooth 36 [X-ray result]. The image read flags, at low confidence, no obvious large restorations across the whole image [X-ray result, low confidence]. The reason for the restoration is not stated in the inputs and must come from the dentist's exam.

CDT code: from the office, not this tool.

**Attachment checklist**
- [ ] X-ray of 36: `test-data/xray/panoramic/commons_basic_panoramic_radiograph.jpg` (have, panoramic only). **X-rays go out unmarked.** Send the original film. No arrows, circles, text or AI overlays.
- [ ] Bitewing or periapical of 36 showing the area to be restored (need)
- [ ] Plan row for 36: `test-data/note/synthetic_treatment_plan_001.md` (have)
- [ ] Intraoral photo of 36 (need, if the office has one)
- [ ] Dentist's signed narrative with the reason for the restoration (need)

**Missing or conflicting**
- No image finding for tooth 36. Nothing in the inputs shows why 36 needs a restoration.
- No exam date or procedure date in the plan.
- The panoramic is 1 film for the whole mouth. A close film of 36 is not in the inputs.
- The "no obvious large restorations" read is low confidence. The dentist must read the film.

---

## 2. Tooth 18: Surgical extraction (impacted) [plan, status Planned]

**Narrative draft**

The treatment plan lists a surgical extraction of tooth 18, marked impacted, status planned [plan]. The panoramic image read notes, at medium confidence, that tooth 18 is a third molar high in position with the crown tilted, upper right posterior [X-ray result, medium confidence]. The image read lists a follow-up for the dentist to review third molar position and risk to second molars [X-ray result]. The image read does not use the word "impacted" for 18.

CDT code: from the office, not this tool.

**Attachment checklist**
- [ ] Panoramic X-ray: `test-data/xray/panoramic/commons_basic_panoramic_radiograph.jpg` (have). **X-rays go out unmarked.** Send the original film. No arrows, circles, text or AI overlays.
- [ ] Plan row for 18: `test-data/note/synthetic_treatment_plan_001.md` (have)
- [ ] Dentist's signed narrative on impaction type and reason for surgical removal (need)
- [ ] Any symptom or history notes for 18 (need, none in the inputs)

**Missing or conflicting**
- The plan says "impacted". The image read says "high in position, crown tilted" at medium confidence. It does not say impacted. The dentist must confirm the impaction on the film.
- No symptoms, history or exam date in the inputs.
- The image read also notes 28, 38 and 48 third molars [X-ray result, medium confidence]. The plan has no row for them. This tool does not suggest adding them.

---

## Whole-packet checks

- **Conflict: crown on 11.** The plan lists an existing crown on tooth 11 [plan]. The X-ray does not show it: the image read finds no obvious large restorations, at low confidence, and its follow-up says there is no clear crown on 11 [X-ray result].
- **Conflict: amalgam on 24.** The plan lists an existing occlusal amalgam on tooth 24 [plan]. The X-ray does not show it: the follow-up says there is no clear amalgam on 24 [X-ray result].
- Because of these two conflicts, the plan may belong to another patient or be out of date [X-ray result follow-up]. Confirm the plan and the film are the same patient before any claim goes out.
- The image read flags, at low confidence, a small metal-dense object near the lower incisors that may be a bite block or artifact [X-ray result, low confidence]. Not a claim item. Dentist to read.
- The AI result JSON is office work product. Do not attach it to the claim.

For dentist review only. Not a diagnosis. Not billing advice.
