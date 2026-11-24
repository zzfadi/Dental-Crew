# dental-crew API (v2)

Status: frozen at the end of UI v2 step 1 (2026-11-22), then updated by the integrator (round 3) to match the code at `dental-crew/backend/` and `dental-crew/ui/src/`. Any change goes through the integrator.

## What changed since the frozen draft

Sources: `dental-crew/reports/backend/BACKEND-CHECK.md` "API changes for the integrator" (B1-B17), `dental-crew/reports/ui/UI-V2-CHECK.md` "API issues" (U1-U7), `docs/reviews/build-review-r2.md` (R1-R14). The error shape `{error, code, details?}` is unchanged.

| # | change | where |
|---|---|---|
| R8 (was B1) | Session key is `dental-crew-<run_id>`: a fresh agent session per run. Still one live run per (target, action). Every prompt ends "Use only this run id (...)". | §1.4, §2 rules 2 and 7, §7 |
| B2 | `expect.json` also holds `image_path` for `analyze_image`. | §2 rule 3 |
| B3 | MCP refusal codes add `banned_word`, `missing_required_text`, `write_failed`. | §4 |
| B4, R6 | "trick or treat" (and "trick-or-treating") is allowed; `treat` alone is still banned. | §4 |
| B5 | The `halloween` prompt asks for `footer`. | §7 |
| B6 | Run has `question`; cancelled runs set `error.code = cancelled_by_user`. | §1.4 |
| B7 | `reply_excerpt = ctx.scrub.outbound(reply[:400]).text`; may run a little past 400 after redaction. | §1.4 |
| B8, U6 | `/counts` and `stats.ai_drafts` examples are shapes only; values come from the seed rules (fixture: `findings_draft` 47). | §3.2 |
| B9 | Message drafts: counts use `status == draft`; accept/reject need a non-empty body (`409 conflict`). | §3.9 |
| B10 | Note `title` ≤ 200 (`too_long`); `admin` notes any role, `clinical`/`plan` hygienist or dentist. | §6 |
| B11 | `draft_claim_packet` and `draft_post_op` give `400 item_not_patient` / `409 conflict` when the target is another patient's. | §3.6 |
| B12 | A 403 on `POST /runs` is not audited; accept/reject always are, denials as `outcome: denied`. | §3.6 |
| B13 | Halloween accept/reject return `{"item": HalloweenItem}`. | §3.10 |
| R12 | Halloween keep/discard need `hygienist` or `dentist` (`403 role_not_allowed`). | §3.10, §6 |
| B14 | `/admin/reseed` gives `409 conflict` (`details.state: runs_active`) while a run is live. | §3.11 |
| B15, R4 | `/health` has `degraded` (string or null); `ok` is false when not seeded or degraded. The UI shows a banner when `ok` is false. | §3.1 |
| B16 | `mcpServers.store.args` is `["backend/mcp_server.py"]` (anchored to the app root by the gateway). | §4 |
| B17 | Route shape rules, and the gateway's own `404 {"error": "not found"}` for unknown paths. | §0 |
| R1, U2, U7 | A claim with no `analysis_id` uses the current analysis of each of the patient's images. `GET /claims/{id}` returns `drafts_pending`. `POST /claims` `analysis_id` is optional. | §3.6, §3.8 |
| R9 | A failed run also writes `data/runs/{run_id}/done`, so a late save is refused (`run_closed`). | §2 rule 4 |
| R14 | `409 test_data_root_unset` says to set the folder in About → Settings. | §0 |
| R2 | The UI uses the mock adapter only with `?mock=1`. A 404 on `/health` shows "The Dental backend did not answer". | §8 |
| U1 | `docs/FACT-LABEL.md` line "It is a demo. It is not a diagnosis tool." stays as the owner wrote it; the UI harness allowlists it. | (UI harness) |
| U3 | A `draft_post_op` run sets `status` (stays `draft`), `draft_from: "agent"`, `run_id`, and also `state: "draft"`. The UI reads `status` and `draft_from`. | §3.9 |
| U4 | There is no `GET /messages/{id}`; read `/messages` and pick one. | §3.9 |
| U5 | `GET /halloween` gives only `consent_patients` ids; get the name and "OK recorded by" from `GET /patients/{id}`. | §3.10 |
| X1 | `/huddle` `needs_you` `ai_draft` rows add `patient_name`, `image_type`, `taken_on`, and list only patients seen that day (same rule as `stats.ai_drafts`). | §3.2 |
| R3-2 | `mcpServers.store` has no `autoApprove`. Each save waits for the owner's tool approval (dashboard prompt, or Slack DM); unanswered prompts are refused after 180 s, and the run then ends `no_output`. | §4 |
| R3-5, R3-6, R3-8 | One root check (`App.resolve_test_file`) for images, notes and plan files, in routes and prompts. `PUT /settings` takes only a real `test-data` folder with a valid manifest (`not_test_data`, `bad_manifest`). `uploads_enabled` is gone. `POST /runs` gives `400 outside_test_data` when a paired note or plan file is outside the root. | §3.1, §3.3, §3.6 |
| R3-break | `question` must be one line with no file paths, and is quoted in the prompt, so it cannot add an "Image:" or "Notes:" line. | §3.6, §7 |
| D-WIRE | 0.3.0. `GET /credits` (new): `{"credits": [{author, license, license_url, source_url, images}], "note"}`, 409 `test_data_root_unset` while unset. `GET /images/{id}` adds `license_url` (fixed map) and `view_label` ("Panoramic X-ray", "Periapical X-ray", "Intraoral X-ray (view not given)", "Intraoral photo"); `source_url` is null unless a plain https URL. `GET /patients/{id}` adds `files`: synthetic notes and results whose manifest label ends `patient: <id>`. On start, an additive migration (fixture hash) adds new patients and new images only, after one copy of `data/kv` to `data/backups/pre-migrate-<hash>/`; key `migrations` records it. | §3.1, §3.3, §3.5, §5 |
| R3H | Question rule: the agent-folder word rule is gone; `’` maps to `'`; `%` after a digit, `&` between spaces and `+` are allowed. While the test-data folder is unset or fails `check_root`, the UI disables every AI button and shows a note on every image spot (`/health` `test_data_root_ok`). | §3.6 |
| R3-7 | `save_analysis` caps every string at 1 000 characters, every list at 40 items and the result at 64 KB (`too_long`), and refuses a CDT-like code in any string (`cdt_code_found`). `save_halloween` checks every text field and the SVG for CDT-like codes. | §4 |
| X2 | Finding has `seeded` (bool): true when the demo seed accepted it; a person's accept or reject sets it false. New seed rule 6: fixture `seed_review` accepts every seeded finding outside `keep_draft_image_ids` by `decided_by` at `decided_at`. Fixture result: 4 draft findings (IMG-014), `findings_draft` 4, `stats.ai_drafts` 4. | §1.3, §5 |

Spec: `docs/design/UI-V2-SPEC.md`. Analysis result schema: `docs/CONTRACT.md` (used here unchanged). Seed data: `dental-crew/fixtures/practice.json`.

## 0. Conventions

- **Base path:** `/api/apps/dental-crew`. Every path below is relative to it. These are in-process routes: `app.json` `backend.hooks.routes` = `backend.routes:register_routes` (see kiro.dev/docs/crew/apps/manifest, "hooks"; code: `kiro_crew/apps/route_registry.py`, which mounts `/api/apps/{app_name}/{path}` and calls `handler(request, ctx)`).
- **Client:** the UI calls these only through `useAppApi()` (`get`, `post`, `put`, `patch`, `del`). `permissions.api` must list `/api/apps/dental-crew` and `/api/apps/dental-crew/*`.
- **Body:** JSON, UTF-8. Request bodies must be objects. Unknown request fields are ignored.
- **Times:** ISO 8601 with offset, practice time zone `America/Los_Angeles` (example `2026-11-23T08:00:00-08:00`). Dates are `YYYY-MM-DD`.
- **IDs:** strings. Fixture IDs keep their form (`P-001`, `IMG-001`, `A-001`, `TP-001`, `TPI-001`, `CL-001`, `M-001`, `H-001`, `N-001`). New IDs: `AN-<8 hex>` analysis, `F-<8 hex>` finding, `R-<12 hex>` run, `N-<8 hex>` note, `CL-<8 hex>` claim, `M-<8 hex>` message, `H-<8 hex>` Halloween item.
- **Acting user:** every write that records a person takes `user_id` (a `providers[].id` or `staff[].id`). There is no login in v2; the UI keeps the chosen user in its header ("You are: Dr. Ada Molar"). Unknown `user_id` → `400 unknown_user`.
- **Errors:** every non-2xx body is
  ```json
  {"error": "Plain sentence for the reader.", "code": "snake_case_code", "details": {}}
  ```
  `details` is optional. Shared codes:

  | status | code | when |
  |---|---|---|
  | 400 | `bad_request` | body not JSON or not an object, or a field has the wrong type |
  | 400 | `missing_field` | a required field is absent; `details.field` names it |
  | 400 | `unknown_user` | `user_id` is not a provider or staff id |
  | 403 | `role_not_allowed` | the user's role may not do this (table in §6) |
  | 404 | `not_found` | the id in the path does not exist; `details.kind` names the resource |
  | 409 | `conflict` | the item is not in a state that allows this; `details.state` is the current state |
  | 409 | `test_data_root_unset` | an image file is needed and `settings.test_data_root` is empty. Message: "The test-data folder is not set. Set it in About, under Settings, then try again." |
  | 502 | `app_route_failed` | a handler raised; produced by the gateway, not the app |

- **Route shape (gateway rules):** `register_routes(ctx)` is called sync and returns a `list` of objects with attributes `method`, `path`, `handler` (not dict keys; `kiro_crew/apps/route_registry.py:43-66, :189, :200`). `handler` is `async (request, ctx)`. Path params come from `request.match_info`. An unknown path, or every path when the routes did not load, gets the gateway's own `404 {"error": "not found"}`, which is not the shared shape (`route_registry.py:368`).
- **SYNTHETIC:** every response for a GET of practice data includes `"synthetic": true` at the top level. The UI shows the SYNTHETIC banner on every screen whatever this says (spec §7); the field is for the reviewer.

## 1. Shapes

Fixture shapes are exactly the objects in `dental-crew/fixtures/practice.json`. The names below refer to them.

| name | fixture location | notes |
|---|---|---|
| `Practice` | `practice` | plus top-level `today`, `week`, `notice` |
| `Provider` | `providers[]` | `role`: `dentist` \| `hygienist` |
| `Staff` | `staff[]` | `role`: `front_desk` \| `office_manager` |
| `Chair` | `chairs[]` | `kind`: `operatory` \| `hygiene` |
| `Patient` | `patients[]` | always `synthetic: true` |
| `Image` | `patients[].images[]`, `unassigned_images[]` | `path` is repo-relative (`test-data/...`) |
| `Note` | `patients[].notes[]` | either `path` (file) or `text`; API adds `state` |
| `PerioChart` | `patients[].perio_chart` | `rows[]`: `tooth`, `tooth_universal`, 6 sites `MB B DB ML L DL` in mm, `bleeding_on_probing[]`, `recession_mm`, `mobility` |
| `Condition` | `patients[].conditions[]` | `status`: `healthy` \| `watch` \| `treat` \| `done`; `source`: `plan` \| `ai_draft` \| `ai_accepted` \| `staff` |
| `Appointment` | `appointments[]` | `status`: `scheduled` \| `unconfirmed` \| `confirmed` \| `checked_in` \| `in_chair` \| `done` \| `cancelled` \| `no_show`; `kind`: `exam` \| `hygiene` \| `perio` \| `restorative` \| `surgery` \| `consult` \| `post_op` |
| `TreatmentPlan` | `treatment_plans[]` | `phases[].items[]` with `plan_wording`, `plain_language`, `status` (`planned` \| `scheduled` \| `done` \| `existing`), `estimate` `{fee, insurance, patient}` or `null`. **No CDT code field exists. None may be added.** |
| `Claim` | `claims[]` | `status`: `draft` \| `ready` \| `sent` \| `needs_info` \| `paid` \| `denied` |
| `Message` | `messages[]` | `kind`: `recall` \| `confirm` \| `post_op`; `status`: `draft` \| `to_send` \| `sent` \| `replied`; `channel`: `sms` \| `email` |
| `HalloweenItem` | `halloween[]` | see §3.10 |

Tooth fields everywhere: `tooth` is the FDI number (string, or `null`), `tooth_universal` the US Universal number (string, or `null`). The UI shows Universal first, FDI second: `#19 (FDI 36)`.

### 1.1 AnalysisResult

Exactly the output schema in `docs/CONTRACT.md` (draft 2020-12, `additionalProperties: false`). Not repeated here so it cannot drift. The backend validates every saved result against that schema; a result that fails is refused (§4, `save_analysis`).

### 1.2 Analysis (store record wrapping one AnalysisResult)

```json
{
  "id": "AN-1a2b3c4d",
  "image_id": "IMG-001",
  "patient_id": "P-001",
  "source": "batch_seed",
  "run_id": null,
  "created_at": "2026-11-22T12:00:00-08:00",
  "result": { "...": "AnalysisResult, byte-for-byte as saved" },
  "finding_ids": ["F-00000001", "F-00000002"],
  "review": "pending"
}
```

- `patient_id` is `null` for an image from the fixture `unassigned_images`.
- `source`: `batch_seed` (from a fixture `result_path` at seed time) or `run` (from a live run).
- `review` is derived: `pending` while any finding is `draft`; `done` when none is.
- One image may have many analyses. The newest is "current". Older ones stay readable.

### 1.3 Finding (store record for one `result.findings[i]`)

```json
{
  "id": "F-00000001",
  "analysis_id": "AN-1a2b3c4d",
  "image_id": "IMG-001",
  "patient_id": "P-001",
  "index": 0,
  "tooth": "18",
  "tooth_universal": "1",
  "finding": "Third molar high in position, crown tilted",
  "confidence": "medium",
  "location_note": "Upper right posterior",
  "state": "draft",
  "decided_by": null,
  "decided_at": null,
  "reject_reason": null
}
```

- The five clinical fields are copied from `result.findings[index]` and never edited. The AnalysisResult itself is never rewritten.
- `state`: `draft` → `accepted` or `rejected`. A decision can be changed by a dentist (same routes); the last decision wins and the previous one is kept in `history[]` (`{state, by, at, reason}`), which is present only after a change.
- `tooth_universal` is `null` when the result omits it.

### 1.4 Run

```json
{
  "id": "R-0123456789ab",
  "action": "analyze_image",
  "state": "running",
  "patient_id": "P-001",
  "image_id": "IMG-001",
  "target": {"claim_id": null, "message_id": null, "compare_image_id": null},
  "created_by": "prov-1",
  "created_at": "2026-11-23T08:10:00-08:00",
  "started_at": "2026-11-23T08:10:01-08:00",
  "finished_at": null,
  "session_key": "dental-crew-R-0123456789ab",
  "agent": "dental-crew--dental-analyst",
  "provider_notice_ack": true,
  "output": null,
  "error": null,
  "reply_excerpt": null,
  "question": null
}
```

- `action`: `analyze_image` \| `draft_claim_packet` \| `draft_note` \| `draft_post_op` \| `halloween`.
- `state`: see §2.
- `output` when `succeeded`: `{"kind": "analysis" | "claim_packet" | "note" | "message" | "halloween", "id": "<id>"}`.
- `error` when `failed`: `{"code": "<code>", "message": "<sentence>"}`. Codes: `timeout`, `no_output`, `invalid_output`, `turn_refused`, `agent_refused`, `agent_error`, `cancelled_by_user`, `gateway_restart`.
- `reply_excerpt`: `ctx.scrub.outbound(reply[:400]).text`. The cut is made before the scrub, so a redaction marker can push it a little past 400.
- `question`: the dentist's optional question for `analyze_image`, else `null`.
- A cancelled run has `error = {"code": "cancelled_by_user", "message": "You cancelled this run."}`.

## 2. Run lifecycle

```
POST /runs ──► queued ──► running ──► saving ──► succeeded
                 │           │           │
                 │           ├──────────►└──────► failed
                 └───────────┴──► cancelled (POST /runs/{id}/cancel)
```

| state | meaning | who moves it |
|---|---|---|
| `queued` | accepted, waiting for a free slot (max 2 runs at once) | backend |
| `running` | `ctx.turns.run(...)` is in flight | backend task |
| `saving` | the turn returned; backend is reading and checking `data/inbox/{run_id}.json` | backend task |
| `succeeded` | output stored as a **draft**; `output` is set | backend task |
| `failed` | `error` is set | backend task |
| `cancelled` | the user cancelled; any inbox file is discarded | `POST /runs/{id}/cancel` |

Rules:

1. `POST /runs` returns `202` at once with the Run in `queued` (or `running`). It never waits for the agent.
2. The backend runs each run in one `asyncio` task: `await ctx.turns.run(key, prompt, agent="dental-crew--dental-analyst", timeout_secs=300)`. Session key: `dental-crew-<run_id>` (rule from `kiro_crew/apps/agent_turn_sdk.py`: `<app>-<id>`, id of `[A-Za-z0-9._-]{1,400}`). Each run gets a fresh session, because `ctx.turns.run` keeps and appends to a session: a reused key would show a rerun the old run id and result. Every prompt also ends with the "Use only this run id" line of §7.
3. Before the turn, the backend writes `data/runs/{run_id}/expect.json` = `{"run_id", "action", "patient_id", "image_id", "created_at"}`, plus `image_path` for `analyze_image` (so the MCP server can refuse `image_mismatch` without reading `kv/`). The MCP server accepts a save only for a run id that has this file and no `done` marker (§4).
4. When the turn returns, state → `saving`. The backend reads `data/inbox/{run_id}.json`. Missing → `failed/no_output`. Fails the action's check → `failed/invalid_output` with the reason in `error.message`. Otherwise the output is stored as a draft, `data/runs/{run_id}/done` is written, state → `succeeded`. A run that ends `failed` or `cancelled` also gets the `done` marker, so a late save after a timeout is refused (`run_closed`).
5. `asyncio.TimeoutError` → `failed/timeout`. `TurnRefused` → `failed/turn_refused`. `AgentTurnRefused` → `failed/agent_refused`. Any other exception → `failed/agent_error`.
6. On backend startup (`on_startup`), any run in `queued`, `running` or `saving` becomes `failed/gateway_restart`.
7. Only one live run per `(claim_id or message_id or image_id, action)`, checked on the run records, not the session key. A second `POST /runs` for the same pair gets `409 run_in_progress` with `details.run_id`.
8. The UI polls `GET /runs/{id}` every 2 s for the first 30 s, then every 5 s, and stops on `succeeded`, `failed` or `cancelled`. Runs are kept for 30 days, then deleted on startup.

## 3. Routes

Table first, then each route.

| method | path | purpose |
|---|---|---|
| GET | `/health` | store and settings check |
| GET | `/practice` | practice, providers, staff, chairs, today, week |
| GET | `/settings` | read settings |
| PUT | `/settings` | change settings |
| GET | `/context` | current patient and image (for the Patient panel tab) |
| PUT | `/context` | set current patient and image |
| GET | `/huddle` | Today screen data |
| GET | `/counts` | badge counts |
| GET | `/patients` | list and search |
| GET | `/patients/{patient_id}` | full chart |
| POST | `/patients/{patient_id}/notes` | add a human note |
| POST | `/patients/{patient_id}/images` | attach an image by path |
| GET | `/appointments` | schedule |
| PATCH | `/appointments/{appointment_id}` | change status (mock front desk) |
| GET | `/treatment-plans` | plans for a patient |
| GET | `/credits` | image credits from manifest.json (d-wire) |
| GET | `/images/{image_id}` | image record + current analysis |
| GET | `/images/{image_id}/file` | image bytes as a data URL |
| GET | `/images/{image_id}/analyses` | all analyses with findings |
| POST | `/findings/{finding_id}/accept` | dentist accepts a finding |
| POST | `/findings/{finding_id}/reject` | dentist rejects a finding |
| POST | `/runs` | start an agent run |
| GET | `/runs` | list runs |
| GET | `/runs/{run_id}` | poll one run |
| POST | `/runs/{run_id}/cancel` | cancel a run |
| POST | `/notes/{note_id}/accept` | accept an AI note draft |
| POST | `/notes/{note_id}/reject` | reject an AI note draft |
| GET | `/claims` | claim list |
| GET | `/claims/{claim_id}` | one claim with packet text |
| POST | `/claims` | start a claim draft |
| POST | `/claims/{claim_id}/accept` | dentist accepts the packet |
| POST | `/claims/{claim_id}/reject` | dentist rejects the packet |
| PATCH | `/claims/{claim_id}` | mock status change after accept |
| GET | `/messages` | message list |
| PATCH | `/messages/{message_id}` | edit body, mock send |
| POST | `/messages/{message_id}/accept` | accept an AI message draft |
| POST | `/messages/{message_id}/reject` | reject an AI message draft |
| GET | `/halloween` | Halloween corner items |
| POST | `/halloween/{item_id}/accept` | keep a Halloween card |
| POST | `/halloween/{item_id}/reject` | discard a Halloween card |
| POST | `/admin/reseed` | reset the store from the fixture |

### 3.1 Health, practice, settings, context

**GET `/health`** → `200`
```json
{"ok": true, "store_version": 1, "seeded_at": "2026-11-22T12:00:00-08:00", "fixture_schema": "dental-crew/practice@1",
 "test_data_root_set": true, "test_data_root_ok": true, "runs_active": 0, "mcp_inbox_ok": true, "degraded": null}
```
`ok` is false when the store is not seeded or `degraded` is set. `degraded` is a reason string, for example when `ctx.data_dir` is not `<app root>/data` (the backend also calls `ctx.health.mark_degraded`). The UI shows a banner under the SYNTHETIC strip when `ok` is false.
`test_data_root_ok` is true when `<test_data_root>/manifest.json` exists. `mcp_inbox_ok` is true when `data/inbox/` is writable.

**GET `/practice`** → `200`
```json
{"synthetic": true, "notice": "SYNTHETIC PRACTICE. ...", "practice": {}, "today": "2026-11-23",
 "week": {"start": "2026-11-23", "end": "2026-11-27"}, "providers": [], "staff": [], "chairs": []}
```
Values are the fixture's. `today` is the fixture's `today` (the demo is pinned to that Monday), not the clock.

**GET `/settings`** → `200`
```json
{"test_data_root": "/Users/<you>/Developer/kiroween2026/test-data",
 "provider_notice_text": "Images and notes you send go to the model provider your Crew agent uses. They leave this machine."}
```
Default on first seed: `test_data_root` = `""`. `provider_notice_text` is fixed (read-only).

**PUT `/settings`** body (any subset)
```json
{"user_id": "staff-2", "test_data_root": "/abs/path/to/test-data"}
```
→ `200` with the full settings object.
The stored value is the real path (symlinks resolved, no trailing slash). Errors: `400 not_absolute` (does not start with `/`), `400 not_test_data` (the real path is not a folder named `test-data`), `400 no_manifest` (no `manifest.json` in it, or it is a symlink out of it), `400 bad_manifest` (not JSON, or not a non-empty list of `{path, type, source_url, license, synthetic, labels}` entries with relative paths, no `..`, and `type` in `xray|photo|result|note|annotation`), `403 role_not_allowed` (only `office_manager` or `dentist`). The root is checked again on every use; a stored root that no longer passes gives `409 test_data_root_unset`. v2 has no uploads setting and no binary upload route.

**GET `/context`** → `200` `{"patient_id": "P-001" | null, "image_id": "IMG-001" | null, "screen": "imaging" | null, "updated_at": "..."}`

**PUT `/context`** body `{"patient_id": "P-001", "image_id": "IMG-001", "screen": "imaging"}` (each may be `null`) → `200` same shape. `404 not_found` for an unknown id. Only the page writes this; the "Patient" panel tab reads it.

### 3.2 Today and counts

**GET `/huddle?date=YYYY-MM-DD`** (default: fixture `today`) → `200`
```json
{
  "synthetic": true,
  "date": "2026-11-23",
  "closed": false,
  "stats": {"appointments": 9, "unconfirmed": 2, "alerts": 7, "ai_drafts": 4, "claims_to_review": 1, "recalls_due": 2},
  "appointments": [
    {"appointment": {"...": "Appointment"}, "patient": {"id": "P-001", "name": "Morgan Molarson", "age": 36},
     "alerts": [{"kind": "allergy", "text": "Penicillin allergy (rash)", "severity": "high"}],
     "flags": ["unconfirmed", "new_image", "ai_draft", "plan_today", "recall_due"]}
  ],
  "needs_you": [
    {"kind": "ai_draft", "patient_id": "P-002", "image_id": "IMG-003", "count": 3},
    {"kind": "claim_draft", "claim_id": "CL-001"},
    {"kind": "message_draft", "message_id": "M-006"}
  ]
}
```
Derivation (the UI mock adapter must compute the same):
- `appointments`: that date, not `cancelled`, sorted by `start` then `chair_id`.
- `closed`: date is in `practice.closed_dates` or a Saturday or Sunday.
- `flags`: `unconfirmed` if status is `unconfirmed` or `scheduled`; `new_image` if the patient has an image with `taken_on` = date; `ai_draft` if the patient has any finding in `draft`; `plan_today` if the patient has a plan item with status `planned` or `scheduled`; `recall_due` if `recall_due` ≤ date.
- `stats.alerts`: count of alert entries over that day's appointments. `stats.ai_drafts`: findings in `draft` for patients seen that day. `claims_to_review`: claims with a packet in `draft`. `recalls_due`: messages `kind: recall`, `status: to_send`, `due` ≤ date.
- In the fixture every seeded finding starts as `draft`, except findings on conditions whose `source` is `ai_accepted`; see §5 seed rules.

**GET `/counts`** → `200` `{"findings_draft": 47, "claims_draft": 1, "messages_draft": 1, "runs_active": 0}`. The UI calls `useNavBadge()(findings_draft + claims_draft + messages_draft)`. The numbers in this section are examples of shape; values come from the seed rules (fixture: 47 draft findings, 42 on patients and 5 on the unassigned IMG-015; P-001 has 6 drafts and 1 accepted). `messages_draft` and `needs_you` count `status == draft`, whatever the body.

### 3.3 Patients

**GET `/patients?q=&provider_id=&has_alert=`** → `200`
```json
{"synthetic": true, "patients": [
  {"id": "P-001", "name": "Morgan Molarson", "preferred_name": "Morgan", "age": 36, "primary_provider_id": "prov-1",
   "alerts": 1, "next_appointment": {"id": "A-002", "start": "2026-11-23T08:00:00-08:00"}, "recall_due": "2027-05-09",
   "images": 1, "findings_draft": 7, "synthetic": true}
]}
```
`q` matches first name, last name, preferred name or id, case-insensitive substring. `has_alert=true` keeps patients with at least one alert. Sorted by last name.

**GET `/patients/{patient_id}`** → `200`
```json
{"synthetic": true, "patient": {"...": "Patient, as in the fixture, with notes[] each carrying state"},
 "treatment_plans": [{"...": "TreatmentPlan"}], "appointments": [{"...": "Appointment"}],
 "claims": [{"...": "Claim summary: id, status, carrier, updated_on"}],
 "images": [{"image": {"...": "Image"}, "current_analysis_id": "AN-...", "findings_draft": 7}]}
```
`404 not_found`.

**POST `/patients/{patient_id}/notes`** body
```json
{"user_id": "prov-3", "kind": "clinical", "title": "Re-check", "text": "Gums calmer."}
```
`kind`: `clinical` \| `admin` \| `plan`. → `201` `{"note": {"id": "N-1a2b3c4d", "date": "2026-11-23", "author_id": "prov-3", "kind": "clinical", "title": "Re-check", "text": "Gums calmer.", "state": "final", "source": "human"}}`. A human note is `final` at once. `400 missing_field` for `title` or `text`. Max 20 000 characters → `400 too_long`.

**POST `/patients/{patient_id}/images`** body
```json
{"user_id": "prov-1", "path": "test-data/xray/periapical/denpar_test_1000.jpg", "type": "xray", "taken_on": "2026-11-23"}
```
`path` is repo-relative under `test-data/`. → `201` `{"image": {"...": "Image", "demo_link": true, "result_path": null}}`.
Errors: `409 test_data_root_unset`; `400 outside_test_data` (resolved real path is not inside `test_data_root`; no exception); `404 file_missing`; `400 bad_type` (not `xray` or `photo`, or extension not `.jpg`, `.jpeg` or `.png`); `409 already_attached`.

### 3.4 Appointments and plans

**GET `/appointments?from=YYYY-MM-DD&to=YYYY-MM-DD&chair_id=&provider_id=&patient_id=`** (default: the fixture `week`) → `200`
```json
{"synthetic": true, "appointments": [{"...": "Appointment", "patient_name": "Morgan Molarson", "alerts": 1}]}
```
`to` is inclusive. Sorted by `start`.

**PATCH `/appointments/{appointment_id}`** body `{"user_id": "staff-1", "status": "checked_in"}` → `200` `{"appointment": {...}}`. Allowed moves: `scheduled|unconfirmed → confirmed|cancelled`, `confirmed → checked_in|cancelled|no_show`, `checked_in → in_chair`, `in_chair → done`. Other moves → `409 conflict`. Times and chairs are not editable in v2.

**GET `/treatment-plans?patient_id=P-001`** → `200` `{"synthetic": true, "treatment_plans": [TreatmentPlan], "estimate_note": "Synthetic numbers. Not a fee schedule. Not billing advice."}`. `400 missing_field` without `patient_id`. Read-only in v2.

### 3.5 Images and findings

**GET `/images/{image_id}`** → `200`
```json
{"image": {"...": "Image"}, "patient_id": "P-001", "license": "CC-BY-3.0", "author": "...", "source_url": "https://...",
 "current_analysis": {"...": "Analysis"} , "findings": [{"...": "Finding"}], "pair_note_paths": ["test-data/note/synthetic_treatment_plan_001.md"]}
```
`license`, `author`, `source_url` come from `test-data/manifest.json` (matched on `path` minus the `test-data/` prefix); `null` when not found or the root is unset. `current_analysis` and `findings` are `null` and `[]` when the image has no analysis. `pair_note_paths` comes from the fixture `pairs` only.

**GET `/images/{image_id}/file`** → `200`
```json
{"mime": "image/jpeg", "bytes": 482113, "data_url": "data:image/jpeg;base64,/9j/4AAQ..."}
```
JSON, not a raw stream, so `useAppApi` can fetch it with the host's auth. Max 15 MB → `413 too_large`. `409 test_data_root_unset`, `404 file_missing`, `400 outside_test_data` (symlink or `..` that leaves the root).

**GET `/images/{image_id}/analyses`** → `200` `{"analyses": [{"analysis": Analysis, "findings": [Finding]}]}`, newest first.

**POST `/findings/{finding_id}/accept`** body `{"user_id": "prov-1"}` → `200` `{"finding": Finding}` with `state: accepted`, `decided_by`, `decided_at` set.
**POST `/findings/{finding_id}/reject`** body `{"user_id": "prov-1", "reason": "Filling edge, not calculus"}` (`reason` optional, ≤ 500 chars) → `200` `{"finding": Finding}`.
Both: `403 role_not_allowed` unless the user's role is `dentist`. Accepting a finding with a tooth also writes or updates the patient condition for that tooth with `source: ai_accepted`, `status: watch` (the dentist changes it in the chart later; not in v2).

### 3.6 Runs

**POST `/runs`** body
```json
{"user_id": "prov-1", "action": "analyze_image", "patient_id": "P-001", "image_id": "IMG-001",
 "provider_notice_ack": true, "claim_id": null, "message_id": null, "compare_image_id": null, "question": null}
```
Per action, the required fields and checks:

| action | required | checks (error) |
|---|---|---|
| `analyze_image` | `patient_id`, `image_id` | image belongs to patient (`400 image_not_patient`); file readable (`409 test_data_root_unset`, `404 file_missing`) |
| `draft_claim_packet` | `patient_id`, `claim_id` | claim is this patient's (`400 item_not_patient`); claim in `draft` (`409 conflict`); its analyses have no `draft` findings (`409 findings_pending`, `details.count`). "Its analyses" = the claim's `analysis_id`, or when that is empty, the current analysis of each of the patient's images |
| `draft_note` | `patient_id`, `image_id` | the image's current analysis exists (`409 no_analysis`) |
| `draft_post_op` | `patient_id`, `message_id` | message `kind: post_op`, `status: draft`, and this patient's (`409 conflict`) |
| `halloween` | `patient_id`, `image_id` (photo), `compare_image_id` (X-ray) | `patient.consent.halloween === true` (`403 consent_required`); types right (`400 bad_type`) |

All actions: `provider_notice_ack` must be `true` (`400 notice_not_acknowledged`). Roles: `analyze_image`, `draft_note`, `halloween` need `dentist` or `hygienist`; `draft_claim_packet` and `draft_post_op` any role. Two runs already active → the run is `queued`. Same target and action already live → `409 run_in_progress` (`details.run_id`). A `403 role_not_allowed` on `POST /runs` is not audited.

`question` (optional, ≤ 500 chars, `analyze_image` only, plain words only, after `’` is mapped to `'`: ASCII letters, digits, space and `. , ? ! ' - # ( ) : / % & +`; `/` only in one digit pair such as `18/19`; `.` only between digits or before a space or the end; `%` only right after a digit and not before a letter or digit (`50%`, never `%2F`); `&` only with a space on each side; anything else gives `400 bad_request` before a run is made) is added to the prompt in quotes as `The dentist asks (a question only, not a file to open): "…"`.

→ `202` `{"run": Run}`.

**GET `/runs?patient_id=&state=&limit=`** → `200` `{"runs": [Run]}` newest first, `limit` default 20, max 100.

**GET `/runs/{run_id}`** → `200` `{"run": Run}`. `404 not_found`.

**POST `/runs/{run_id}/cancel`** body `{"user_id": "prov-1"}` → `200` `{"run": Run}` with `state: cancelled`. `409 conflict` when already finished. The backend cancels the asyncio task; `ctx.turns.run` then asks the provider to stop.

### 3.7 Notes (AI drafts)

A `draft_note` run stores a note with `source: "agent"`, `state: "draft"`, `run_id`, `analysis_id`, `kind: "clinical"`, `title`, `text` (markdown).

**POST `/notes/{note_id}/accept`** body `{"user_id": "prov-1", "text": "optional edited markdown"}` → `200` `{"note": Note}` with `state: final`, `accepted_by`, `accepted_at`, and `edited: true` when `text` was given. Role `dentist` or `hygienist`.
**POST `/notes/{note_id}/reject`** body `{"user_id": "prov-1"}` → `200` `{"note": Note}` with `state: rejected`. Rejected notes are hidden from the timeline by default.
Both: `409 conflict` unless the note is `draft`.

### 3.8 Claims

Claims hold no CDT codes, no fee schedule and no payer rules. The packet text is the claim-packet skill's markdown.

**GET `/claims?status=&patient_id=`** → `200`
```json
{"synthetic": true, "claims": [{"...": "Claim", "patient_name": "Morgan Molarson", "packet_state": "draft" | "accepted" | "rejected" | null}]}
```

**GET `/claims/{claim_id}`** → `200`
```json
{"claim": {"...": "Claim"}, "packet": {"state": "draft", "markdown": "# Claim packet ...", "run_id": "R-...", "created_at": "...",
 "accepted_by": null, "accepted_at": null}, "plan_items": [{"...": "plan item"}],
 "accepted_findings": [{"...": "Finding"}], "drafts_pending": 6, "fact_label": "Demo only. Not FDA-cleared. Not for clinical decisions."}
```
`accepted_findings` and `drafts_pending` come from the claim's analyses (the `analysis_id`, or when empty, the current analysis of each of the patient's images). The UI disables "Draft packet" while `drafts_pending > 0`. `packet` is `null` before any packet exists. For a fixture claim with `packet_path`, the seed loads that file's text as a `draft` packet.

**POST `/claims`** body `{"user_id": "staff-2", "patient_id": "P-001", "plan_item_ids": ["TPI-001"], "analysis_id": "AN-..."}` (`analysis_id` optional; the UI sends none, since no route links a plan item to an analysis) → `201` `{"claim": Claim}` in `draft`, no packet. Errors: `400 item_not_planned` (item status not `planned` or `scheduled`), `400 item_not_patient`, `404 not_found`.

**POST `/claims/{claim_id}/accept`** body `{"user_id": "prov-1"}` → `200` `{"claim": Claim}`: packet `state: accepted`, `accepted_by`, `accepted_at`; claim `status: ready`. Role `dentist` only. `409 conflict` if there is no draft packet.
**POST `/claims/{claim_id}/reject`** body `{"user_id": "prov-1", "reason": "..."}` → packet `state: rejected`; claim stays `draft`.

**PATCH `/claims/{claim_id}`** body `{"user_id": "staff-2", "status": "sent"}` → `200`. Allowed: `ready → sent`, `sent → paid|denied|needs_info`, `needs_info → sent`. Nothing is sent anywhere: this is a status label only (`permissions.network` is `false`). `409 not_accepted` for `draft → anything`.

### 3.9 Messages

**GET `/messages?kind=&status=&patient_id=`** → `200` `{"synthetic": true, "messages": [{"...": "Message", "patient_name": "..."}]}` sorted by `due`.

**PATCH `/messages/{message_id}`** body `{"user_id": "staff-1", "body": "...", "status": "sent"}` (either field) → `200`. `status` moves: `to_send → sent`, `draft → to_send` only after accept. "Sent" is a label; no SMS or email leaves the machine. Body ≤ 1 000 chars.

A `draft_post_op` run fills `body` and sets `draft_from: "agent"`, `run_id` and `state: "draft"` on that message; `status` stays `draft`. The UI reads `status === "draft"` plus `draft_from === "agent"`. There is no `GET /messages/{id}`: read `/messages` and pick one.
**POST `/messages/{message_id}/accept`** body `{"user_id": "prov-1", "body": "optional edit"}` → `status: to_send`, `accepted_by`, `accepted_at`. Role `dentist` or `hygienist`.
**POST `/messages/{message_id}/reject`** → body cleared, `status: draft`, `draft_from: null`.
Both: `409 conflict` unless `status` is `draft` and `body` is not empty.

### 3.10 Halloween corner

HalloweenItem:
```json
{"id": "H-001", "patient_id": "P-002", "photo_image_id": "IMG-003", "xray_image_id": "IMG-002",
 "status": "sample" | "draft" | "kept" | "discarded", "content_path": "dental-crew/reports/halloween/skeleton-smile.md",
 "svg_path": "dental-crew/reports/halloween/skeleton-smile.svg",
 "title": null, "caption": null, "poem": null, "costume": null, "svg": null, "run_id": null,
 "decided_by": null, "decided_at": null}
```
Fixture items are `sample` and point to files. Run items carry the text fields and `svg` inline, with paths `null`.

**GET `/halloween`** → `200` `{"items": [HalloweenItem], "consent_patients": ["P-002", "P-009"]}`. For `sample` items with paths, the backend fills `title`, `caption`, `poem`, `costume` and `svg` from the files (app-root relative: `dental-crew/` prefix stripped).
**POST `/halloween/{item_id}/accept`** → `status: kept`. **POST `/halloween/{item_id}/reject`** → `status: discarded`. Both take `{"user_id"}` and return `{"item": HalloweenItem}`. Role `hygienist` or `dentist` (`403 role_not_allowed`); both are audited (`halloween_keep`, `halloween_discard`). `consent_patients` holds ids only; the UI reads name and "OK recorded by" from `GET /patients/{id}`.

### 3.11 Admin

**POST `/admin/reseed`** body `{"user_id": "staff-2", "confirm": "RESEED"}` → `200` `{"ok": true, "backup": "data/backups/2026-11-23T08-00-00.tar"}`. Copies `data/kv/` to the backup, then rebuilds the store from the fixture. Settings are kept. Role `office_manager`. `400 confirm_required` without the exact word. `409 conflict` (`details.state: runs_active`) while a run is live.

## 4. MCP tool contract (writes only)

Server: `app.json` `mcpServers.store` = `{"command": "python3", "args": ["backend/mcp_server.py"], ...}`. The gateway swaps bare `python3` for a resolved interpreter and anchors the relative `.py` arg to the app root (`kiro_crew/apps/bridges_mcp.py:177-223`). It is registered as `dental-crew:store` (namespacing in `kiro_crew/apps/bridges_mcp.py`: `f"{app_name}:{server_name}"`). The agent `dental-analyst` lists `@dental-crew:store` in `tools`. The server runs over stdio, has no network, and writes only `data/inbox/{run_id}.json`. It never reads or writes `data/kv/`. Data dir = `<app root>/data` (the server resolves it from its own file path; the backend checks at startup that `ctx.data_dir` is the same folder and marks itself degraded if not). No tool is auto-approved: each save call waits for the owner's tool approval, like any app-started agent turn (`kiro_crew/apps/agent_turn_sdk.py`).

Every tool:
- takes `run_id` first; refuses unless `data/runs/{run_id}/expect.json` exists, its `action` matches the tool, and `data/runs/{run_id}/done` does not exist;
- writes atomically (temp file + rename) to `data/inbox/{run_id}.json` as `{"tool": "<name>", "saved_at": "...", "payload": {...}}`; a second call for the same run replaces the first;
- returns MCP text content with JSON; on refusal sets `isError: true` and returns `{"ok": false, "code": "...", "message": "..."}`.

| tool | action | args | checks | result |
|---|---|---|---|---|
| `save_analysis` | `analyze_image` | `run_id: string`, `result: object` (AnalysisResult) | `result` passes the `docs/CONTRACT.md` schema; `result.image_path` equals the run image's repo-relative path; every string ≤ 1 000 chars, every list ≤ 40 items, whole result ≤ 64 KB; no `/\bD\d{4}\b/` in any string | `{"ok": true, "run_id": "...", "findings": 7}` |
| `save_note_draft` | `draft_note`, `draft_post_op` | `run_id: string`, `title: string` (≤ 120), `markdown: string` (≤ 20 000 for a note, ≤ 1 000 for a post-op message) | no CDT-like code (`/\bD\d{4}\b/`); for `draft_note` the last line is `For dentist review only. Not a diagnosis. Not medical advice.` | `{"ok": true, "run_id": "...", "chars": 812}` |
| `save_claim_packet` | `draft_claim_packet` | `run_id: string`, `markdown: string` (≤ 40 000) | last line is exactly `For dentist review only. Not a diagnosis. Not billing advice.`; no `/\bD\d{4}\b/` except inside a line that ends `[plan, not checked]`; contains `X-rays go out unmarked` | `{"ok": true, "run_id": "...", "sections": 2}` |
| `save_halloween` | `halloween` | `run_id: string`, `title`, `caption`, `poem`, `costume` (strings, each ≤ 1 000), `svg: string` (≤ 60 000), `footer: string` | `footer` is exactly `Just for fun. Not dental advice.`; SVG root has `viewBox`; no `<script`, `on*=` attribute, `href`/`xlink:href` to anything but `#…`, `<foreignObject`, `<image`; no word from the banned list in `skills/halloween-content/references/style.md` (word-boundary match; the phrase "trick or treat" is removed before the check) | `{"ok": true, "run_id": "..."}` |

Refusal codes: `unknown_run`, `wrong_action`, `run_closed`, `schema_invalid` (with the first schema error), `image_mismatch`, `cdt_code_found`, `missing_last_line`, `missing_required_text` (claim packet lacks "X-rays go out unmarked"), `banned_word` (Halloween text), `svg_unsafe`, `too_long`, `write_failed` (OS error on the inbox write).

The backend re-runs the same checks when it reads the inbox file (step 4 of §2). The MCP check helps the agent fix its output in the same turn; the backend check is the one that counts.

`save_halloween` is a fourth tool beyond the three named in the plan (`save_analysis`, `save_note_draft`, `save_claim_packet`): the Halloween corner is a live run and needs a write path that never touches clinical records.

## 5. Store layout

All under the app data dir `~/.kiro/crew/apps/dental-crew/data/` (`ctx.data_dir`; `ctx.storage` keeps keys in `data/kv/<key>.json`, see `kiro_crew/apps/app_storage.py`). The backend is the only writer of `kv/`, behind one `asyncio.Lock`.

```
data/
  kv/
    meta.json          {"store_version": 1, "seeded_at", "fixture_schema", "fixture_sha256"}
    settings.json      {"test_data_root", "uploads_enabled"}
    context.json       {"patient_id", "image_id", "screen", "updated_at"}
    practice.json      fixture practice, providers, staff, chairs, today, week, pairs (read-only copy)
    patients.json      {"P-001": Patient, ...}   notes[] carry state; conditions updated on accept
    appointments.json  {"A-001": Appointment, ...}
    plans.json         {"TP-001": TreatmentPlan, ...}
    analyses.json      {"AN-...": Analysis, ...}
    findings.json      {"F-...": Finding, ...}
    claims.json        {"CL-001": Claim + packet, ...}
    messages.json      {"M-001": Message, ...}
    halloween.json     {"H-001": HalloweenItem, ...}
    runs.json          {"R-...": Run, ...}
  runs/{run_id}/expect.json, prompt.txt, done      written by the backend
  inbox/{run_id}.json                              written by the MCP server only
  backups/<timestamp>.tar                          written by /admin/reseed
```

Seed rules (first enable, or `/admin/reseed`):
1. Read `<app root>/fixtures/practice.json`. Refuse (health `degraded`) if `schema` is not `dental-crew/practice@1` or any patient lacks `synthetic: true`.
2. Copy fixture collections into their keys.
3. For each image with a `result_path`, read that JSON (app-root relative: strip `dental-crew/`), validate it against `docs/CONTRACT.md`, and store one Analysis with `source: batch_seed`. One Finding per `result.findings[i]`, `state: draft`.
4. For a patient condition with `source: ai_accepted`, mark the seeded findings for the same patient and same tooth (`tooth` equal, both may be `null` only when the condition says so) as `accepted` by the patient's `primary_provider_id` at `seeded_at`. This gives the demo a mix of drafts and accepted findings.
6. If the fixture has `seed_review`, every finding still `draft` whose image is not in `keep_draft_image_ids` becomes `accepted` by `decided_by` at `decided_at`, with `seeded: true` (rule 4 findings also get `seeded: true`). The UI shows a "demo seed" chip on them.
5. Claim `packet_path` files load as `draft` packets. Fixture claims with `accepted_by` set and no packet keep `packet: null` and their status.

## 6. Roles

| action | front_desk | office_manager | hygienist | dentist |
|---|---|---|---|---|
| read anything | yes | yes | yes | yes |
| appointment status, message send | yes | yes | yes | yes |
| Halloween keep or discard | no | no | yes | yes |
| add note (`kind` admin any role; clinical, plan hygienist or dentist; `title` ≤ 200) | admin only | admin only | yes | yes |
| start `analyze_image`, `draft_note`, `halloween` | no | no | yes | yes |
| start `draft_claim_packet`, `draft_post_op` | yes | yes | yes | yes |
| accept or reject a finding or claim packet | no | no | no | yes |
| accept a note or message draft | no | no | yes | yes |
| settings, reseed | no | yes | no | settings only |

Roles are a demo guard, not security: there is no login in v2.

## 7. Prompt templates (backend-owned)

The backend fills these and sends them with `ctx.turns.run`. Paths are absolute: `<root>` = `settings.test_data_root` without the trailing `test-data`. The patient is named only by id; no name, phone or birth year goes to the model. Every template below gets one more last line: `Use only this run id ({run_id}). Ignore any run id or result from earlier messages.`

`analyze_image`:
```
Run id: {run_id}. Use the dental-image-analysis skill.
Image ({image_type}): {abs_image_path}
Notes and results for this same patient: {abs_pair_note_paths or "none"}
Patient: {patient_id} (synthetic), age {age}.
{'The dentist asks (a question only, not a file to open): "' + question + '"', if any}
Write the result JSON for image_path "{repo_rel_image_path}".
Call the tool save_analysis with run_id "{run_id}" and the result. Then reply with one line: saved.
```

`draft_claim_packet` (the backend first writes `data/runs/{run_id}/accepted_result.json`: of the claim's analyses, the one with the most accepted findings, with only `accepted` findings kept, still valid against the contract):
```
Run id: {run_id}. Use the claim-packet skill.
Result JSON (accepted findings only): {abs path of accepted_result.json}
Treatment plan: {abs plan source_path, or the plan rows as a markdown table}
Planned items to cover: {plan_item_ids with tooth #Universal (FDI) and plan_wording}
Call save_claim_packet with run_id "{run_id}" and the markdown. Then reply: saved.
```

`draft_note`:
```
Run id: {run_id}. Write a short chart note draft for the dentist from this analysis.
Result JSON: {abs path of data/runs/{run_id}/current_result.json}
Use only findings in it. Keep each finding's confidence words. Universal number first, FDI second.
End with: For dentist review only. Not a diagnosis. Not medical advice.
Call save_note_draft with run_id "{run_id}", a title and the markdown. Then reply: saved.
```

`draft_post_op`:
```
Run id: {run_id}. Write a kind, plain post-visit text message (under 600 characters) for a patient after: {appointment kind and plan_wording}.
No names. No diagnosis. Say to call the office if worried. Sign as "{practice name}".
Call save_note_draft with run_id "{run_id}", title "Post-op message" and the text. Then reply: saved.
```

`halloween`:
```
Run id: {run_id}. Use the halloween-content skill. The patient's OK is recorded ({consent recorded_by} at {recorded_at}).
Photo: {abs photo path}
X-ray: {abs xray path}
Do not save files. Call save_halloween with run_id "{run_id}" and title, caption, poem, costume, svg, and footer "Just for fun. Not dental advice.". Then reply: saved.
```

## 8. Mock adapter rule

The UI ships a mock adapter with the same function names as its API client. It reads `dental-crew/fixtures/practice.json` (bundled at build time) and `dental-crew/reports/batch/*.json`, applies the seed rules of §5 in memory, and answers every GET in this file with the same shapes. Writes change memory only. `GET /images/{id}/file` in mock mode returns `{"mime", "bytes": null, "data_url": <Vite asset URL>}` from `import.meta.glob("../../../test-data/**/*.{jpg,jpeg,png}", {query: "?url", import: "default"})`; the UI treats `data_url` as an `<img src>` either way. `POST /runs` in mock mode returns a run that goes `queued → running → succeeded` over 3 s and outputs the batch result already on file (or, for claims, `reports/claims/sample-001.md`). The UI shows a "Mock data" chip when the adapter is active. The adapter is on only when the URL has `?mock=1`. Without it, a 404 on `GET /health` shows "The Dental backend did not answer" (the gateway answers 404 for every path when the routes did not load), so a broken backend never looks like real data. Extra mock flags: `&degraded=1` (health `ok: false`), `&pollfail=1` (the first run poll fails), `&unset=1` (`POST /runs` answers `409 test_data_root_unset`), `&runfail=<code>` (the run ends `failed` with that code). In mock mode, `&fail=<path>` (for example `&fail=/images/IMG-001/file`) makes that route return `500 {"error": "Forced failure for review.", "code": "mock_forced_failure"}`, and `&slow=1` adds a 2 s delay to every call, so the reviewer can see error and loading states.
