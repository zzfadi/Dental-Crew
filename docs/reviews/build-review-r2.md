# Build review, round 2 (UI ffdae8d + backend 984264e)

Read-only review at HEAD ffdae8d. Nothing ran live. `K` = the gateway's `kiro_crew/apps` folder in `/Applications/KiroCrew.app`.

## Point 1: UI vs backend mismatches

1. **High. Claims find no findings on the real backend.** Mock links a claim to findings by patient (`ui/src/mock.ts:278,305`). The backend uses `claim.analysis_id` (`backend/routes.py:532,659`; `prompts.py:37`). The fixture has no `analysis_id`, and the UI sends none (`screens-front.tsx:185`). So: "Accepted findings used: 0", the `findings_pending` gate never fires, and the packet prompt gets no result. Fix: backend falls back to the patient's current analyses when `analysis_id` is empty, and returns `drafts_pending`. Side: backend.
2. **Medium. Backend failure looks like success.** `/health` 404 turns on mock data (`ui/src/index.tsx:63-72`). The gateway answers 404 for every path when the routes do not load (`K/route_registry.py:368`). The live tester would see fake data with only a small chip. Fix: auto-mock only with `?mock=1`; show the error otherwise. Side: UI.
3. **Medium. Polling stops after one failed poll.** The catch sets `err` but not `run`, so the effect never fires again (`ui/src/shared.tsx:107-117`). Fix: retry on error (keep `run` in a new object). Side: UI.
4. **Low. `degraded` is never shown.** Backend sets `ok:false`, `degraded` (`routes.py:121-133`, `hooks.py:20-21`); the UI only checks for 404. Fix: banner when `ok` is false. Side: UI.
5. Confirmed equal: all 40 paths and methods in `api.ts:31-78` exist in `routes.py`; run states `queued/running/saving/succeeded/failed/cancelled` (`engine.py:22`, `types.ts:31`); error shape `{error,code,details}` (`routes.py:55-59`, `api.ts:14-20`); poll 2 s then 5 s (`shared.tsx:116`); message `status` + `draft_from` (`engine.py:233`, `screens-clinical.tsx:351`).

## Point 2: the 17 changes and 7 issues

6. **Medium.** Only UI issues 2 and 7 need code, both in finding 1 (backend). Issue 1 is a docs edit. Issues 3, 4, 5, 6 need no code; write them into API.md. Backend changes 1-3, 5-17 are API.md-only: the UI ignores or already handles them (refusal codes go to the agent, not the UI). Change 4 (`treat` banned, so "trick or treat" is refused, `checks.py:30`): allow that phrase in `checks.py`. Side: backend.

## Point 3: turns and MCP store

7. Confirmed: agent id `dental-crew--dental-analyst` (`engine.py:12`), key prefix check (`K/agent_turn_sdk.py:225-234`), `agent=` and `timeout_secs=` keywords (`:280-287`), expect.json gate and `done` file (`mcp_server.py:88-99`), data folder is `<app>/data` (`K/manager_records.py:86-90`). Unknown until live: spawn policy, `autoApprove`, and whether `read` on `test-data/` outside the app needs an approval.
8. **Medium. Sessions are kept and reused.** One key per image and action (`engine.py:47-50`); each call adds to the same chat (`K/agent_turn_sdk.py:291-292`). A rerun sees the old run id and result, and may save to it (`run_closed`, then `no_output`). Fix: say "use only this run id" in every prompt; live test must do 2 runs on one image. Side: backend.
9. **Low.** `_fail` writes no `done` file (`engine.py:126-128`), so a late save after a timeout still lands in `inbox/`. Fix: write `done` in `_fail`. Side: backend.

## Point 4: safety

10. Confirmed: provider notice enforced (`routes.py:501`), finding and packet accept dentist-only (`core.py:19`), no CDT and SYNTHETIC banner (UI-V2-CHECK rows), no network import (backend test), MCP writes only `data/inbox`.
11. **Medium.** `uploads_enabled` lets any jpg on disk be attached and sent to the model (`routes.py:342`). Fix: keep it off for the demo and say so beside the toggle. Side: UI.
12. **Low.** Halloween Keep/Discard has no role check (`routes.py:854-864`). Fix: `app.allow(role, "accept_draft")`. Side: backend.

## Point 5: installed copy

13. Confirmed: `node_modules` and `__pycache__` are skipped, `ui/dist` and `backend/` are copied (`K/manager_tree.py:133-144`); `data/` is kept on update; panel entry resolves under `ui/` (`K/desktop_manifest.py:149`); relative imports work (`K/module_loader.py:290-323`); repo has no `dental-crew/data`.
14. **High. Every run fails right after install.** `test_data_root` starts empty (`store.py:26`) and `test-data/` is not in the app folder, so runs give `409 test_data_root_unset` (`core.py:87-92`). Fix: add "set test-data folder in Settings" as step 3b. Side: plan.

## Point 6: the plan

15. **High.** The live test (step 4) and fix (step 5) will need a second owner Update. Add it after step 5, then a short live recheck.
16. **Medium.** The integrator rebuilds `ui/dist` while the UX reviewer looks at it. Pin the UX review to commit ffdae8d and say so in its report.
17. **Medium.** Step 1 should also bump `version` to 0.2.0 (spec §9) and commit `plan-review-ui-v2.md` and `spec-review-ui-v2.md` (untracked now).
18. **Low.** Findings 1, 3, 9 and 12 are small. Give them to the integrator now, not to step 5.

Not checked: real host components, scoped-API permission match at runtime, contrast.
