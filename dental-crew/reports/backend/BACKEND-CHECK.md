# Backend check (UI v2, spec §10 steps 2-8)

Date: 2026-11-22. Built and tested against a fake ctx. No live run: hooks load only from the installed copy, and only the owner can press Update (spec-review point 2). A later worker does the live check.

`K` = `/Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/lib/python3.12/site-packages/kiro_crew/apps`.

## Test command

Run from `dental-crew/`:

```
PYTHONDONTWRITEBYTECODE=1 /Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/bin/python3 -m unittest discover -s backend/tests -t .
```

This is the gateway's own Python 3.12.16 with aiohttp 3.14.5. The test harness imports `_route_fields` and `_compile_pattern` from `K/route_registry.py` and dispatches exactly like it (exact path first, then `{param}` pattern). Result: `Ran 20 tests ... OK`.

## Files

| file | job |
|---|---|
| `backend/routes.py` | `register_routes(ctx)`, all 40 routes, shared error shape |
| `backend/hooks.py` | `on_startup` (seed, data-dir check, restart sweep), `on_shutdown` (cancel run tasks) |
| `backend/core.py` | one App per data folder, roles, lookups, audit |
| `backend/store.py` | store over `ctx.storage`, one lock, seed, backup |
| `backend/engine.py` | run engine |
| `backend/prompts.py` | API §7 prompts |
| `backend/checks.py` | output checks shared by MCP and backend (stdlib, Python 3.9+) |
| `backend/mcp_server.py` | stdio MCP server, 4 tools |
| `backend/contract_schema.json` | copy of the `docs/CONTRACT.md` schema |
| `backend/tests/` | harness + 20 tests |

## Checks

| check | result | evidence |
|---|---|---|
| Every API §3 route exists | pass | `test_every_api_route_is_registered` parses the API.md §3 table (40 rows) and compares both ways |
| Every error uses the shared shape | pass | every handler goes through one wrapper in `routes.py` that turns `ApiError` into `{"error","code","details"?}`; `test_each_4xx_code_once` checks the keys on every case |
| A test hits each 4xx code once | pass | `test_each_4xx_code_once`: 24 codes: `bad_request missing_field unknown_user role_not_allowed not_found conflict not_absolute no_manifest too_long bad_type outside_test_data file_missing already_attached notice_not_acknowledged image_not_patient findings_pending consent_required item_not_planned item_not_patient not_accepted confirm_required no_analysis too_large(413) test_data_root_unset`; `run_in_progress` is in `test_cancel_and_in_progress` |
| Store: one writer, one lock, atomic writes | pass | only `Store.put` calls `ctx.storage.set`, and it raises when the lock is not held; `ctx.storage.set` is tmp + rename (`K/app_storage.py:231-254`); backup tar is written to `.tmp` then renamed |
| Seed: 11 patients, 23 appointments, 15 analyses | pass | `test_seed_counts`; seed checks schema `dental-crew/practice@1`, `synthetic: true`, and every batch result against the contract |
| Reseed with backup | pass | `test_reseed_with_backup_keeps_settings`: tar holds `kv/findings.json`, a rejected finding is back to `draft`, settings kept |
| Run: queued -> running -> saving -> succeeded | pass | `test_analyze_happy_path_states_key_excerpt` records every state written to `runs` |
| Run: timeout, no_output, both refusals, agent_error | pass | `test_timeout_no_output_refusals_error`; `test_real_exception_classes_map` uses the real `AgentTurnRefused` (`K/agent_turn_sdk.py:71`) and `TurnRefused` (`kiro_crew/shared_crew/turn_gate.py:483`) |
| Run: invalid_output | pass | `test_invalid_output` (inbox file written around the MCP gate; backend re-check refuses it) |
| Run: cancel | pass | `test_cancel_and_in_progress`: state `cancelled`, task gone, second cancel 409, MCP then says `run_closed` |
| Run: restart sweep | pass | `test_restart_sweep_and_shutdown_cancel`: `on_shutdown` cancels the task, next `on_startup` marks it `failed/gateway_restart` |
| Run: queue of 2 | pass | `test_queue_of_two`: states `running, running, queued`, then the third runs |
| All five actions save a draft | pass | `test_other_actions_succeed` (note, post-op, claim packet, Halloween) plus the analyze test |
| MCP: 4 tools over stdio, run-id gate | pass | by hand, below; `TestMcpChecks` covers every refusal code |
| AnalysisResult checked against `contract_schema.json` | pass | `test_schema_copy_matches_contract` (equal to the CONTRACT.md block); `test_one_valid_one_invalid_result` |
| Role table API §6 | pass | `core.ROLE_RULES`; `test_finding_accept_reject_roles_and_audit` and the 403 case |
| `ctx.audit.record` on accept and reject | pass | audit events `finding_accept denied`, `finding_accept completed`, `finding_reject completed`; note, message, claim packet and Halloween decisions too |
| No network calls | pass | `test_no_network_imports`; `aiohttp` is used only for `web.json_response` |
| No real patient data | pass | all data is `fixtures/practice.json` (synthetic) and repo test-data; prompts name the patient by id only (test asserts the name is absent) |
| No writes outside the app's data folder | pass | backend writes only `ctx.data_dir/{kv,runs,inbox,backups}`; MCP writes only `<app root>/data/inbox`; `git status` after the test run shows no new file outside `dental-crew/backend/` |

## MCP by hand

Run from `/tmp` (not the app folder) on a copy of the app at `$T/app`, with `expect.json` for `R-0123456789ab` (`analyze_image`). Same output on `/usr/bin/python3` 3.9.6, `/opt/homebrew/bin/python3` 3.15.2 (this Mac's plain `python3`) and the gateway's 3.12.16:

```
1 {"protocolVersion": "2025-03-26", "capabilities": {"tools": {"listChanged": false}}, "serverInfo": {"name": "dental-crew-store", "version": "0.2.0"}}
2 tools: ['save_analysis', 'save_note_draft', 'save_claim_packet', 'save_halloween']
3 isError False {"ok": true, "run_id": "R-0123456789ab", "findings": 7}
4 isError True {"ok": false, "code": "unknown_run", "message": "That run id is not one this app started."}
```

The file landed in `$T/app/data/inbox/R-0123456789ab.json`, and no `/tmp/data` was made. So the server finds its data folder from its own path (review point 1).

## Review points

| # | result |
|---|---|
| 1 | `mcp_server.py` sets `DATA_DIR = <dirname(dirname(__file__))>/data`; stdlib only (`test_mcp_server_is_stdlib_only`); runs on 3.9, 3.12, 3.15. Bare `python3` in `mcpServers` is swapped for a resolved interpreter (`K/bridges_mcp.py:177-183`), and a relative `.py` arg is anchored to the app root (`K/bridges_mcp.py:186-223`). |
| 3 | `AgentTurnRefused` -> `agent_refused`, `TurnRefused` -> `turn_refused`, each with a plain sentence (`engine.MESSAGES`). Matched by class name, so no `kiro_crew` import. |
| 4 | Key `dental-crew-<claim_id or message_id or image_id>-<action>`; one live run per key -> `409 run_in_progress`. Key id fits `[A-Za-z0-9._-]{1,400}` (`K/agent_turn_sdk.py:64`). |
| 5 | Every run task is kept in `Engine.tasks`; `on_shutdown` cancels and awaits them. Also an outer `wait_for` of 420 s, since `timeout_secs` skips session start (shortcut comment in `engine.py`). |
| 6 | `reply_excerpt = ctx.scrub.outbound(reply[:400]).text` (`K/scrub_sdk.py:58-87`); the test fake returns an object and the stored value is a string. |
| 7 | `register_routes(ctx)` is sync and returns a `list` of frozen dataclasses with `method`, `path`, `handler` (`K/route_registry.py:43-66`, `:189`, `:200`). Handlers are `async (request, ctx)` (`:286`). Path params come from `request.match_info` (`:353-354`). |
| 12 | A stalled approval ends in the turn's `TimeoutError` -> `failed/timeout`, message: "The agent took too long. It may have been waiting for a tool approval. Try again." |

## Confirmed from files

- Agent id `dental-crew--dental-analyst`: the file `/Users/fadialzuabi/.kiro/agents/dental-crew--dental-analyst.json` exists (`"name": "dental-analyst"` at line 2). A turn counts as the app's own agent only when that file is named `<app>--<agent>.json` in the agents folder (`K/agent_turn_sdk.py:114-139`; `_namespace` gives `app/agent` at `K/bridges_sources.py:89-91`, and `_safe_link_name` makes it `app--agent` at `:94`).
- Tool name `@dental-crew:store`: the server is namespaced as `f"{app_name}:{server_name}"` (`K/bridges_mcp.py:1023`). Agent tool refs use the `@{app_name}:` prefix (`K/bridges_mcp_config.py:174-175`).
- Today the agent file's `tools` is `["read", "glob", "grep"]` (lines 5-9). It does not list `@dental-crew:store` yet. That is the integrator's change (spec §9).

## API changes for the integrator

1. **§2 rule 2 session key**: `dental-crew-<image_id or claim_id or message_id>-<action>`, not `<patient_id>` (review point 4). Spec §5 says the old form too.
2. **§2 rule 3 expect.json**: also holds `image_path` for `analyze_image`, so the MCP server can refuse `image_mismatch` without reading `kv/`.
3. **§4 refusal codes**: two more. `banned_word` (Halloween text uses a word from the style.md banned list) and `missing_required_text` (claim packet lacks "X-rays go out unmarked"). Also `write_failed` when the inbox write hits an OS error.
4. **§4 Halloween banned list**: style.md bans `treat`. With a word-boundary match, "trick or treat" is refused. Suggest allowing "trick or treat" or dropping `treat` from the list.
5. **§7 halloween prompt**: it must ask for `footer` too, because `save_halloween` requires it. The backend prompt already adds it.
6. **§1.4 Run**: carries one extra field, `question`. Cancelled runs set `error = {"code": "cancelled_by_user", ...}`.
7. **§1.4 reply_excerpt**: stored as `ctx.scrub.outbound(text).text` (review point 6). The 400-character cut is made before the scrub, so a redaction marker can push the excerpt a little past 400.
8. **§3.2 example counts**: with the fixture, `/counts` gives `findings_draft: 47` (42 on patients plus 5 on the unassigned IMG-015), not 41. P-001 has 6 drafts and 1 accepted, not 7. These are examples, but the mock adapter should compute rather than copy them.
9. **§3.2 message drafts**: M-006 is `status: draft` with an empty `body`. `messages_draft` and `needs_you` count `status == draft`, whatever the body. Accept and reject need a non-empty body (`409 conflict` otherwise).
10. **§3.3 POST notes**: `title` is capped at 200 characters (`too_long`). The role is checked per kind: `admin` is open to every role, `clinical` and `plan` need hygienist or dentist.
11. **§3.6 POST /runs**: `draft_claim_packet` gives `400 item_not_patient` when the claim is for another patient. `draft_post_op` also needs the message to be this patient's.
12. **§3.6**: a 403 for a role on `POST /runs` is not audited. Accept and reject are always audited, including denials (`outcome: denied`).
13. **§3.10 accept/reject Halloween**: returns `{"item": HalloweenItem}`. The API does not say what comes back.
14. **§3.11 reseed**: `409 conflict` (`details.state: runs_active`) while a run is live.
15. **§4/§5 data folder**: when `ctx.data_dir` is not `<app root>/data`, the backend calls `ctx.health.mark_degraded(...)` and `/health` shows `"degraded": "<reason>"`, with `ok: false`.
16. **Spec §9 `mcpServers.store.args`**: use `["backend/mcp_server.py"]`, not the absolute path (review point 1).
17. **§0 route shape**: add the review point 7 rules. Also note that the gateway returns `404 {"error": "not found"}` for an unknown path (`K/route_registry.py:368`), which is not the shared shape.

## Not checked

- No live `ctx.turns.run` and no live MCP call through `@dental-crew:store` (owner's Update needed). Not checked: spawn governance default (review point 3) and whether `autoApprove` survives (review point 12). Later finding: it does not, and it is removed from `app.json`; saves need the owner's approval (see `reports/integration/RELEASE-CHECK.md`).
- `ctx.storage` was a fake with the same tmp + rename contract, not the real `AppStorage`, which logs through `sel()`.
- `GET /images/{id}/file` was not timed on the largest test file. Blocking file reads run on the event loop. Shortcut: fine for files of 15 MB or less; move them to `asyncio.to_thread` if requests stall.
