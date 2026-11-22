# Integration check: dental-crew UI v2 + backend (0.2.0)

Date: 2026-11-22. Base commit ffdae8d. Nothing ran live: hooks load only from the installed copy, and only the owner can press Update. No `kirocrew app install`, `update`, `enable` or `dev` was run. Nothing was pushed.

## Summary

| check | result |
|---|---|
| app.json parses, has every spec §9 field, relative MCP arg, no extra permission | pass |
| UI and backend agree on build review points 1-4 and 6 | pass |
| Backend tests | pass, 26 of 26 |
| UI harness checks (`ui/harness/shoot.mjs`) | pass, 30 of 30 |
| `npm run typecheck`, `npm run build` | pass, both exit 0 |
| `dist/` under 2 MB | pass, 708 KB |
| Owner steps after Update written down | below |

## 1. app.json

File: `dental-crew/app.json`.

- Parses with `python3 -m json.tool`.
- The gateway's own parser accepts it: `AppManifest.from_json_file(...).validate(app_root)` returns `[]`, with nothing unchecked. Run with the gateway's Python 3.12.16 from `/Applications/KiroCrew.app/.../kirocrew-backend-arm64/bin/python3`.
- `version` is `0.2.0`. Every old field is kept: `name`, `displayName`, `description`, `author`, `license`, `tags`, `minKiroCrewVersion`, `defaultEnabled`, `agents`, `skills`, `ui`.
- Spec §9 fields present: `ui`, `backend.hooks.routes|on_startup|on_shutdown`, `mcpServers.store` with `command: python3`, `args: ["backend/mcp_server.py"]` (relative), `autoApprove` for the four save tools, `permissions`, `contributes.commands` (4 rows), `contributes.panelTabs` (1 tab, `dist/panel.mjs`).
- Command Bar rows (spec review 8): `dental-analyze` prompt says "Read only paths under test-data/; if the path is not under test-data/, say so and stop." Each row's `subtitle` carries the provider notice ("... go to your agent's model provider. They leave this machine."). `subtitle` is a real field (`kiro_crew/apps/manifest_contributes.py:328`, cap 120 characters; the longest is 78).

Permissions, compared with the §9 list:

| permission | §9 | app.json |
|---|---|---|
| `api` | `/api/apps/dental-crew`, `/api/apps/dental-crew/*` | same |
| `storage` | true | true |
| `agentTurns` | true | true |
| `network` | false | false |
| everything else | not asked | parser shows `events=[]`, `mcpTools=[]`, `memory=''`, `cron`, `sessionApproval`, `spawn`, `jobs`, `chatSlots`, `hiddenSessions`, `workerAutoApprove` all false |

Agent file `dental-crew/agents/dental-analyst.json`: `"tools": ["read", "glob", "grep", "@dental-crew:store"]`. The prompt adds the spec §5 line ("When the message gives a Run id, save your output with the dental-crew store tool named in the message, then reply 'saved'."), a line to use only the current run id, and the line that every chat reply that is not "saved" ends with "Demo only. Not FDA-cleared. Not for clinical decisions. Synthetic demo data." (spec review 15).

## 2. UI and backend agree

| point | change | test that shows it |
|---|---|---|
| 1. Claims found no findings on the real backend | `App.claim_analyses` (`backend/core.py`): the claim's `analysis_id`, or when empty, the current analysis of each of the patient's images. Used by the `findings_pending` gate and `GET /claims/{id}` (`backend/routes.py`), and by the packet prompt (`backend/prompts.py`, picks the analysis with the most accepted findings). `GET /claims/{id}` now returns `drafts_pending`. The mock uses the same rule (`ui/src/mock.ts` `claimFindings`). | backend `test_fix1_claim_without_analysis_id_uses_current_analyses` (new claim with no `analysis_id`: `drafts_pending` = 6, `409 findings_pending` count 6, after accepting all: 0 drafts, packet run succeeds, `accepted_result.json` passes the contract with 7 findings). Harness `claim_counts_from_current_analyses` ("Accepted findings used: 1 · Drafts left: 6"). |
| 2. Backend failure looked like success | `ui/src/index.tsx`: mock only with `?mock=1`. A 404 on `/health` shows an error card: "The Dental backend did not answer. Ask the owner to update and enable the app in Apps > Library, then reload." | harness `health_404_shows_backend_error_not_mock` (no "Mock data" chip, no screen data); screenshot `dental-crew/reports/ui/v2-state-backend-missing-1280.png` |
| 3. Polling stopped after one failed poll | `ui/src/shared.tsx` `RunFlow`: on a poll error it keeps the error and sets `run` to a new object, so the effect polls again; a good poll clears the error. | harness `poll_retries_after_failed_poll` (mock `&pollfail=1` fails the first `GET /runs/{id}` with 503; the run still reaches "Done") |
| 4. `degraded` was never shown | `ui/src/index.tsx` keeps the `/health` answer and shows a banner under the SYNTHETIC strip when `ok` is false, with the `degraded` reason. | harness `degraded_banner_when_health_not_ok` and `no_degraded_banner_when_health_ok`; backend `test_data_dir_mismatch_marks_degraded`; screenshot `v2-state-degraded-1280.png` |
| 6. "trick or treat" refused | `backend/checks.py` removes "trick or treat" (also "trick-or-treat", "-ing", "-ers") before the banned-word check. `treat` alone is still banned. | backend `test_fix6_trick_or_treat_allowed_treat_alone_refused` |

The other UI issues and backend changes from point 6 are written into `docs/API.md` (table "What changed since the frozen draft" at the top).

Other fixes in this round:

| fix | change | test |
|---|---|---|
| 8. Sessions kept and reused | `backend/engine.py`: session key `dental-crew-<run_id>`. One live run per (target, action) is now checked with `live_key()` on the run records. Every prompt ends "Use only this run id (R-...). Ignore any run id or result from earlier messages." | `test_fix8_each_run_has_own_session_and_one_live_per_target` (2nd run on IMG-001 while the 1st is live: `409 run_in_progress`; two runs on one image get two keys); `test_fix8_every_action_prompt_names_only_this_run` (all 5 actions) |
| 9. Late save after a timeout | `Engine._fail` writes the `done` marker. | `test_fix9_failed_run_writes_done_so_late_save_is_refused` (MCP answers `run_closed`, no inbox file) |
| 11. Uploads toggle | About → Settings says beside the toggle: "Keep this off for the demo. When on, any JPEG path on this Mac can be attached and sent to the model provider." Default stays off. | harness `uploads_toggle_says_keep_off` |
| 12. Halloween keep with no role check | `decide_halloween` calls `app.allow(role, "accept_draft", ...)` (hygienist or dentist; a denial is audited). The UI shows Keep/Discard only to those roles. | backend `test_other_actions_succeed` (front desk 403, hygienist keeps); harness `halloween_keep_for_dentist_or_hygienist` |
| 14. Runs fail right after install | The 409 message is now "The test-data folder is not set. Set it in About, under Settings, then try again." The UI shows "The test-data folder is not set yet. Go to About → Settings → "Test-data folder", paste the full path, and press Check." with a link to About, in the run card and in error cards. **The folder is set in: Dental page → About → Settings → "Test-data folder (full path)".** | backend `test_point14_unset_test_data_root_says_where`; harness `run_409_test_data_root_unset_points_to_about_settings`; screenshot `v2-run-unset-1280.png` |
| Spec review 14 | `docs/FACT-LABEL.md` is unchanged. The harness "diagnosis" check allowlists "It is a demo. It is not a diagnosis tool." | harness `no_diagnosis_wording_outside_disclaimer` |

## 3. Tests

Backend, from `dental-crew/`:

```
PYTHONDONTWRITEBYTECODE=1 /Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/bin/python3 -m unittest discover -s backend/tests -t .
```

Result: `Ran 26 tests in 0.502s` / `OK` (20 before, 6 new in `TestIntegrationFixes`).

UI, from `dental-crew/ui/`:

```
npm run typecheck
npm run build
npx vite build --config harness/vite.harness.config.ts
(cd /tmp/dc-harness && python3 -m http.server 8765 &)
NODE_PATH=/tmp/pw/node_modules node harness/shoot.mjs
```

Result: typecheck and build exit 0. Harness: 30 checks, 30 PASS (`dental-crew/reports/ui/checks.json`). 23 were there before; `health_404_uses_mock` became `health_404_shows_backend_error_not_mock`; 7 are new.

The harness rewrites the screenshots in `dental-crew/reports/ui/`. The existing ones were put back to their ffdae8d versions, because the UX review is pinned to that commit. Only the 3 new screenshots are added. The row "Mock also turns on when /health returns 404" in `dental-crew/reports/ui/UI-V2-CHECK.md` is out of date; point 2 above replaces it.

## 4. Size

`du -sk dental-crew/ui/dist` = 708 KB: `index.mjs` 690 257 bytes, `panel.mjs` 29 068 bytes. Under 2 MB.

## 5. Owner steps after pressing Update

1. In Kiro Crew, open Apps > Library, find Dental Crew, press Update. The installed copy is 0.1.0 today. Read the trust prompt: "This version runs Python inside Kiro Crew, starts agent turns on its own dental-analyst agent, and adds a small local tool server that saves drafts. It makes no network calls of its own. The agent's model provider still sees the images you choose to send." Accept it.
2. Make sure Dental Crew is enabled (Apps > Library).
3. Open the Dental page from the sidebar. You should see the SYNTHETIC strip and the Today screen. If you see "The Dental backend did not answer", the backend routes did not load: disable and enable the app once, then reload.
4. In the header, set "You are" to Dr. Ada Molar (dentist) or Otto Office (office manager).
5. Go to About → Settings → "Test-data folder (full path)". Paste `/Users/fadialzuabi/Developer/kiroween2026/test-data` and press Check. You should see "Saved." Leave "Allow images outside test-data" off.
6. Optional check: `~/.kiro/mcp.json` should list `dental-crew:store`, with the `mcp_server.py` path under `~/.kiro/crew/apps/dental-crew/backend/` (spec review 1).
7. Live test: Imaging → P-001 → IMG-001 → Run AI read → Send to agent. If a tool approval prompt appears, approve it (`autoApprove` may be dropped on a governed host). The run should end "Done". Then run it a second time on the same image (build review point 8 live check).

## Not checked

- No live run: `ctx.turns.run`, the spawn policy (spec review 3), whether `autoApprove` survives (spec review 12), and the update trust prompt.
- Real host components and theme. The harness uses stand-ins.
- The Command Bar rows were checked only by the manifest parser, not in the Command Bar.
- The agent's fact-line reply rule is a prompt line. No test makes the model follow it.
