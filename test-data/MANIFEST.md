# Dental test data manifest

Machine-readable twin: `manifest.json` (same entries). Only CC0 or CC-BY items were copied. All real files are public and de-identified at source. Photos had EXIF/XMP/comments stripped (APP1-15 and COM JPEG segments). All JPEGs were scanned (round-1 review) and contain no metadata segments (APP1/APP2/APP13/COM). Not checked: text burned into pixels, PNG/TIFF. In `manifest.json`, `license` is an SPDX id and `author` holds the credit; in the table below the license column shows `license, author`. Paths are relative to `test-data/`.

## Files

| path | type | source | license | real/synthetic | labels |
|---|---|---|---|---|---|
| `xray/panoramic/age_9_5.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 9 y (inferred from filename prefix in source zip); low-res 400px |
| `xray/panoramic/age_12_1.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 12 y (inferred from filename prefix in source zip); low-res 400px |
| `xray/panoramic/age_15_1.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 15 y (inferred from filename prefix in source zip); low-res 400px |
| `xray/panoramic/age_18_1.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 18 y (inferred from filename prefix in source zip); low-res 400px |
| `xray/panoramic/commons_basic_panoramic_radiograph.jpg` | xray | https://commons.wikimedia.org/wiki/File:Basic_panoramic_radiograph.jpg | CC-BY-3.0, Coronation Dental Specialty Group | real | none (normal adult panoramic, 2843x1384) |
| `xray/periapical/commons_xray_dental_calculus.jpg` | xray | https://commons.wikimedia.org/wiki/File:X-ray_of_dental_calculus.jpg | CC0-1.0, Jmarchn | real | none (caption: dental calculus) |
| `xray/periapical/commons_periapical_hyperdense_lesions_1.jpg` | xray | https://commons.wikimedia.org/wiki/File:Periapical_radiopaque-hyperdense_jaw_lesions_1.jpg | CC-BY-4.0, Silva B.S.F. 2017 | real | none (caption: periapical radiopaque-hyperdense jaw lesion) |
| `xray/periapical/denpar_test_1000.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1000_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1000_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1000_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_1007.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1007_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1007_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1007_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_1027.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1027_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1027_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1027_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_1036.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1036_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1036_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1036_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `photo/commons_gingivitis.jpg` | photo | https://commons.wikimedia.org/wiki/File:Gingivitis.jpg | CC0-1.0 | real | gingivitis (by caption); EXIF stripped |
| `photo/commons_gingivitis_before.jpg` | photo | https://commons.wikimedia.org/wiki/File:Gingivitis-before.JPG | CC0-1.0 | real | gingivitis, before treatment (by caption); EXIF stripped |
| `photo/commons_gingivitis_after.jpg` | photo | https://commons.wikimedia.org/wiki/File:Gingivitis-after.JPG | CC0-1.0 | real | gingivitis, after treatment (by caption); EXIF stripped |
| `photo/commons_intraoral_mesiodens.jpg` | photo | https://commons.wikimedia.org/wiki/File:Intraoral-photograph-showing-conical-mesiodens.jpg | CC-BY-4.0, Singh, Sharma, Sharma | real | conical mesiodens (by caption); EXIF stripped |
| `result/synthetic_perio_chart_001.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | self-contained values; sites >=5mm = 6, BOP 33.3% |
| `result/synthetic_lab_panel_001.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | HbA1c flagged H |
| `note/synthetic_soap_note_001.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | dx: deep caries tooth 36, reversible pulpitis |
| `note/synthetic_treatment_plan_001.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | 4 chart rows (FDI) |

Attribution (CC-BY):
- Rasnayaka, Sumudu; Bandara, Dhanushka Leuke; Jayasundara, Amali; Jayasinghe, Ruwan; Wimalasiri, Chathura; Rathnayake, Piumal; Wijerathne, Shamod; Ragel, Roshan; Thambawita, Vajira; Nawinne, Isuru. "DenPAR: Annotated Intra-Oral Periapical Radiographs Dataset". Zenodo, 2024. https://zenodo.org/records/16645076 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
- saher, duaa; Saadoon, Bashar. "Panoramic Dental X-rays for Age Estimation". Zenodo, 2025. https://zenodo.org/records/16745408 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
- Coronation Dental Specialty Group. "Basic panoramic radiograph", [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Basic_panoramic_radiograph.jpg). CC BY 3.0 https://creativecommons.org/licenses/by/3.0/
- Silva B.S.F. 2017. "Periapical radiopaque-hyperdense jaw lesions 1", [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Periapical_radiopaque-hyperdense_jaw_lesions_1.jpg). CC BY 4.0 https://creativecommons.org/licenses/by/4.0/
- Singh, Sharma, Sharma. "Intraoral photograph showing conical mesiodens", [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Intraoral-photograph-showing-conical-mesiodens.jpg). CC BY 4.0 https://creativecommons.org/licenses/by/4.0/

Changes: subset only; photos metadata-stripped.

Verified pixel sizes: age_* 400x187 (low res); commons_basic_panoramic 2843x1384; periapical commons 1463x980 and 1500x1803; denpar 749x1167, 885x1167, 1171x886 x2; photos 4000x3000, 4608x2016, 4608x1800, 600x322.

## Test practice and fixtures (`practice/`, type `fixture`)

The app ships empty (0.4). Everything below is for tests, the UI harness and the owner's debug action "Load test practice"; it is listed in `manifest.json` with type `fixture`.

| path | what |
|---|---|
| `practice/practice.json` | the fake practice: 12 patients, charts, visits, plans, claims, messages, Halloween list, image pairs (all SYNTHETIC) |
| `practice/batch/` | saved AI reads (AnalysisResult) linked as image results; `SUMMARY.md` is the batch run summary |
| `practice/claims/`, `practice/halloween/` | a claim packet sample and 3 Halloween sample cards (md + svg) |
| `practice/mock-images/` | 480 px copies of test images for the UI mock (harness build only) |
| `practice/fixtures/` | smoke-test image (CC-BY-3.0, see `ATTRIBUTION.md`) and its result |
| `practice/tests/` | backend test fixtures: frozen 0.2.0 image records, a copy of the 16 runs of a 0.3.4 install |

## Not downloaded / Linked, not copied

| item | link | why |
|---|---|---|
| Commons CC BY-SA files (e.g. "Orthopantomogram of moderate crowding", "Abscessed tooth periapical radiograph", "Dental Caries Cavity 1/2", "Gummy Smile Woman") | https://commons.wikimedia.org/wiki/Category:Dental_radiographs | BY-SA is not CC0/CC-BY per plan rule 2 |
| DENTEX 2023 (panoramic, caries/lesion boxes) | https://zenodo.org/records/7812323 | CC-BY-4.0, but 11 GB; only a few files wanted, no cheap subset path found. Candidate to add later |
| STS-Tooth | https://zenodo.org/records/10597292 | CC-BY-4.0, 32 GB, too big |
| Zenodo Dental Caries Dataset | https://zenodo.org/records/4907880 | CC-BY-4.0, 106 MB single zip, no label format checked; not needed for the size goal |
| Zenodo "Dataset of dental radiographs for periapical lesions" | https://zenodo.org/records/13772918 | CC-BY-4.0, 918 MB zip |
| Zenodo 15487430 panoramic condition detection | https://zenodo.org/records/15487430 | CC-BY-4.0, 1.4 GB |
| BoneLoss-PAN769 | https://zenodo.org/records/21939261 | restricted access (needs request) |
| Tufts Dental Database | https://tdd.ece.tufts.edu/ | not retrieved; terms not verified as CC0/CC-BY, site may need a form. Not checked in detail |
| Kaggle/Mendeley/Figshare/PhysioNet dental sets | n/a | Kaggle needs login; the others were not searched in the time. Not checked |
| Real dental lab results / clinical notes | n/a | No open de-identified set found. Synthetic samples written instead |

## Synthetic data

`result/*` and `note/*` are SYNTHETIC, invented here, marked inside each file. No real person. Formats: FDI tooth numbers, 6-site perio probing, LOINC-coded lab rows, SOAP note, chart/treatment-plan table.

## Open Dental notes

- Source: https://github.com/OpenDental/opendental (GPL-2.0, per GitHub license metadata). Not copied here: GPL fails the CC0/CC-BY rule.
- Open Dental stores data in MySQL/MariaDB. Core tables from memory (not verified here): `patient`, `procedurelog` (tooth number, surface, status), `toothinitial` (chart state), `perioexam`/`periomeasure` (probing depths), `appointment`, `commlog` and `procnote` (free-text notes), `document` (image files).
- It ships a demo/sample database with fake patients (documented on opendental.com). I did not download it and did not verify its contents or license. Use it, if wanted, as a local format reference, not as redistributed test data.
- Tooth numbering: US 1-32 by default, FDI optional. Our synthetic files use FDI.
- The synthetic note/chart/perio files above mirror those table shapes (tooth, surface, procedure, status; per-site probing depth; note text).

## Data v2 additions (branch data-v2)

All v2 images were viewed by eye on contact sheets. Dropped: 7 high-res panoramics from Zenodo 16745408 (patient name and date burned into the pixels), 1 DENTEX image (scan artifact), 1 Commons panoramic (small burned-in text). Every v2 image was decoded, copied to a fresh image (no EXIF, XMP, ICC, comments or PNG text chunks) and re-encoded as JPEG quality 88; images over 2048 px were resized. No DICOM. DenPAR annotation JSON files are copied unchanged (keys: Image_id, bboxes, CEJ_Points, Apex_Points, Bone_Lines).


### v2 files

| path | type | source | license | real/synthetic | labels |
|---|---|---|---|---|---|
| `xray/panoramic/age_9_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 9 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_10_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 10 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_11_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 11 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_12_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 12 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_13_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 13 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_14_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 14 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_15_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 15 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_16_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 16 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_17_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 17 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_19_2.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 19 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_13_18.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 13 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_10_0.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 10 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/age_18_22.jpg` | xray | https://zenodo.org/records/16745408 | CC-BY-4.0 | real | chronological age 18 y (inferred from filename prefix in source zip); view: panoramic |
| `xray/panoramic/dentex_val_0.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_0; no labels in this zip |
| `xray/panoramic/dentex_val_1.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_1; no labels in this zip |
| `xray/panoramic/dentex_val_10.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_10; no labels in this zip |
| `xray/panoramic/dentex_val_11.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_11; no labels in this zip |
| `xray/panoramic/dentex_val_12.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_12; no labels in this zip |
| `xray/panoramic/dentex_val_13.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_13; no labels in this zip |
| `xray/panoramic/dentex_val_14.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_14; no labels in this zip |
| `xray/panoramic/dentex_val_15.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_15; no labels in this zip |
| `xray/panoramic/dentex_val_16.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_16; no labels in this zip |
| `xray/panoramic/dentex_val_17.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_17; no labels in this zip |
| `xray/panoramic/dentex_val_18.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_18; no labels in this zip |
| `xray/panoramic/dentex_val_19.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_19; no labels in this zip |
| `xray/panoramic/dentex_val_2.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_2; no labels in this zip |
| `xray/panoramic/dentex_val_20.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_20; no labels in this zip |
| `xray/panoramic/dentex_val_21.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_21; no labels in this zip |
| `xray/panoramic/dentex_val_22.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_22; no labels in this zip |
| `xray/panoramic/dentex_val_23.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_23; no labels in this zip |
| `xray/panoramic/dentex_val_24.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_24; no labels in this zip |
| `xray/panoramic/dentex_val_25.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_25; no labels in this zip |
| `xray/panoramic/dentex_val_26.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_26; no labels in this zip |
| `xray/panoramic/dentex_val_27.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_27; no labels in this zip |
| `xray/panoramic/dentex_val_28.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_28; no labels in this zip |
| `xray/panoramic/dentex_val_29.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_29; no labels in this zip |
| `xray/panoramic/dentex_val_30.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_30; no labels in this zip |
| `xray/panoramic/dentex_val_31.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_31; no labels in this zip |
| `xray/panoramic/dentex_val_32.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_32; no labels in this zip |
| `xray/panoramic/dentex_val_33.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_33; no labels in this zip |
| `xray/panoramic/dentex_val_34.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_34; no labels in this zip |
| `xray/panoramic/dentex_val_35.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_35; no labels in this zip |
| `xray/panoramic/dentex_val_36.jpg` | xray | https://zenodo.org/records/7812323 | CC-BY-4.0 | real | view: panoramic (adult); DENTEX 2023 validation image val_36; no labels in this zip |
| `xray/periapical/denpar_annotations/denpar_test_301_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_301_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_301.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_301_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1242_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1242_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_1242.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1242_*.json |
| `xray/periapical/denpar_annotations/denpar_test_458_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_458_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_458.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_458_*.json |
| `xray/periapical/denpar_annotations/denpar_test_851_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_851_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_851.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_851_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1079_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1079_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_1079.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1079_*.json |
| `xray/periapical/denpar_annotations/denpar_test_109_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_109_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_109.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_109_*.json |
| `xray/periapical/denpar_annotations/denpar_test_641_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_641_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_641.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_641_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1140_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1140_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_1140.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1140_*.json |
| `xray/periapical/denpar_annotations/denpar_test_394_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_394_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_394.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_394_*.json |
| `xray/periapical/denpar_annotations/denpar_test_716_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_716_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_716.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_716_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1082_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1082_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_1082.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1082_*.json |
| `xray/periapical/denpar_annotations/denpar_test_583_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_583_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_583.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_583_*.json |
| `xray/periapical/denpar_annotations/denpar_test_152_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_152_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_152.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_152_*.json |
| `xray/periapical/denpar_annotations/denpar_test_107_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_107_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_107.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_107_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1121_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1121_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_1121.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1121_*.json |
| `xray/periapical/denpar_annotations/denpar_test_5_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_5_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_5.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_5_*.json |
| `xray/periapical/denpar_annotations/denpar_test_474_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_474_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_474.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_474_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1088_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1088_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_1088.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1088_*.json |
| `xray/periapical/denpar_annotations/denpar_test_178_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_178_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_178.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_178_*.json |
| `xray/periapical/denpar_annotations/denpar_test_1137_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_1137_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_1137.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_1137_*.json |
| `xray/periapical/denpar_annotations/denpar_test_666_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_666_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_666.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_666_*.json |
| `xray/periapical/denpar_annotations/denpar_test_483_bone_level.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: Bone_Lines polylines (pixel xy) |
| `xray/periapical/denpar_annotations/denpar_test_483_keypoints.json` | annotation | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | ground truth: tooth bboxes, CEJ points, apex points |
| `xray/periapical/denpar_test_483.jpg` | xray | https://zenodo.org/records/16645076 | CC-BY-4.0 | real | view: periapical; expert alveolar bone-level lines, per-tooth bboxes, CEJ/apex keypoints in denpar_annotations/denpar_test_483_*.json |
| `xray/intraoral/caries_xray_133.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_927.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_652.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_199.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_301.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_718.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_715.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_669.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_136.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_663.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_672.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (693,147,738,233); 0 tooth box(es) |
| `xray/intraoral/caries_xray_479.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_123.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_299.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_120.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (234,55,343,190); 0 tooth box(es) |
| `xray/intraoral/caries_xray_643.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (269,86,362,236); 0 tooth box(es) |
| `xray/intraoral/caries_xray_957.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_209.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_369.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_502.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (279,225,375,330); 0 tooth box(es) |
| `xray/intraoral/caries_xray_220.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (132,14,219,52); 0 tooth box(es) |
| `xray/intraoral/caries_xray_626.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_193.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (344,102,446,209); 0 tooth box(es) |
| `xray/intraoral/caries_xray_657.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (351,83,425,152); 0 tooth box(es) |
| `xray/intraoral/caries_xray_388.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `xray/intraoral/caries_xray_646.jpg` | xray | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | view: Intraoral X-ray (view not given); Source boxes (who drew them unknown), Pascal VOC: 0 cavity box(es) xmin,ymin,xmax,ymax px: none; 1 tooth box(es) |
| `photo/caries_photo_9.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 9 cavity box(es) xmin,ymin,xmax,ymax px: (34,147,58,163) (23,123,33,137) (68,125,82,140) (77,135,96,159) (98,124,116,142) (119,154,135,170) (144,131,153,144) (112,73,118,83) (14,134,24,144); 10 tooth box(es) |
| `photo/caries_photo_30.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (72,113,84,143) (118,122,127,147) (170,69,177,79) (103,71,114,92); 10 tooth box(es) |
| `photo/caries_photo_21.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (100,78,112,102) (166,80,177,98) (190,142,206,164) (184,116,189,131); 10 tooth box(es) |
| `photo/caries_photo_77.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (122,120,135,142) (97,157,128,174) (160,119,171,146) (108,60,121,82); 0 tooth box(es) |
| `photo/caries_photo_76.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 5 cavity box(es) xmin,ymin,xmax,ymax px: (80,113,94,145) (120,113,129,135) (39,123,53,145) (164,113,173,139) (156,50,173,77); 0 tooth box(es) |
| `photo/caries_photo_83.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (71,135,82,156); 0 tooth box(es) |
| `photo/caries_photo_31.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 7 cavity box(es) xmin,ymin,xmax,ymax px: (1,71,11,98) (42,122,51,144) (82,122,92,139) (122,113,131,135) (166,113,172,138) (159,61,169,79) (94,69,106,97); 10 tooth box(es) |
| `photo/caries_photo_52.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 3 cavity box(es) xmin,ymin,xmax,ymax px: (167,78,177,98) (117,133,124,156) (73,131,86,152); 0 tooth box(es) |
| `photo/caries_photo_20.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (48,64,55,90) (37,116,41,135) (76,119,83,138) (112,114,119,141) (147,121,152,141) (184,128,194,148); 10 tooth box(es) |
| `photo/caries_photo_73.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (119,118,130,148); 0 tooth box(es) |
| `photo/caries_photo_17.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (109,62,116,71) (168,71,176,89) (22,122,33,137) (32,147,52,164) (69,121,99,157) (112,149,133,171); 10 tooth box(es) |
| `photo/caries_photo_75.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (115,122,131,145) (101,69,113,90) (168,67,182,82) (72,117,83,133); 0 tooth box(es) |
| `photo/caries_photo_16.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 5 cavity box(es) xmin,ymin,xmax,ymax px: (34,125,44,138) (78,123,84,141) (105,124,112,141) (145,131,155,143) (185,133,195,148); 10 tooth box(es) |
| `photo/caries_photo_33.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (173,131,187,149) (130,128,140,143) (84,134,98,145) (39,135,50,144); 9 tooth box(es) |
| `photo/caries_photo_67.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 2 cavity box(es) xmin,ymin,xmax,ymax px: (84,117,93,144) (69,40,96,53); 0 tooth box(es) |
| `photo/caries_photo_71.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 5 cavity box(es) xmin,ymin,xmax,ymax px: (63,128,74,146) (101,122,110,141) (102,75,114,100) (170,72,179,93) (120,55,162,73); 0 tooth box(es) |
| `photo/caries_photo_59.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 8 cavity box(es) xmin,ymin,xmax,ymax px: (42,70,60,106) (54,121,62,155) (125,71,150,84) (80,135,94,162) (191,71,207,88) (120,142,130,167) (152,143,160,166) (188,144,196,168); 0 tooth box(es) |
| `photo/caries_photo_46.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (108,83,117,106) (127,57,160,76) (171,79,184,100) (61,120,75,138); 0 tooth box(es) |
| `photo/caries_photo_63.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 1 cavity box(es) xmin,ymin,xmax,ymax px: (51,124,67,147); 0 tooth box(es) |
| `photo/caries_photo_62.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (14,124,33,143) (31,138,52,164) (63,118,104,155) (111,147,132,172) (107,60,118,82) (46,62,56,82); 0 tooth box(es) |
| `photo/caries_photo_51.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 3 cavity box(es) xmin,ymin,xmax,ymax px: (127,129,138,154) (161,72,171,89) (169,137,177,160); 0 tooth box(es) |
| `photo/caries_photo_44.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (43,51,51,74) (105,61,111,89) (165,55,173,66) (46,111,51,135) (83,111,92,134) (118,121,128,142); 9 tooth box(es) |
| `photo/caries_photo_38.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (30,132,43,155) (71,133,83,156) (107,130,117,157) (181,147,193,166); 10 tooth box(es) |
| `photo/caries_photo_90.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 3 cavity box(es) xmin,ymin,xmax,ymax px: (93,127,103,143) (129,127,143,147) (165,136,176,158); 0 tooth box(es) |
| `photo/caries_photo_7.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (72,126,85,148) (116,129,128,157) (167,78,178,97) (105,79,113,101) (162,125,168,148) (46,67,58,85); 10 tooth box(es) |
| `photo/caries_photo_19.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (38,60,46,89) (56,124,65,147) (136,120,142,148) (95,128,102,142); 10 tooth box(es) |
| `photo/caries_photo_42.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 4 cavity box(es) xmin,ymin,xmax,ymax px: (75,128,87,148) (105,88,112,103) (117,130,127,147) (162,133,170,151); 10 tooth box(es) |
| `photo/caries_photo_27.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 6 cavity box(es) xmin,ymin,xmax,ymax px: (47,79,56,95) (110,87,119,107) (49,122,56,140) (84,124,93,148) (123,130,130,156) (164,131,172,152); 9 tooth box(es) |
| `photo/caries_photo_4.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 7 cavity box(es) xmin,ymin,xmax,ymax px: (44,69,53,95) (108,78,117,96) (171,71,183,94) (78,126,84,149) (40,133,47,150) (114,136,122,155) (191,145,201,157); 10 tooth box(es) |
| `photo/caries_photo_68.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 7 cavity box(es) xmin,ymin,xmax,ymax px: (14,131,25,151) (42,130,59,157) (76,131,97,158) (122,127,139,151) (157,125,173,149) (106,83,118,105) (35,84,54,107); 0 tooth box(es) |
| `photo/caries_photo_60.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 11 cavity box(es) xmin,ymin,xmax,ymax px: (27,139,61,176) (61,126,78,157) (79,164,113,195) (101,128,119,157) (119,163,147,185) (144,132,154,158) (24,20,107,45) (7,177,63,213) (171,185,198,205) (118,203,160,219) (127,17,177,32); 0 tooth box(es) |
| `photo/caries_photo_29.jpg` | photo | https://zenodo.org/records/4907880 | CC-BY-4.0 | real | intraoral frontal photo, teeth only, 224x224; Source boxes (who drew them unknown), Pascal VOC: 8 cavity box(es) xmin,ymin,xmax,ymax px: (32,126,43,145) (70,132,80,147) (179,137,185,152) (108,127,118,152) (144,135,153,157) (6,153,18,168) (45,161,62,170) (87,163,104,171); 10 tooth box(es) |
| `xray/panoramic/commons_cleidocranial_dysplasia_teeth.jpg` | xray | https://commons.wikimedia.org/wiki/File:Cleidocranial_dysplasia_teeth.jpg | CC-BY-2.0 | real | view: panoramic; caption: Panoramic view of the jaws showing multiple unerupted supernumerary teeth mimicking premolar, missing gonial angles and underdeveloped maxillary sinuses. |
| `xray/panoramic/commons_dental_panorama_x_ray.jpg` | xray | https://commons.wikimedia.org/wiki/File:Dental_Panorama_X-ray.jpg | CC-BY-4.0 | real | view: panoramic; caption: Dental panoramic x-ray of an adult man (21 years of age). All four (4) third molars (also known as wisdom teeth) have been removed |
| `xray/panoramic/commons_idealpano.jpg` | xray | https://commons.wikimedia.org/wiki/File:Idealpano.png | CC0-1.0 | real | view: panoramic; caption: Panoramic x-ray of the full permanent dentition, in very good condition. 19-year-old European male. He wears orthodontic retainers. |
| `xray/panoramic/commons_opg_bild.jpg` | xray | https://commons.wikimedia.org/wiki/File:OPG-Bild.jpg | CC0-1.0 | real | view: panoramic; caption: OPG-Bild (Orthopantomogramm; siehe Orthopantomographie) |
| `xray/panoramic/commons_opg_2015_02_04.jpg` | xray | https://commons.wikimedia.org/wiki/File:Opg-2015-02-04.jpg | CC0-1.0 | real | view: panoramic; caption: An Orthopantomogram of an 24-year old patient. |
| `xray/panoramic/commons_panoramic_radiograph_depicting_transmigrant_maxill.jpg` | xray | https://commons.wikimedia.org/wiki/File:Panoramic-radiograph-depicting-transmigrant-maxillary-right-canine-case-20-with-overretained-deciduous-right-maxillary-c.jpg | CC-BY-4.0 | real | view: panoramic; caption: Panoramic radiograph depicting transmigrant maxillary right canine (case 20) with overretained deciduous right maxillary canine. |
| `xray/panoramic/commons_panoramicrxhoriz.jpg` | xray | https://commons.wikimedia.org/wiki/File:PanoramicRXhoriz.jpg | CC-BY-3.0 | real | view: panoramic; caption: Radiografía Panorámica, observe la pieza 48 (abajo la última de la izquierda) invertida retenida. Se realizó la cirugía y se extrajo exitosamente. |
| `xray/panoramic/commons_panorex_radiograph_from_a_patient_with_dentinogene.jpg` | xray | https://commons.wikimedia.org/wiki/File:Panorex_radiograph_from_a_patient_with_dentinogenesis_imperfecta.jpg | CC-BY-2.0 | real | view: panoramic; caption: Panorex radiograph from a patient with dentinogenesis imperfecta |
| `note/synthetic_medical_history_002.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | diabetes type 2, HbA1c 8.1, penicillin allergy; pairs with synthetic_perio_chart_002 and synthetic_hba1c_002 |
| `note/synthetic_medication_list_003.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | anticoagulated (warfarin), INR 2.6; pairs with synthetic_inr_003 |
| `note/synthetic_medical_history_004.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | oral bisphosphonate 6 y (MRONJ risk) |
| `note/synthetic_medical_history_005.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | child 9 y, mild asthma; mixed dentition age; pairs with synthetic_caries_risk_005 |
| `note/synthetic_soap_note_006.md` | note | none (generated in this folder) | CC0-1.0 | synthetic | perio re-eval: stage III grade B periodontitis, improving |
| `result/synthetic_hba1c_002.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | HbA1c 8.1 % flagged H, fasting glucose 162 H |
| `result/synthetic_inr_003.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | INR 2.6 on warfarin (in target range), PT 29.8 H |
| `result/synthetic_cbc_007.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | CBC all within range (pre-implant) |
| `result/synthetic_inr_008.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | INR 1.0 normal, not anticoagulated |
| `result/synthetic_biopsy_009.md` | result | none (generated in this folder) | CC0-1.0 | synthetic | biopsy: leukoplakia lateral tongue, mild epithelial dysplasia, no carcinoma |
| `result/synthetic_biopsy_010.md` | result | none (generated in this folder) | CC0-1.0 | synthetic | biopsy: irritation fibroma buccal mucosa, benign |
| `result/synthetic_perio_chart_002.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | periodontitis pattern; sites >=5mm = 67, BOP 47.6% |
| `result/synthetic_caries_risk_005.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | caries risk moderate (child 9 y) |
| `result/synthetic_caries_risk_011.json` | result | none (generated in this folder) | CC0-1.0 | synthetic | caries risk high (teen 16 y, braces) |

### v2 credits (CC-BY and CC0)

Changes for every image below: resized to at most 2048 px long side where larger, metadata removed, re-encoded as JPEG. Annotation JSON: unchanged copy.

| files | author / credit | license | changes |
|---|---|---|---|
| 13 files, e.g. `xray/panoramic/age_9_2.jpg` | saher, duaa; Saadoon, Bashar. "Panoramic Dental X-rays for Age Estimation". Zenodo, 2025. https://zenodo.org/records/16745408 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |
| 30 files, e.g. `xray/panoramic/dentex_val_0.jpg` | Er, Sezgin et al. "DENTEX CHALLENGE 2023". Zenodo, 2023. https://zenodo.org/records/7812323 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |
| 66 files, e.g. `xray/periapical/denpar_annotations/denpar_test_301_bone_level.json` | Rasnayaka, Sumudu; Bandara, Dhanushka Leuke; Jayasundara, Amali; Jayasinghe, Ruwan; Wimalasiri, Chathura; Rathnayake, Piumal; Wijerathne, Shamod; Ragel, Roshan; Thambawita, Vajira; Nawinne, Isuru. "DenPAR: Annotated Intra-Oral Periapical Radiographs Dataset". Zenodo, 2024. https://zenodo.org/records/16645076 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |
| 58 files, e.g. `xray/intraoral/caries_xray_133.jpg` | Rashid, Umer. "Dental Caries Dataset". Zenodo, 2021. https://zenodo.org/records/4907880 . License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |
| `xray/panoramic/commons_cleidocranial_dysplasia_teeth.jpg` | Garg RK, Agrawal P. Clinical spectrum of cleidocranial dysplasia: a case report. Cases Journal 2008;1:377. doi:10.1186/1757-1626-1-377. "Cleidocranial dysplasia teeth.jpg" (Wikimedia Commons). License: CC BY 2.0 https://creativecommons.org/licenses/by/2.0/ | CC-BY-2.0 | resized, metadata removed, re-encoded JPEG |
| `xray/panoramic/commons_dental_panorama_x_ray.jpg` | Farhang Amini. "Dental Panorama X-ray.jpg" (Wikimedia Commons). License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |
| `xray/panoramic/commons_idealpano.jpg` | Roquex. "Idealpano.png" (Wikimedia Commons). License: CC0 | CC0-1.0 | resized, metadata removed, re-encoded JPEG |
| `xray/panoramic/commons_opg_bild.jpg` | Vater von Benutzer:Sloyment. "OPG-Bild.jpg" (Wikimedia Commons). License: CC0 | CC0-1.0 | resized, metadata removed, re-encoded JPEG |
| `xray/panoramic/commons_opg_2015_02_04.jpg` | MartinThoma. "Opg-2015-02-04.jpg" (Wikimedia Commons). License: CC0 | CC0-1.0 | resized, metadata removed, re-encoded JPEG |
| `xray/panoramic/commons_panoramic_radiograph_depicting_transmigrant_maxill.jpg` | Gaurav Sharma, Archna Nagpal. "Panoramic-radiograph-depicting-transmigrant-maxillary-right-canine-case-20-with-overretained-deciduous-right-maxillary-c.jpg" (Wikimedia Commons). License: CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ | CC-BY-4.0 | resized, metadata removed, re-encoded JPEG |
| `xray/panoramic/commons_panoramicrxhoriz.jpg` | DrShay. "PanoramicRXhoriz.jpg" (Wikimedia Commons). License: CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ | CC-BY-3.0 | resized, metadata removed, re-encoded JPEG |
| `xray/panoramic/commons_panorex_radiograph_from_a_patient_with_dentinogene.jpg` | Zhang X, Chen L, Liu J, Zhao Z, Qu E, Wang X, Chang W, Xu C, Wang QK, Liu M. "A novel DSPP mutation is associated with type II dentinogenesis imperfecta in a Chinese family." BMC Medical Genetics 2007, 8:52 (https://doi.org/10.1186/1471-2350-8-52). "Panorex radiograph from a patient with dentinogenesis imperfecta.jpg" (Wikimedia Commons). License: CC BY 2.0 https://creativecommons.org/licenses/by/2.0/ | CC-BY-2.0 | resized, metadata removed, re-encoded JPEG |

### Linked only in v2 (nothing copied)

| set | link | why |
|---|---|---|
| Commons BY-SA dental files (67 found in search) | https://commons.wikimedia.org/wiki/Category:Dental_radiographs | CC BY-SA: share-alike, fails the CC0/CC-BY rule |
| Commons "Public domain" tagged dental files (127 found) | https://commons.wikimedia.org/wiki/Category:Dental_radiographs | PD tags are not CC0; rule allows only CC0 or CC-BY |
| Commons "Ortopantomografía.jpg" | https://commons.wikimedia.org/wiki/File:Ortopantomograf%C3%ADa.jpg | CC BY 2.5 es (ported licence), skipped for a clean SPDX id |
| Zenodo 15487430 panoramic YOLO set | https://zenodo.org/records/15487430 | CC-BY-4.0 but one 1.4 GB zip; not needed |
| Zenodo 13772918 periapical lesions | https://zenodo.org/records/13772918 | CC-BY-4.0 but one 918 MB zip; not needed |
| DENTEX training data (labeled) | https://zenodo.org/records/7812323 | CC-BY-4.0 but 10.9 GB; only the 150 MB unlabeled validation zip was used |
| Tufts Dental Database | https://tdd.ece.tufts.edu/ | custom use terms and a request form, not CC |
| Kaggle dental sets | https://www.kaggle.com/ | need a login |
| Mendeley / Figshare dental sets | n/a | not checked in the time box |

Bitewing: no CC0/CC-BY file that is clearly a bitewing was found. `xray/intraoral/caries_xray_*` are intraoral crops; the source does not say bitewing or periapical.

### v2 synthetic files

Each file's first line says SYNTHETIC. Names follow `practice/practice.json` (made-up, marked SYNTHETIC). IDs are SYN-01xx. No date of birth, MRN, SSN, CDT or billing codes. Values are in normal ranges except where the case needs them (HbA1c 8.1, INR 2.6 on warfarin, dysplasia biopsy, high caries risk).

