# R3h fixes: images, question box

Base 6040972, branch `r3h-fixes`, worktree `/tmp/r3h`. Tests use temp folders.

## Image cause and evidence

1. **Folder unset.** `~/.kiro/crew/apps/dental-crew/data/kv/settings.json` holds `"test_data_root": ""`. So `GET /images/{id}/file` answers `409 test_data_root_unset`. Thumbnails showed a grey box, compare spun forever, AI buttons failed only after a click. `gateway.log` has WARNING lines only, so no request status codes after 23:33:48Z.
2. **App fault: real films cropped at fit.** Mock images are 480 px; real films 1463-2843 px. `max-height:100%` had no definite height, so big films were cut (live harness: `fit_in_box=false`, IMG-001, IMG-014).

## Fixes

| fix | file:line | test |
|---|---|---|
| Unset folder: a note with an About → Settings link on every image spot (viewer, compare, thumbnails, panel tab) | `ui/src/shared.tsx:77`; `ui/src/screens-clinical.tsx:145,222,224`; `ui/src/panel.tsx` | live `unset_every_image_spot_and_ai_button_says_so`; harness `run_409_test_data_root_unset_...` |
| Every AI button disabled with the note while `/health` `test_data_root_ok` is false; re-checked after About → Check | `ui/src/shared.tsx:150`; `ui/src/index.tsx` (`rootOk`, `recheckRoot`); `ui/src/screens-front.tsx` (About) | same; live `about_settings_saves_test_data_root` |
| Viewer: the img fills the 16:9 box with `object-fit:contain` | `ui/src/styles.ts:157` | live `live_{panoramic,periapical,photo}_served_drawn_fit_zoom`, `live_compare_two_drawn_linked_zoom` |
| Backend: 409 for 3 kinds unset, then the file's bytes after `PUT /settings` | `backend/tests/test_backend.py:748` | `TestImageFiles` |
| r2 #3, #1: the agent-folder word rule is removed | `backend/routes.py:500-527` | `TestQuestionGuard` |
| r2 #4: `’` maps to `'`; `%` only after a digit and not before a letter or digit; `&` only with a space each side; `+` | `backend/routes.py:507-527,542` | `test_r3h_encoded_paths_refused_narrow_chars_pass` |
| r2 #2, #6: verdict wording, the "plain words" known limit, runs table | `RELEASE-CHECK.md:51,55,64`; `README.md:56` | read |

Live check: the real backend on a temp data folder (`ui/harness/live_server.py`, page `?live=1`). It shows IMG-001 (panoramic, 2843 px), IMG-014 (periapical, 1463 px) and IMG-003 (photo, 600 px) drawn. Fit stays in the box; `+` `+` gives 1.5625, `0` gives 1. Compare (IMG-002) draws both with linked zoom. Screenshots: `reports/ui/r3h-*.png`. Results: `reports/ui/r3h-live-checks.json`, 6 of 6 PASS.

## Inputs

- Fix's 46: 42 still give 400, with no run made. 4 now pass by design: `memory notes`, `show HEARTBEAT` and `knowledge base` (word rule gone), and `x+y` (`+` allowed).
- r2's 10 (in the 42): all 400.
- 29 new inputs, all 400: `5%2Fetc%2Fhosts`, `%2F`, `50%2F`, `x 5%25`, `5%%`, `% bone`, `a%`, `&#47;etc`, `a &#47; b`, `&amp;`, `a&b`, `a& b`, `a &b`, `x;y`, `18; 19`, `a & /etc`, `x\x2F`, `5’/etc`, `README.md`, `file.jpg`, `‘quoted’`, `“hi”`, `5%∕`, `usr1/2bin1/2sh`, `etc1/2bin`, `a1/2`, `1/2b`, `x 1/2/3`, `18/19/20 ok`.
- 11 new that pass, e.g. `50% bone loss on 30?`, `Mesial & distal on 19?`, `18 + 19 together?`, `What’s the bone level at 31?`, `heartbeat-md`.

## Break try

One fresh subagent saw only the guard diff and code, and tried 28 inputs. **Broken:** `usr1/2bin1/2sh` passed, because digits glued to each slash made a folder path. Fixed: a `/` now passes only inside a pair of whole numbers (`backend/routes.py:520`), and the 6 inputs above test this. The other 27 held (`&sol;`, `／etc`, `C:/windows`, `file+name.js`, `name.txt` refused).

## Runs

| check | result |
|---|---|
| Backend tests | `Ran 41 tests` / `OK` |
| `npm run typecheck` / `npm run build` | exit 0 / exit 0; `ui/dist` rebuilt, 716 KB |
| `ui/harness/shoot.mjs` | 43 of 43 PASS |
| `ui/harness/live.mjs` | 6 of 6 PASS |

Kept screenshots: imaging, `v2-run-unset`, `r3h-*`. Others put back.

## Commit

Read the id with `git log -1 --format=%h -- dental-crew/reports/integration/R3H-FIXES.md`.
