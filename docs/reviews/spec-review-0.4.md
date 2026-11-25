Spec OK: no

Non-author review of docs/design/V0.4-SPEC.md (base de4d2e0) and the build plan. Read-only. K = installed `kiro_crew/`; B = K/static/dist/assets. My scripts: /tmp/sr04/.

Rows: holds 14, wrong 4, unproven 1. High: 2.

## 1. Rows

| # | Verdict | Evidence |
|---|---|---|
| 1 | holds | M: a command "opens a new chat"; S: useChatLauncher. |
| 2 | holds (offline) | p1. Its "dedupe adopts in-flight" claim is not shown: job a had ended. |
| 3 | holds | agent_turn_sdk.py:280-287. See M3. |
| 4 | holds | :422-468, tool-less lite, no timeout. |
| 5 | holds | M `skills`; dev skill in draft tree. |
| 6 | holds | model_registry.json has both ids; :67-68. |
| 7 | wrong | Image is attached from the path, not `read` (check 3). |
| 8 | holds (doc) | M permissions.jobs. Live unproven. |
| 9 | holds (offline) | event_bus.py:50-70, 131-170; p1 wire. |
| 10 | wrong | No page delivery (check 2). |
| 11 | holds (offline) | checks.py; p2 B. |
| 12 | holds | routes_listing.py:459-530. |
| 13 | holds | M agentReadOnlyDirs. |
| 14 | holds | M fileMenuItems. |
| 15 | wrong | In bundle: B/first-load-shared posts `{item_id,surface,path,kind}`; B/first-load-2 `P2` shows reply `{message,url}` as a toast. |
| 16 | holds (offline) | job_sdk reconcile; p1. See M5. |
| 17 | wrong | `dental-crew--reader-vision` is not own (check 4). |
| 18 | holds, overstated | Held back is real (manager_records.py:1095 exact match). Old api entries show held back only because p3 check 14 could not read grants. |
| 19 | unproven | p3 ran on the draft tree, not a commit archive; check 14 errored. |

## 2. Events to the page

`useAppEvents` (B/main `z$`) uses the host `subscribe`: `addEventListener('mc:app:'+event)`. No bundle dispatches `mc:app:<event>`; only `badge` and `slots`. `app_event` is in no dashboard bundle, only Mochi and pet sockets. The vendor SDK only re-exports. So `run_update` never reaches our page. Point 7 falls to the poll, which starts after 10 s of silence, only for a run on screen: 10-20 s lag, runs started elsewhere missed. Not met (H1).

## 3. Image

`run(key, text)` and `run_oneshot(prompt)` take text only. Proven path: full image path in the turn text. 0.3.3 first messages held the JPEGs in `images` (live-check-0.2.0.md:20; sess_922458c7 line 1). Those runs never `read` a jpg. Attaching layer not traced. A png `read` is unproven.

## 4. Agent name, prompts

`_is_own_agent` builds `<app>--<name>.json` from the name (own.py): `dental-crew--dental-analyst` False, `dental-analyst` True. So the spec name is not own and skips `auto`. Spawn allows both (spawn.py). Reads were `auto_approved` in 1 s when not own (live-check-0.2.0.md:22). Only the save asked, and 0.4 drops it. Expect 0 prompts per run.

## 5. Grants and Sync

No prompt at Sync. New api/events entries stay off and the app runs on the old set (manager_install.py:669-677). `ctx` gets approved permissions only, so `ctx.events` is None until approval. Owner grants on Apps > Dental Crew: banner "asks for new permissions", button "Approve new permissions" (B/AppDetailRoute; routes_enable.py:280-293). `jobs` goes live at Sync. Sync copies the local folder (installed.json `source` = repo dental-crew/, `origin: local`), not GitHub. §9 step 2 "merge the PR" is wrong order: the plan opens the PR last (M6).

## 6. Contract gaps

- POST /runs body per action (`ask` fields) and reply.
- GET /runs query for the poll.
- Codes: 409 `run_in_progress`, 400s, debug refusal, cancel when done, `gateway_restart`.
- `job_status` and `output.kind` values.
- Event `at` format; `/health` field types.
- file-read real body and reply; `path` form unproven.
- How debug GETs carry the role; config `{}` when unset.

## 7. Data

Update keeps data/ (manager_install.py:735-742). p2 C: 16/16 runs kept. Drafts untouched. Backup `cp -Rp` works. `_backup_once` skips if `pre-migrate-<sha12>` exists (store.py:264-273): no fresh copy before runs v2. Undo fails as written: Sync takes the local folder, and `cp -Rp folder data` nests.

## 8. Permissions and rules

- Needed: `jobs`, `agentTurns`, `storage`.
- `events`: delivers nothing and adds a held-back grant.
- api `/config`: covered by `/*` (client `iQ`); second held-back grant.
- `python3`: nothing spawns it; missing blocks install.
- agentReadOnlyDirs: valid per M.
- Debug "owner only" is the demo picker (`app.user(body)`; shared.tsx:9), not access control.
- Events: ids and states only. Holds.
- Ask keeps no-CDT and demo line. FDA label and SYNTHETIC banner unnamed for Ask and debug views.

## 9. Build plan

Ownership clean. CONTRACT.md and README unowned. Pre-check uses an archive; Sync copies the working tree. "Approve new permissions" must sit between Sync and install check.

## Findings

**H1. High. Events never reach the page (point 7).** Fix: poll primary: on mount, focus, every 3-5 s while any run is live.

**H2. High. `ctx.events` is None after Sync.** An unguarded publish fails every run. Fix: drop `events` and `/config`, or guard None.

**M1. Medium. Row 7.** Fix: keep full image paths in turn text.

**M2. Medium. Row 17.** Fix: pass `reader-vision` / `reader-text`; count prompts live.

**M3. Medium. Points 3 and 6 clash.** reader-* agents run the app path. Fix: record the owner's ruling.

**M4. Medium. File menu cannot open Imaging.** Fix: reply `{message,url:"/apps/dental-crew#/imaging/<id>"}`.

**M5. Medium. Startup runs before host reconcile** (job_sdk.py:1583). Fix: treat a live job at startup as interrupted.

**M6. Medium. Sync order.** Fix: fast-forward local main, Sync, approve, check; PR after.

**M7. Medium. Backup and undo.** Fix: backup `pre-runs-v2`. Undo: `git checkout de4d2e0 -- dental-crew`, Sync, `cp -Rp ~/dental-crew-data-0.3.4/. ~/.kiro/crew/apps/dental-crew/data/`.

**M8. Medium. Contract gaps.** Fix: add check 6 items to §8.

**M9. Medium. Debug role.** Fix: say demo-only, or a real owner check.

**L1. Low.** Drop `python3`.

**L2. Low.** FDA label and SYNTHETIC banner on new views.

**L3. Low.** Rows 18-19 proof labels.

**L4. Low.** Give CONTRACT.md to backend.

Not checked: live runs, png `read`, file-menu `path` form, agent `model` field effect.
