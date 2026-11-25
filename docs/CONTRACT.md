# Contract

## Input: `test-data/manifest.json`
A JSON array of entries:

| field | type | note |
|---|---|---|
| path | string | relative to `test-data/` (not the repo root) |
| type | `xray` \| `photo` \| `result` \| `note` \| `annotation` | `result` = lab/test result, `note` = dentist note, `annotation` = ground-truth JSON (e.g. DenPAR) |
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

Base `/api/apps/dental-crew`. Design: `docs/design/V0.4-SPEC.md` sections 1, 4, 5 and 8. `docs/API.md` still describes 0.3.4; where it differs, this file and the spec win.

| method | path | note |
|---|---|---|
| GET | `/health` | `ok, synthetic, test_data_root_set, test_data_root_ok, jobs_ok` bool; `store_version, runs_active` int; `fixture_schema` str; `seeded_at, degraded` str or null |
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
| GET | `/images/{image_id}/file` | 413 `too_large` over 15 MB |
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
| POST | `/halloween/{item_id}/accept` | |
| POST | `/halloween/{item_id}/reject` | |
| POST | `/admin/reseed` | `confirm: "RESEED"`, else 400 `confirm_required` |

Removed in 0.4: `GET/PUT /settings` and `GET/PUT /context`. Settings are the gateway's own `GET/PUT /api/apps/dental-crew/config` (owner-only PUT, no schema check). It reads and writes `data/config.json` and answers `{}` when nothing is saved. The backend reads that file on every use and re-runs the test-data folder check, so a bad value answers 409 `test_data_root_unset`. On the first 0.4 start, `test_data_root` is copied from the 0.3 `settings` key when `config.json` lacks it.

### POST /runs body

`{user_id, action, patient_id, provider_notice_ack: true}` plus:

| action | fields | runner | saves |
|---|---|---|---|
| `analyze_image` | `image_id`, `question?` | `agent:reader-vision` | analysis + findings, draft |
| `halloween` | `image_id` (photo), `compare_image_id` (X-ray) | `agent:reader-vision` | Halloween card, draft |
| `draft_claim_packet` | `claim_id` | `agent:reader-text` | claim packet, draft |
| `draft_note` | `image_id` | `oneshot` | chart note, draft |
| `draft_post_op` | `message_id` | `oneshot` | message, draft |
| `ask` | `question` (required, 500 chars, plain words) | `oneshot` | `run.output = {kind:"answer", text}` only |

Every reply ends with one fenced `json` block. The backend parses the last one and runs the 0.3.4 checks on it. Nothing an AI writes is final: a person accepts each draft.

### Errors

Every error body is `{"error": "<plain sentence>", "code": "<code>", "details"?: {...}}` (the shape 0.3.4 used and the UI reads).

| status | codes |
|---|---|
| 400 | `bad_request`, `missing_field`, `notice_not_acknowledged`, `too_long`, `image_not_patient`, `item_not_patient`, `item_not_planned`, `not_in_manifest`, `confirm_required`, `bad_type`, `outside_test_data`, `unknown_user` |
| 403 | `role_not_allowed`, `consent_required`, `owner_only` (debug routes; the host's own response) |
| 404 | `not_found`, `file_missing` |
| 409 | `run_in_progress` (`details.run_id`), `conflict`, `no_analysis`, `findings_pending`, `test_data_root_unset`, `already_attached`, `not_accepted` |
| 413 | `too_large` |

The folder check's own codes (`not_absolute`, `not_test_data`, `no_manifest`, `bad_manifest`) no longer reach HTTP: the gateway stores the folder unchecked, and a bad one answers 409 `test_data_root_unset` on use.

### Run record v2

Key `runs` in `data/kv/runs.json`, id -> record: `v: 2, id "R-<12 hex>", action, state, patient_id, image_id|null, target{claim_id, message_id, compare_image_id}, question|null, created_by, created_at, started_at, finished_at, job_id|null, runner, model|null, session_key|null, provider_notice_ack, output|null, error{code, message}|null, reply_excerpt|null`.

- `state`: `queued, running, saving, succeeded, failed, cancelled`.
- `error.code`: `timeout, no_output, invalid_output, turn_refused, agent_refused, agent_error, gateway_restart, interrupted, cancelled_by_user`.
- `output.kind`: `analysis, note, message, claim_packet, halloween` (with `id`), or `answer` (with `text`).
- `job_status` (debug only): `queued, starting, running, done, failed, cancelled, interrupted`, or null.
- `model` is null on Kiro Crew 0.13: `ctx.turns` returns plain text with no model.
- One live run per target and action (per patient for `ask`); at most 2 run at once.
- A run live at gateway start becomes `failed/interrupted`. 0.3 runs migrate once, after a copy of `data/kv/` to `data/backups/pre-runs-v2/`: `agent` becomes `runner: "agent:dental-analyst"`, and a live one becomes `failed/gateway_restart`.
