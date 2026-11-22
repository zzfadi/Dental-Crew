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
