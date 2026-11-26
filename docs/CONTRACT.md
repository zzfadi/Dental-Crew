# Contract

## Input: `test-data/manifest.json`
A JSON array of entries:

| field | type | note |
|---|---|---|
| path | string | relative to `test-data/` (not the repo root) |
| type | `xray` \| `photo` \| `result` \| `note` \| `annotation` \| `fixture` | `result` = lab/test result, `note` = dentist note, `annotation` = ground-truth JSON (e.g. DenPAR), `fixture` = test practice and test fixtures under `practice/` |
| source_url | string | where it came from |
| license | string | SPDX id, e.g. `CC0-1.0`, `CC-BY-4.0` |
| author | string | optional credit for CC-BY items |
| synthetic | boolean | true if generated |
| labels | string | optional free-text ground-truth note (e.g. `caries`) |

## Output: one analysis result (JSON Schema, draft 2020-12)
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["image_path", "image_type", "findings", "notes_considered", "follow_ups", "disclaimer"],
  "additionalProperties": false,
  "properties": {
    "image_path": {"type": "string"},
    "image_type": {"enum": ["xray", "photo"]},
    "findings": {"type": "array", "items": {
      "type": "object",
      "required": ["tooth", "finding", "confidence", "location_note"],
      "additionalProperties": false,
      "properties": {
        "tooth": {"type": ["string", "null"], "pattern": "^([1-4][1-8]|[5-8][1-5])$", "description": "FDI number; null if not tooth-specific"},
        "tooth_universal": {"type": ["string", "null"], "pattern": "^([1-9]|[12][0-9]|3[0-2]|[A-T])$", "description": "optional US Universal number for the same tooth; null when tooth is null"},
        "finding": {"type": "string"},
        "confidence": {"enum": ["low", "medium", "high"]},
        "location_note": {"type": "string"}
      }}},
    "notes_considered": {"type": "array", "items": {"type": "string"}, "description": "paths of notes/results read"},
    "follow_ups": {"type": "array", "items": {"type": "string"}},
    "disclaimer": {"const": "For dentist review only. Not a diagnosis. Not medical advice."}
  }
}
```

`tooth_universal` is optional: the US Universal number for the same tooth as `tooth` (table in `dental-crew/skills/dental-image-analysis/references/fdi.md`), or `null` when `tooth` is `null`. `tooth` (FDI) stays required.

Every output ends with the line: `For dentist review only. Not a diagnosis. Not medical advice.`
Wording: "findings for dentist review", never "diagnosis". Halloween/fun content is never mixed into this output.

## App routes (0.4)

Base `/api/apps/dental-crew`. Design: `docs/design/V0.4-SPEC.md` sections 1, 4, 5 and 8. `docs/API.md` now only points here.

| method | path | note |
|---|---|---|
| GET | `/health` | `ok, synthetic, test_data_root_set, test_data_root_ok, jobs_ok` bool; `store_version, runs_active` int; `fixture_schema` str; `seeded_at, degraded` str or null; 0.4.5: `pillow_ok` bool, `pillow_error` str or null, `agent_backends` str list (`kas`, `kiro`) |
| GET | `/practice` | |
| GET | `/huddle` | `?date=` |
| GET | `/counts` | |
| GET | `/patients` | `?q=&provider_id=&has_alert=` |
| GET | `/patients/{patient_id}` | |
| GET | `/credits` | 409 `test_data_root_unset` while unset |
| POST | `/patients/{patient_id}/notes` | |
| POST | `/patients/{patient_id}/images` | |
| GET | `/appointments` | |
| PATCH | `/appointments/{appointment_id}` | |
| GET | `/treatment-plans` | `?patient_id=` |
| GET | `/images/{image_id}` | |
| GET | `/images/{image_id}/file` | the raw image bytes (`image/jpeg` or `image/png`, `no-store`); the page reads them with `api.raw()` into a blob URL. 413 `too_large` over 15 MB |
| GET | `/images/{image_id}/analyses` | |
| POST | `/findings/{finding_id}/accept` | dentist |
| POST | `/findings/{finding_id}/reject` | dentist |
| POST | `/runs` | body below; 202 `{run}` |
| GET | `/runs` | `?limit=` (1-100, default 20) `&patient_id=&state=` -> `{runs}` newest first |
| GET | `/runs/{run_id}` | `{run}` |
| POST | `/runs/{run_id}/cancel` | `{user_id}`; 409 `conflict` when the run is done |
| POST | `/file-read` | file menu "Read X-ray": `{item_id, surface, path, kind}` -> `{message, url:"/apps/dental-crew#/imaging/<image_id>"}` |
| GET | `/debug/runs` | owner only (`ctx.require_owner`); `?limit=` -> `{runs:[run + job_status]}` |
| GET | `/debug/runs/{run_id}` | owner only -> `{run (+ job_status), reply, prompt}`, scrubbed text |
| POST | `/file-import` | owner only (operation `import`); file menu "Import into Dental" on a folder: `{item_id, surface, path, kind:"dir"}` -> 202 `{import, message}`; starts a `folder_scan` job that counts files by type (names only) |
| GET | `/imports` | owner only -> `{imports}`, newest 20 |
| POST | `/debug/prune-backups` | owner only; `{keep}` 0-10, default 1 -> `{removed, kept}`; deletes older `data/backups/pre-0.4-*` folders |
| POST | `/debug/load-test-practice` | owner only; loads `<test-data folder>/practice/practice.json` into an empty store -> `{ok, patients, images}`; 409 `conflict` (`details.state: has_patients`) when the store holds patients; 409 `test_data_root_unset`; 400 `bad_request` when the practice files fail the folder check |
| POST | `/notes/{note_id}/accept` | |
| POST | `/notes/{note_id}/reject` | |
| GET | `/claims` | |
| GET | `/claims/{claim_id}` | |
| POST | `/claims` | |
| POST | `/claims/{claim_id}/accept` | dentist |
| POST | `/claims/{claim_id}/reject` | dentist |
| PATCH | `/claims/{claim_id}` | 409 `not_accepted` until a dentist accepts the packet |
| GET | `/messages` | |
| PATCH | `/messages/{message_id}` | |
| POST | `/messages/{message_id}/accept` | |
| POST | `/messages/{message_id}/reject` | |
| GET | `/halloween` | |
| POST | `/halloween/portraits` | Start a consented portrait job. |
| GET | `/halloween/{item_id}/portrait` | Read the finished JPEG as a data URL. 404 `portrait_expired` once the 30-day sweep removed the run and its print. |
| POST | `/halloween/{item_id}/accept` | |
| POST | `/halloween/{item_id}/reject` | |

Removed in 0.4: `GET/PUT /settings`, `GET/PUT /context` and `POST /admin/reseed`. Settings are the gateway's own `GET/PUT /api/apps/dental-crew/config` (owner-only PUT, no schema check). It reads and writes `data/config.json` and answers `{}` when nothing is saved. The backend reads that file on every use and re-runs the test-data folder check, so a bad value answers 409 `test_data_root_unset`. On the first 0.4 start, `test_data_root` is copied from the 0.3 `settings` key when `config.json` lacks it.

### POST /runs body

`{user_id, action, patient_id, provider_notice_ack: true}` plus:

| action | fields | runner | saves |
|---|---|---|---|
| `analyze_image` | `image_id`, `question?` | `agent:dental-image-reader` | analysis + findings, draft |
| `halloween` | `image_id` (photo), `compare_image_id` (X-ray) | `agent:pumpkin-artist` | Halloween card, draft |
| `draft_claim_packet` | `claim_id` | `agent:dental-claim-writer` | claim packet, draft |
| `draft_note` | `image_id` | `agent:dental-quick-writer` | chart note, draft |
| `draft_post_op` | `message_id` | `agent:dental-quick-writer` | message, draft |
| `ask` | `question` (required, 500 chars, plain words) | `agent:dental-quick-writer` | `run.output = {kind:"answer", text}` only |

Every reply ends with one fenced `json` block. The backend parses the last one and runs the 0.3.4 checks on it. Nothing an AI writes is final: a person accepts each draft.

### Errors

Every error body is `{"error": "<plain sentence>", "code": "<code>", "details"?: {...}}` (the shape 0.3.4 used and the UI reads).

| status | codes |
|---|---|
| 400 | `bad_request`, `missing_field`, `notice_not_acknowledged`, `too_long`, `question_refused` (a question `ctx.untrusted.flagged()` catches), `image_not_patient`, `item_not_patient`, `item_not_planned`, `not_in_manifest`, `bad_type`, `bad_image`, `outside_test_data`, `unknown_user`, `not_a_folder` (`/file-import` with a file, relative or bad path) |
| 403 | `role_not_allowed` (a demo role rule, not access control), `consent_required`, `owner_only` (the host's own response from `ctx.require_owner`: run start and cancel, every accept and reject, `PATCH /claims/{id}` and `PATCH /messages/{id}` (they move or change signed work), the booth routes, `/file-read` and the debug routes) |
| 404 | `not_found`, `file_missing`, `portrait_expired` (the 30-day sweep took the print), `folder_missing` (`/file-import` path is not a folder, or a symlink) |
| 409 | `run_in_progress` (`details.run_id`), `conflict`, `no_analysis`, `findings_pending`, `test_data_root_unset`, `already_attached`, `not_accepted` |
| 413 | `too_large` |
| 503 | `pillow_missing` (booth upload or render on a gateway without Pillow), `jobs_off` (`/file-import` with no `ctx.job`) |

The folder check's own codes (`not_absolute`, `not_test_data`, `no_manifest`, `bad_manifest`) no longer reach HTTP: the gateway stores the folder unchecked, and a bad one answers 409 `test_data_root_unset` on use.

### Run record v2

Key `runs` in `data/kv/runs.json`, id -> record: `v: 2, id "R-<12 hex>", action, state, patient_id, image_id|null, target{claim_id, message_id, compare_image_id}, question|null, created_by, created_at, started_at, finished_at, job_id|null, runner, model|null, session_key|null, provider_notice_ack, output|null, error{code, message}|null, reply_excerpt|null`.

- `state`: `queued, running, saving, succeeded, failed, cancelled`.
- `error.code`: `timeout, no_output, invalid_output, turn_refused, agent_refused, agent_error, gateway_restart, interrupted, cancelled_by_user, skill_unreadable, save_failed` (0.4.5: the AI replied but a step after the turn threw). A failed run fails its host job with the same code.
- `output.kind`: `analysis, note, message, claim_packet, halloween` (with `id`), or `answer` (with `text`).
- `job_status` (debug only): `queued, starting, running, done, failed, cancelled, interrupted`, or null.
- `model` (0.4.5) is the model the run's agent file pins (null for `auto`), unless the turn reports one itself. `agent` is the agent name (`dental-image-reader`, `dental-claim-writer`, `dental-quick-writer`, `pumpkin-artist`).
- 0.4.5 cost fields, null on older runs: `timing{queued_ms, turn_ms, save_ms, total_ms}`, `size{message_chars, result_chars}`, `error_class` (exception class name), `scrub{credentials_removed, urls_removed}`, `repaired: true` when one repair turn fixed a missing or bad json block.
- Every end writes one `run_end` audit row. A succeeded or failed run (not cancelled or interrupted) also pushes one bell note on channel `runs` (`POST /api/notifications/push` to the gateway's loopback origin with the app token), best effort.
- Run folders `data/runs/<id>/` go with their record; the 30-day sweep removes both.
- One live run per target and action (per patient for `ask`); at most 2 run at once.
- A run live at gateway start becomes `failed/interrupted`.

### Empty start and test data (0.4)

The app ships no data: a fresh store has no patients, visits, claims, messages, drafts, runs or Halloween cards, and `/practice` answers no people. The first 0.4 start on an older install moves `data/kv/`, `data/runs/` and `data/inbox/` into `data/backups/pre-0.4-<time>/` and starts empty; `data/config.json` stays (a 0.3 `settings` folder is copied into it first). `meta.store_version` is 2.

Every test source lives in the repo's `test-data/`, listed in `test-data/manifest.json`. Entry type `fixture` marks `practice/`: the fake practice (`practice/practice.json`), its saved AI reads (`practice/batch/`), claim packet and Halloween samples, the UI mock images and backend test fixtures. Tests, the harness and `POST /debug/load-test-practice` load from there.

### Pumpkin Parlour (0.4.3)

The Halloween booth posts to `/halloween/portraits` using the app SDK. Send a `multipart/form-data` body through `api.raw()`: `face` as a raw JPEG part, `look` as one of Lantern keeper, Moonlit phantom or Midnight familiar, the current `user_id`, and `consent` and `provider_notice_ack` as `true`. An optional reference is either a raw JPEG `xray` part or a consenting `patient_id` and that patient's `xray_image_id`. Each image part is capped at 1,500,000 bytes (413 `too_large`); an unknown part or a non-form body is 400 `bad_request`. The host's owner check runs first, then the dentist/hygienist role in a populated practice.

The response is 202 with the existing run shape and a `portrait` object. The registered Halloween job calls `ctx.turns.run` with the manifest-owned `pumpkin-artist` agent. Its `halloween-content` skill returns a face-specific paint and lighting design, or a refusal when a face or file is unreadable. The app renders that design on the original photograph. Model errors produce failed runs. The run stores no input pixels in KV. Temporary input JPEGs are stripped of metadata and removed on completion, cancellation, failure or startup recovery.

A successful run links to a Halloween draft marked `portrait: true`. `GET /halloween/{item_id}/portrait` returns the raw JPEG (`image/jpeg`, `no-store`). Keeping or discarding uses the existing decision routes. Discarding removes the print. Old illustrated cards remain readable.
