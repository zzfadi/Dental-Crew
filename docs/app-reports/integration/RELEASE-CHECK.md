# Release check: dental-crew 0.2.0

Date: 2026-11-22. Base 0070913. Source: `docs/reviews/integration-review-r3.md` (it read 858fbd9). Each point was checked against 0070913 first, and #2-#9 still applied. #1 is handled by this freeze commit. Nothing ran live. No push, and no `kirocrew app install`, `update`, `enable` or `dev`.

## Fixes

| # | what changed | file:line | test that shows it |
|---|---|---|---|
| 2 | `autoApprove` is removed from `app.json`. The registered agent file has none, and the gateway strips it for third-party apps. While a run waits (running or saving), the run card says: "Kiro may ask the owner to approve the save. Look for a tool approval prompt in the Kiro Crew dashboard (or a Slack message, if Slack is connected). The run finishes once they approve. With no answer in 3 minutes, the save is refused and the run fails." Where approvals show: an app turn's approver is `_interactive_approval("app", requester="app dental-crew")` (`kiro_crew/slack/gateway_runtime/service_boot.py:703`). It posts a Slack DM to the owner when Slack is set up, and a dashboard tool-approval prompt (`dashboard_state.request_approval`, `turn_approvals.py`). A background prompt is refused after 180 s (`dashboard/state_parts/dashboard_state.py:1056`). The `no_output` message names a refused or unanswered approval. Every "auto-approved" claim is removed from README, API.md and the reports. UI-V2-SPEC.md gets one dated note line. | `app.json` (`mcpServers.store`); `ui/src/shared.tsx:14`, `:165`; `backend/engine.py:30`; `README.md` (permissions table); `docs/API.md` (change list R3-2, §4); `docs/design/UI-V2-SPEC.md` (note under §9 "Not asked") | harness `r3_2_run_card_says_save_may_need_approval`; screenshot `reports/ui/v2-run-save-wait-1280-light.png`; `grep -ri "auto-approved\|automatic"` over README, API.md, reports and ui/src finds only "not auto-approved" |
| 3, 4 | The owner steps are written once, below, with the real dialog labels ("Paths it calls", built from `app.json`, and the "Trust this app and update" button). The tool-server check points at `~/.kiro/agents/dental-crew--dental-analyst.json`. The "0.1.0 today" line is gone. INTEGRATION-CHECK.md section 5 now says this file replaces it. The README update steps match. | this file; `reports/integration/INTEGRATION-CHECK.md` §5; `README.md` "How to update" | read |
| 5 | `PUT /settings` takes only a root whose real path (symlinks resolved) is a folder named `test-data`. It must hold a `manifest.json` inside it that is a non-empty list of `{path, type, source_url, license, synthetic, labels}` entries. The stored value is the real path. The root is checked again on every use. Codes: `not_absolute`, `not_test_data`, `bad_manifest`, `no_manifest`. | `backend/core.py:145` (`check_root`), `:87` (`test_root`); `backend/routes.py:162` | `TestRootGuard.test_settings_root_must_be_real_test_data_with_manifest`, `test_stored_bad_root_is_refused_on_use`; harness `r3_5_settings_refuses_non_test_data_folder` |
| 6 | The uploads toggle, `uploads_enabled` and `allow_outside` are gone from the UI, settings, mock and `attach_image`. Every file read goes through `App.resolve_test_file`: attach, `GET /images/{id}/file`, `POST /runs` and every prompt path. | `backend/core.py:99`; `backend/routes.py:148`, `:345`; `backend/store.py:26`; `ui/src/screens-front.tsx:252`; `ui/src/types.ts`; `ui/src/mock.ts` (settings) | `test_attach_has_no_outside_path_even_with_old_uploads_flag`, `test_symlink_inside_test_data_pointing_out_is_refused`; harness `r3_6_about_has_no_uploads_toggle`; screenshot `reports/ui/v2-about-settings-1280-light.png` |
| 7 | `save_analysis` caps every string at 1 000 characters, every list at 40 items and the whole result at 64 KB. It refuses a CDT-like code in any string. `save_halloween` checks title, caption, poem, costume and svg for codes. The refusal goes back to the agent as `isError: true` with its code and reason, and nothing is written. | `backend/checks.py:148` (`check_sizes_and_codes`), `:175`, `:211` | `TestSaveCaps` (4 tests, including `test_refusal_reaches_the_agent_with_its_reason`) |
| 8 | Note paths (pairs) and plan `source_path` go through the same root check, in `POST /runs` (400 before the run starts) and in the prompts (`abs_test_path` now resolves and checks). | `backend/routes.py:525`, `:537`; `backend/core.py:115` | `test_note_and_plan_paths_use_the_root_check` |
| 9 | A README "Known limit" line: the agent's `read`, `glob` and `grep` have no path limit, and "read only under test-data" is only a prompt rule. The live test checks whether an outside read asks for approval. | `README.md` (after "Set the test-data folder") | read |
| break fix | The break attempt found one hole: the `question` text went raw into the prompt, so it could add an `Image (xray): /etc/hosts` line. `question` must now be one line, with no control characters and no `/`, `~`, `../` or `test-data/` path. It is quoted in the prompt as a question, "not a file to open". | `backend/routes.py:518`; `backend/prompts.py:37` | Superseded: the pre-check found 9 of 10 path inputs still passed. The allowlist that replaces this guard is in `PRE-CHECK-FIXES.md`. |

### Nearby inputs tested for #5, #6 and #8

| input | result |
|---|---|
| relative path `test-data` | 400 `not_absolute` |
| home folder, and `/` | 400 `not_test_data` |
| symlink named `test-data` that points to a folder named `docs` | 400 `not_test_data` |
| symlink named `test-data` that points to a real test-data folder | 200, stored as the real path |
| `../` out of a test-data folder into another folder; `test-data/..` | 400 `not_test_data` |
| trailing slash | 200, stored without the slash |
| test-data folder with no manifest.json | 400 `no_manifest` |
| manifest.json that is a symlink to another folder's manifest | 400 `no_manifest` |
| manifest of another shape: object, unknown `type`, entry path with `..`, `labels` as a list, empty list, not JSON | 400 `bad_manifest` (each) |
| stored root that no longer passes (old settings with the home folder and `uploads_enabled: true`) | 409 `test_data_root_unset` on image file and on runs |
| attach: absolute outside path, `test-data/../...`, `../../<abs>`, `test-data/xray/../../../README.md.jpg`, old `uploads_enabled: true` | 400 `outside_test_data` or 404, never 201 |
| attach: symlink inside test-data that points out | 400 `outside_test_data` |
| pair note path `test-data/../README.md`; plan `source_path` `/etc/hosts` | 400 `outside_test_data` on `POST /runs` |

## Break attempt (fresh subagent, saw only the diff)

One subagent (`4320627b8275fe06`) got `/tmp/r3-diff.patch` (the diff of backend, app.json and ui/src against 0070913) and the touched sources. It got no reports and no notes. It ran its own scripts under /tmp against the test harness, changed no repo file, and removed its /tmp files. It made 24 attempts. What it found:

- Settings: a NUL byte, `%2e%2e`, a Unicode hyphen in `test‐data`, `manifest.json` as the root, `/`, `~/test-data` were all refused, and the stored root stayed the real one.
- Attach: a symlink out, `/etc/hosts.jpg`, `%2e%2e`, a NUL byte, `//../..`, U+2024 dots, an absolute path were all refused (400 or 404). `GET /images/..%2F..%2Fetc/file` gave 404.
- Saves: run ids `../../../tmp/x` and `R-000000000000/..` gave `unknown_run`. Arabic-Indic digits gave `cdt_code_found`. Codes in `disclaimer` or `image_type`, extra keys and nested lists gave `schema_invalid`. 41 `notes_considered` gave `too_long`. A code in the Halloween SVG gave `cdt_code_found`. U+2028 before a code in a note gave `cdt_code_found`. An extra 500 KB key in `save_halloween` passed the check, but it is never stored (only the five named fields are copied).
- **Broken: `POST /runs` `question` with newlines** put `Image (xray): /etc/hosts` lines into `prompt.txt`. This is fixed as "break fix" above, with `TestQuestionGuard`.
- Weaknesses it named, not breaks:
  - A page user can set any folder named `test-data` that holds a valid manifest, for example one they made in /tmp. That takes the ability to write files on this Mac.
  - A hard link inside the set folder serves the linked file. Making the link takes shell access.
  - The agent's own `read` tool has no path limit (#9). A live agent was not run.

Verdict (after the pre-check fixes, see `PRE-CHECK-FIXES.md`):
- The app's routes and prompts read, attach and name only files in the owner-set test-data folder, plus the app's own folder: `data/runs/<id>/` (`accepted_result.json`, `current_result.json`), `fixtures/` and `reports/` (seed results, claim and Halloween samples).
- The question is the dentist's own words. It is quoted in the prompt. Its allowlist stops literal paths, file names with an extension and encoded paths (`%2F`, `&#47;`, backslash escapes). It does not stop a file named in plain words (see `R3H-FIXES.md`).
- The save tools refuse CDT-like codes and oversized fields.

Known limits (also in README "Known limits"):
- The agent's `read` tool has no path limit (review r3 #9).
- A question can name a file in plain words, such as "read passwd in etc" (pre-check r2 #2).
- The Command Bar row `dental-analyze` passes its argument as typed (pre-check #5).
- A page user can point the folder at another folder named `test-data` with a valid manifest (pre-check #3). A hard link inside the set folder also serves the linked file.

## Runs

| check | result |
|---|---|
| Backend tests (command in `reports/backend/BACKEND-CHECK.md`) | `Ran 41 tests` / `OK` at the r3h commit (37 at 111b898, 39 at 6040972; see `R3H-FIXES.md`) |
| `npm run typecheck` | exit 0 |
| `npm run build` | exit 0 |
| UI harness `ui/harness/shoot.mjs` | 43 of 43 PASS (`reports/ui/checks.json`), plus 6 of 6 live checks (`reports/ui/r3h-live-checks.json`) at the r3h commit |
| `dist/` size | 712 KB (`index.mjs` 695 800 bytes, `panel.mjs` 30 147 bytes), under 2 MB |
| `app.json` | parses; `mcpServers.store` has `command` and `args` only |

## Owner steps after the Update

1. In Kiro Crew, open Apps > Library and press Update on Dental Crew. The dialog says Kiro Crew has not reviewed this app's code. It lists "Paths it calls", built from `app.json` (`/api/apps/dental-crew`, `/api/apps/dental-crew/*`). Press "Trust this app and update".
2. Keep Dental Crew enabled in Apps > Library.
3. Open the Dental page from the sidebar. You should see the SYNTHETIC strip and Today. If you see "The Dental backend did not answer", disable and enable the app once, then reload.
4. In the header, set "You are" to Dr. Ada Molar (dentist).
5. Go to About → Settings → "Test-data folder (full path)". Enter `/Users/fadialzuabi/Developer/kiroween2026/test-data` and press Check. You should see "Saved."

## Owner checklist (after the Update)

1. Update and trust: press "Trust this app and update".
2. Keep the app enabled.
3. Open the Dental page.
4. Set "You are" to the dentist (Dr. Ada Molar).
5. Set the test-data folder to `/Users/fadialzuabi/Developer/kiroween2026/test-data` and press Check.
6. Run each AI action once:
   - an AI read (Imaging → IMG-014 → Run AI read);
   - a chart note (Patients → Cora Calculus → Notes → Draft a chart note);
   - a claim packet (Claims → reject CL-001's packet first, then Draft packet with Kiro);
   - a post-op message (Messages → Post-op → M-006 → Draft with Kiro);
   - a Halloween card (Messages → Halloween corner → Make a card with Kiro).
   - Then run a second AI read on the same image (IMG-014).
7. Approve each save prompt within 3 minutes. Note where it appeared: a dashboard prompt (which tab or bell), or Slack. Also note whether any read outside test-data asked for approval.

### For the checker who reads the results later

- Tool-server check (a chat can read it): `/Users/fadialzuabi/.kiro/agents/dental-crew--dental-analyst.json` lists `"dental-crew:store"` under `mcpServers`, with `args` ending in `/Users/fadialzuabi/.kiro/crew/apps/dental-crew/backend/mcp_server.py`, and has no `autoApprove`.
- Pass mark: one `succeeded` run per action; the second AI read uses IMG-014 (not IMG-001, which review r3 #14 named before IMG-001's findings became demo-seed accepted) and gets a new `session_key`; and the live diff of the installed copy against the commit is empty.

- Run records: `~/.kiro/crew/apps/dental-crew/data/kv/runs.json`, keyed by run id.
- Per run: `~/.kiro/crew/apps/dental-crew/data/runs/<run_id>/` holds `expect.json`, `prompt.txt` and the `done` marker (plus `accepted_result.json` or `current_result.json` for claims and notes).
- Inbox files the save tool wrote: `~/.kiro/crew/apps/dental-crew/data/inbox/<run_id>.json`.
- Logs: the gateway log, under logger `kirocrew.app.dental-crew` ("run R-... failed: <class>: <msg>"), and the dashboard's Kiro CLI logs.
- A succeeded run in `runs.json` has `"state": "succeeded"`, `"session_key": "dental-crew-<its own run id>"`, `"agent": "dental-crew--dental-analyst"`, `error: null`, an `output` of `{"kind": ..., "id": ...}`, and a `done` file in its run folder. The two AI reads on IMG-014 must have two different `session_key` values. A save that was not approved shows `"state": "failed"` with `error.code` `no_output` or `timeout`.

## Freeze

Update: the release is now frozen at the pre-check fix commit. Read its id with `git log -1 --format=%h -- dental-crew/reports/integration/PRE-CHECK-FIXES.md`. The text below describes the first freeze (111b898).

Commit: the one commit that adds this file, on top of 0070913. A file cannot hold its own commit id, so read it with `git log -1 --format=%h -- dental-crew/reports/integration/RELEASE-CHECK.md`. The id is also in the work report summary. The commit holds every changed path under `dental-crew/`, plus `README.md`, `docs/API.md`, `docs/design/UI-V2-SPEC.md`, and, unchanged, `docs/reviews/ux-review-mock.md` and `docs/reviews/integration-review-r3.md`.

`git status --short --untracked-files=all` before the commit showed exactly those paths and nothing else at the repo root. After the commit it prints nothing (empty output), so nothing is left under `dental-crew/`. Ignored files (`node_modules`, `__pycache__`) are not shown.
