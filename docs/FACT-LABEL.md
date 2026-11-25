# dental-crew fact label

Demo only. Not FDA-cleared. Not for clinical decisions.

## Intended use

- It gives findings for a dentist to review.
- It is a demo. It is not a diagnosis tool.
- It is not FDA-cleared. No one has asked the FDA to clear it.
- The user is a dentist. It is not for patients to use alone.
- Every result ends with: "For dentist review only. Not a diagnosis. Not medical advice."

The FDA has a test for clinical decision support (CDS) software.
CDS software that passes all four of its criteria is not a device.
The first criterion is that the software does not analyze a medical image.
This app analyzes X-rays and dental photos, so it fails that criterion.
So the CDS exclusion does not apply, and the FDA says it may be a device.
Source: [FDA Digital Health Policy Navigator, Step 6](https://www.fda.gov/medical-devices/digital-health-center-excellence/step-6-software-function-intended-provide-clinical-decision-support).

## How it works

- There is no model of its own. There is no trained dental model.
- The app's backend runs a hidden AI turn on a backend-only agent. The model gets the image by its full path.
- The agent's own vision model looks at the image.
- The skill `dental-image-analysis` tells the model what to write.
- The output is one JSON result (see `docs/CONTRACT.md`) and a short summary.
- Images go to the model provider Kiro Crew uses for that turn. They leave this machine.
- Check which provider that is before you use any real image.

## Test data

From `test-data/manifest.json` (261 entries: 146 images, 52 annotation files, 18 synthetic files, 45 test fixtures):

| kind | count | source | license |
|---|---|---|---|
| Panoramic X-rays (age-labeled, 187-400 px tall) | 17 | Zenodo 16745408 | CC-BY-4.0 |
| Panoramic X-rays (adult, no labels) | 30 | Zenodo 7812323 (DENTEX validation) | CC-BY-4.0 |
| Periapical X-rays with bone-level ground truth | 26 | Zenodo 16645076 (DenPAR) | CC-BY-4.0 |
| Intraoral X-rays (view not given), source boxes (who drew them unknown) | 26 | Zenodo 4907880 | CC-BY-4.0 |
| Photos, 224 px, source boxes (who drew them unknown) | 32 | Zenodo 4907880 | CC-BY-4.0 |
| Other X-rays (9 panoramic, 2 periapical) | 11 | Wikimedia Commons | CC0 / CC-BY |
| Photos (3 gingivitis, 1 mesiodens) | 4 | Wikimedia Commons | CC0 / CC-BY |
| Bone-level and keypoint annotation files | 52 | Zenodo 16645076 (DenPAR) | CC-BY-4.0 |
| Synthetic notes and results (perio charts, labs, histories, SOAP notes, biopsies, caries risk, treatment plan) | 18 | made up here | CC0 |

Image licenses: CC-BY-4.0 135, CC0-1.0 7, CC-BY-3.0 2, CC-BY-2.0 2. Source boxes are not expert labels and are not used in any accuracy count.

- All real images are public and de-identified at the source.
- Photo metadata (EXIF) was stripped.
- Data v2 images were viewed for burned-in names or dates; files with them were dropped.
- For most images the only "truth" is a caption or a filename label.
- No real lab results or real clinical notes are included.
- The app ships no data. The made-up practice used for testing is in `test-data/practice/`.

## Results

From `test-data/practice/batch/SUMMARY.md` (one 0.3 run, 15 images; the saved reads are now test data):

| check | result | how strong |
|---|---|---|
| JSON passes the contract schema | 15 of 15 | strong |
| Age range holds the age label | 4 of 4 | weak: ranges are 2-3 years wide |
| Bone-loss level agrees with DenPAR | 4 of 4 | rough: 3 levels, no tooth match |
| Photo findings agree with caption | 4 of 4 | weak: caption is the only truth |
| Findings at `high` confidence | 6 of about 60 | n/a |

- The same model read the ground truth before the final wording was set.
- So treat these numbers as a smoke test, not an accuracy score.

## Failure modes

1. Small images (under 800 px wide) give only a rough look. All findings are capped at `low`.
2. Periapical films have no side marker, so teeth often cannot be numbered (`tooth: null`).
3. A multi-panel figure was first read as one film. The skill now has a rule for this.
4. A dentist's note can list things the image does not show. The skill must not copy them as findings.
5. Calculus is hard to tell apart from a filling edge or a bone line. It stays at `low`.

## Not tested

- Healthy controls. Every test image had something to find, so false positives were not measured.
- Repeatability. Each image was run once.
- Real patients.
- Windows.
