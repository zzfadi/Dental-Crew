Blockers: 2

Plan review r4 (data v2, dentist kit, wiring). Base: 6040972. Read-only review.

1. Blocker. One bad manifest entry breaks the whole app. `check_root` (core.py 145) runs on every file read; any failing entry makes `test_root` return 409 for all images. Traps: `labels` must be a string (CONTRACT.md says optional), `type` only xray|photo|result|note|annotation, file <= 1 MB (27 entries = 13.8 KB, so about 1,900 entries max). It does not check that files exist. Fix: B gives every entry `labels` (use "" if none) and adds no type. B builds the new folder as `/tmp/<x>/test-data/`, runs the real `check_root` on it plus a check that every path exists, then `os.replace` swaps manifest.json last, after all files are in place.

2. Blocker. False premise: "UI shows data v2 only after D." The owner's `test_data_root` points at main's `test-data/`, read live, so B's writes go live at once (Command Bar, `manifest_entry`). Credits and counts are bundled at build time (UI-V2-SPEC 289, FACT-LABEL.md 32-40), so new CC-BY images can show with no credit until D. Fix: state that B is live on write. Copy files first, manifest last. D's integrator owns the FACT-LABEL counts and the rebuilt credits. B does not edit docs/.

3. High. Two writers on main: A's merge and B's commit can race (index.lock, mixed commits). Fix: B works on branch `data-v2` and commits only `-- test-data/`. Merge after A, or let the integrator merge in D.

4. High. C needs B's output. Today no 10 images have expert pathology labels. DenPAR has 4 with bone levels only. Zenodo age labels are age only. Commons captions are not expert labels. Also no step makes the AI reads to grade. Fix: B lists "expert-labeled" paths and their label type in DATA-V2.md. C starts after B, or leaves a slot for those paths. The reads are made live in the tour, or as batch results in D.

5. High. Privacy. Intraoral photos can show lips or faces. X-rays can have names or dates burned into pixels. PNG tEXt/eXIf chunks and DICOM are not covered by the old JPEG scan. Fix: view every image. Drop any face or burned-in text. Strip all metadata and re-encode. The dentist kit says: bring no real patient images or details.

6. High. Licenses are per file, not per category. Commons files differ one by one. A Zenodo record license covers only its own files. Tufts has use terms, not CC. Kaggle needs a login. CC-BY needs credit and a note of changes (resize, strip). Fix: each entry gives the file page URL, SPDX id and `author`. MANIFEST.md says "resized, metadata removed". Bitewing CC-BY files are rare, so allow fewer than 100 and give counts per type.

7. Medium. 100 MB stays in git history forever. Fix: limit each file (long side <= 2048 px, <= 1.5 MB). List only committed files in the manifest. Big sets are linked only.

8. Medium. Realistic synthetic biopsy, INR and history files could pass as real. Fix: put a SYNTHETIC line at the top of each file. No real-looking name, DOB, MRN or SSN. Values in normal ranges. Use type `result` or `note`. No CDT codes.

9. Medium. D can attach a real image to a synthetic patient who does not fit it, like an age-9 panoramic on an adult. Fix: match the patient's age to the image label. Keep MANIFEST.md and manifest.json the same.

10. Low. Kit gaps. Fix: copy the FDA/demo line word for word from FACT-LABEL.md. Ask before recording the call. Feedback comes back with no patient data. Use one self-contained HTML file with no outside links to load.

What B must state in DATA-V2.md: commit hash, branch, counts per type and license, bytes added (`git diff --stat`), the `check_root` and file-exists command with its output, the expert-labeled list, linked-only sets with why, and "old 27 paths unchanged" with proof (diff of old paths).
What C must state: the 10 image paths (each in manifest.json), tour minutes per screen, questions per screen, the grade scale, the feedback route, and the demo, synthetic and not-FDA-cleared lines.
