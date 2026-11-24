# D-wire: dental-crew 0.3.0 (data v2 wired in)

Base: main d844564, which adds the dentist kit and plan reviews r4 and r5 unchanged (r5 #16). Branch `d-wire` (worktree `/tmp/d-wire`) merges `data-v2` 8b9145d. Nothing under `~/.kiro` was written.

## Changes

| what | file:line |
|---|---|
| Additive migration keyed on the fixture hash, with one kv backup | `backend/store.py:224`, `:264`; called at `backend/hooks.py:35` |
| Start sweep writes `runs.json` only when it changes something | `backend/engine.py:294` |
| One spelling per stored path, in attach and in migration | `backend/core.py:116`, `backend/store.py:216`, `backend/routes.py:370` |
| Credits: fixed license-URL map, https-only `source_url`, `GET /credits` | `backend/core.py:157,166`; `backend/routes.py:322,452` |
| View names; patient files from the manifest tag `patient: P-0xx` | `backend/core.py:163,171`; `backend/routes.py:317` |
| `author` must be a string | `backend/core.py:214` |
| UI: `viewLabel`, `Credit` under each viewer, compare image and thumbnail, plus the panel tab | `ui/src/shared.tsx:80,88`; `ui/src/screens-clinical.tsx:151,229,231`; `ui/src/panel.tsx` |
| UI: About → Credits, and the chart's "Synthetic files on record" | `ui/src/screens-front.tsx:260`; `ui/src/screens-clinical.tsx:109` |
| Never upscale: `object-fit: scale-down` | `ui/src/styles.ts:159` |
| 109 new images IMG-016..IMG-124; new P-012 | `fixtures/practice.json:1730` |
| Version 0.3.0 | `app.json`, `backend/mcp_server.py:23` |

## r5 findings

| # | handling |
|---|---|
| 1, 4, 6, 8 | pass. Under 0.2.0, `check_root` on the merged test-data gives 216 entries. |
| 2, 13 | Caries boxes are now "Source boxes (who drew them unknown)" in DATA-V2.md, MANIFEST.md and 58 manifest labels. 26 X-rays read "Intraoral X-ray (view not given)". None is in the kit or the FACT-LABEL accuracy counts. |
| 3 | The Panorex paper's authors are in MANIFEST.md and the manifest `author`: Zhang X et al., BMC Med Genet 2007;8:52. |
| 5 | DATA-V2.md notes the 2 v1 photos over 1.5 MB. They are left as they are. |
| 7 | All 14 files name a practice patient: 002/006 P-006, 004 P-011, 005 P-002, 007/008 P-008, 009 P-010, 010 P-009, 011 P-004. 003 names new P-012 Wanda Warfarin-Wells (71 F). |
| 9 | Adults get DENTEX and Commons panoramics. Age films go only to P-002 (9), P-003 (12) and P-004 (15). The cyan 444 px Commons film is not on a chart. 16 black-cutout photos (44-59% black pixels) are not on a chart; 16 clean ones are. |
| 10 | Migration: tests below. |
| 11 | Old runs stay. New images appear only after the migration. |
| 12 | 100 images are added to the 11 patients by age, and 9 go to P-012. Ids start at IMG-016. Kit records: see below. |
| 14 | A credit under each image; About → Credits, built at run time. The review kit HTML embeds no images, so nothing was added there. With no folder set, nothing shows. |
| 15 | FACT-LABEL counts now come from manifest.json: 146 images, 52 annotations, 18 synthetic. The bundle is rebuilt. |
| 16 | Done in step 1. |
| 17 | Break try, below. |

## Migration on copies of the installed kv (`/tmp/dw-mig/run.py`)

| case | run 1 changed | run 2 changed | runs.json bytes | old records |
|---|---|---|---|---|
| as installed | `patients.json`, `migrations.json` (+P-012, +100 images) | none | identical | identical |
| plus a succeeded run | same | none | identical | identical |

`analyses`, `findings`, `claims`, `settings`, `meta`, `practice` and the others are byte-identical. There is one backup, `data/backups/pre-migrate-b27ab91721dd/`, equal to the installed kv. Tests in `TestDWire`:
- the migration adds only and is idempotent;
- a partly migrated store gets only what is missing;
- a fresh install seeds 12 patients and skips the migration;
- a corrupt `migrations` value still migrates.

## Kit records vs 0.2.0 (232dbdd)

IMG-001 P-001, IMG-002 and IMG-003 P-002, IMG-006 P-005, IMG-007 P-006, IMG-008 P-007, IMG-010 P-009, IMG-012 and IMG-013 P-010, IMG-014 P-011: all 10 are identical (id, patient, path, result_path). This is checked by `test_kit_records_unchanged_from_0_2_0`.

## Runs

| check | result |
|---|---|
| Backend tests | `Ran 48 tests` / `OK` |
| `npm run typecheck` / `npm run build` | 0 errors / exit 0 |
| `dist/` | 896 KB |
| `ui/harness/shoot.mjs` | 43/43 |
| `ui/harness/live.mjs` (real backend, this test-data) | 11/11, including 5 new `dwire_` checks |

A 224 px photo shows at native size: 224 px in a 696×392 box. Screenshots: `reports/ui/dwire-*.png`. Kept redraws: imaging, chart images and notes, patients, about, run-unset. Others were put back.

## Break try

A fresh subagent saw only the diff and the code, and made 11 attempt groups. No file outside test-data was read, and no `javascript:` or `data:` link was made. It found 6 breaks, all fixed and tested in `test_break_try_fixes`:
1. One file in 4 spellings attached 4 times; copies lost credit and got the wrong view. Fix: canonical path.
2. The migration added a second copy of an un-prefixed path. Fix: `norm_test_path`.
3. A non-dict `migrations` raised on every start and skipped the sweep. Fix: treat it as `{}`, and the hook degrades on any error.
4. A non-string `author` gave a 500 on `/credits` and crashed `Credit`. Fix: `check_root` refuses it, and `authorOf` takes only a string.
5. License `__proto__` made a junk link. Fix: `Object.hasOwn`.
6. `PATIENT_TAG` accepted a trailing newline. Fix: `\Z`.

Also edited: `docs/API.md` (route table row for `GET /credits`, which the route test reads, and a D-WIRE change row).
