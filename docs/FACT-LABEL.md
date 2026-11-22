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
- The Crew agent `dental-analyst` opens the image with its `read` tool.
- The agent's own vision model looks at the image.
- The skill `dental-image-analysis` tells the model what to write.
- The output is one JSON result (see `docs/CONTRACT.md`) and a short summary.
- Images go to the model provider your Crew agent uses. They leave this machine.
- Check which provider that is before you use any real image.

## Test data

From `test-data/MANIFEST.md`:

| kind | count | source | license |
|---|---|---|---|
| Panoramic X-rays (age-labeled, 400 px wide) | 4 | Zenodo 16745408 | CC-BY-4.0 |
| Periapical X-rays with bone-level ground truth | 4 | Zenodo 16645076 (DenPAR) | CC-BY-4.0 |
| Other X-rays (1 panoramic, 2 periapical) | 3 | Wikimedia Commons | CC0 / CC-BY |
| Photos (3 gingivitis, 1 mesiodens) | 4 | Wikimedia Commons | CC0 / CC-BY |
| Synthetic perio chart, lab panel, SOAP note, treatment plan | 4 | made up here | CC0 |

- All real images are public and de-identified at the source.
- Photo metadata (EXIF) was stripped.
- Text burned into pixels was not checked.
- For most images the only "truth" is a caption or a filename label.
- No real lab results or real clinical notes are included.

## Results

From `dental-crew/reports/batch/SUMMARY.md` (one run, 15 images):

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
