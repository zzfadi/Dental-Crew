Data v2: 131 images, 14 synthetic files

- Branch `data-v2` (worktree `/tmp/dental-data-v2`, from main 6040972). Data commit `01454a7`. This file is committed on top of it. Not merged, not pushed.
- Bytes added: about 15.7 MB (sum of changed files). `git diff --stat main...data-v2` at 01454a7: `191 files changed, 3969 insertions(+)` (binary files show no line counts).

## Counts (new entries only; the old 27 stay)

| kind | count | source |
|---|---|---|
| panoramic X-ray | 51 | Zenodo 16745408 (13), DENTEX val 7812323 (30), Commons (8) |
| periapical X-ray | 22 | DenPAR 16645076 |
| Intraoral X-ray (view not given) | 26 | Zenodo 4907880 |
| bitewing X-ray | 0 | none found under CC0/CC-BY |
| intraoral photo | 32 | Zenodo 4907880 (224x224, teeth only) |
| annotation JSON | 44 | DenPAR (2 per periapical) |
| synthetic note | 5 | made here |
| synthetic result | 9 | made here |

| license (images) | count |
|---|---|
| CC-BY-4.0 | 125 |
| CC0-1.0 | 3 |
| CC-BY-2.0 | 2 |
| CC-BY-3.0 | 1 |

## Checks (before commit)

```
cd /tmp/pre-6040972/dental-crew && PYTHONDONTWRITEBYTECODE=1 /Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/bin/python3.12 -c "from backend.core import check_root; r,e=check_root('/tmp/dental-data-v2/test-data'); print('check_root OK', r, len(e), 'entries')"
check_root OK /private/tmp/dental-data-v2/test-data 216 entries
```

```
cd /tmp/dental-data-v2/test-data && python3 -c "import json,os; m=json.load(open('manifest.json')); miss=[e['path'] for e in m if not os.path.isfile(e['path'])]; print('paths exist:', len(m)-len(miss),'/',len(m),'missing:',miss)"
paths exist: 216 / 216 missing: []
```

Metadata scan of all 131 new images (JPEG segment walk: no APP1-APP15 or COM, APP0 is JFIF only; no Exif, XMP, ICC_PROFILE, tEXt/iTXt/zTXt/eXIf bytes): `checked 131 images, problems 0`. All are JPEG; no PNG or DICOM added. Largest file 423 KB; all long sides <= 2048 px.

## Privacy

Every candidate was viewed on contact sheets. Dropped: 7 high-res age panoramics (a patient name and date burned into the pixels), 1 DENTEX image (scan artifact), 1 Commons panoramic (small burned-in text). Kept burned-in text is device or side only ("R", "L", "VistaPano", "CS 8200 3D", "XIOS 1.2"). Photos show teeth and gums only, no lips-to-eyes or faces. The old 4 age_* files got the same coloured-overlay pixel check: none found.

## Images with expert labels

| paths | label type |
|---|---|
| `xray/periapical/denpar_test_*.jpg` (22 new + 4 old) | expert bone-level lines, tooth boxes, CEJ and apex keypoints (JSON in `denpar_annotations/`) |
| `xray/panoramic/age_*.jpg` (13 new) | chronological age from source filename (not pathology) |

## Source boxes (who drew them unknown)

| paths | label type |
|---|---|
| `xray/intraoral/caries_xray_*.jpg` (26), shown as "Intraoral X-ray (view not given)" | Source boxes (who drew them unknown), Pascal VOC cavity and tooth boxes, copied into `labels` as px coords |
| `photo/caries_photo_*.jpg` (32) | Source boxes (who drew them unknown), copied into `labels` |

Zenodo 4907880 has no description, so where the images came from and who drew the boxes are unknown. These boxes are not expert labels and not ground truth. They stay out of the dentist kit and out of any accuracy count (review r5 #2, #13).

DENTEX validation images have no labels in that zip. Commons labels are captions, not expert labels. The caries set does not say who drew the boxes.

## Linked only (nothing copied)

Commons CC BY-SA files (share-alike) and "Public domain" tags (not CC0); Commons CC BY 2.5 es (ported); Zenodo 15487430 (1.4 GB) and 13772918 (918 MB), too big; DENTEX labeled training data (10.9 GB); Tufts Dental Database (custom terms, request form); Kaggle (login). Mendeley and Figshare were not checked. Details and links: `MANIFEST.md`, section "Linked only in v2".

## Synthetic files

`note/synthetic_medical_history_002|004|005.md`, `note/synthetic_medication_list_003.md`, `note/synthetic_soap_note_006.md`, `result/synthetic_hba1c_002.json`, `result/synthetic_inr_003|008.json`, `result/synthetic_cbc_007.json`, `result/synthetic_biopsy_009|010.md`, `result/synthetic_perio_chart_002.json`, `result/synthetic_caries_risk_005|011.json`. First line of each says SYNTHETIC. Made-up names marked (SYNTHETIC), IDs SYN-01xx, ages only, no DOB, MRN, SSN, CDT or billing codes.

## Old 27 entries unchanged

```
git show main:test-data/manifest.json | python3 -c "import json,sys; o=json.load(sys.stdin); n=json.load(open('/tmp/dental-data-v2/test-data/manifest.json')); print('old 27 entries identical and first:', n[:27]==o)"
old 27 entries identical and first: True
git diff --name-status main...data-v2 | grep -v '^A'
M	test-data/MANIFEST.md
M	test-data/manifest.json
```

No old data file is modified, moved or deleted. MANIFEST.md only gained a "Data v2 additions" section with per-file rows and a credit table.

Large v1 files (review r5 #5): `photo/commons_gingivitis.jpg` and `photo/commons_gingivitis_after.jpg` are over 1.5 MB. They are dentist-kit images and are left as they are.

Synthetic files now name practice patients (review r5 #7, d-wire): 002 and 006 = P-006 Gus Gumline, 003 = P-012 Wanda Warfarin-Wells (new patient), 004 = P-011 Cora Calculus, 005 = P-002 Pip Pumpkinseed, 007 and 008 = P-008 Bram Bitewing, 009 = P-010 Felix Flossworth, 010 = P-009 Luna Lingual, 011 = P-004 Theo Tartar. Each manifest label ends `patient: P-0xx`.

Credits in the app UI: added in d-wire (under each viewer image and About -> Credits). Not checked: who drew the caries-set boxes.
