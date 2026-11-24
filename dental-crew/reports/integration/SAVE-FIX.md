# Save fix: dental-crew 0.3.3

Base: main 9529af4 (0.3.2, installed). Branch `save-fix`, worktree `/tmp/save-fix`. `fixtures/practice.json`, `ui/` and `docs/reviews/` are unchanged, and the rebuilt `ui/dist` is byte-identical. Under `~/.kiro` everything was read only.

## Cause: the host drops the empty list, not the model

Run R-14ea699279ce's own agent transcript is `~/.kiro/sessions/b0182a4fd415d061/sess_9d143947-7800-4d33-887c-87e70e827e28/messages.jsonl`.

- Line 24 (04:05:19Z) is the model's `tool_call`. Its `arguments.result` holds `"notes_considered":[]`.
- Line 29 is the result: `MCP tool error: {"ok": false, "code": "schema_invalid", "message": "$: missing notes_considered"}`. Its `dispatchedArgs.arguments.result` has `findings`, then `"follow_ups":[...]`, and no `notes_considered` key.
- Lines 31 and 36 show the same thing on the second try.
- Line 38: the third try sent `result` as a JSON string. Line 43: `$: expected object`.

So the empty list was dropped between the model and `mcp_server.py`. `tooth: null` survived. Every save was approved (`security_events.jsonl` 04:05:19-04:06:00Z). `checks.schema_errors` then reported the absent required key.

## Fix

| change | file:line |
|---|---|
| `fill_result_defaults`: an absent `findings`, `notes_considered` or `follow_ups` becomes `[]`, and an absent finding `tooth` becomes `null`. A present value is never changed. `tooth_universal` was already optional. | `backend/checks.py:91-110` |
| `check_payload("save_analysis")` fills first, then checks. The MCP server writes the filled result to the inbox, and the backend's second check runs the same function. | `backend/checks.py:191` |
| The pattern check uses `re.fullmatch`, so `"11\n"` no longer passes (found by the break try; older than this change) | `backend/checks.py:69` |
| The tool description names the installed contract, not `docs/CONTRACT.md` | `backend/mcp_server.py:29` |
| Version 0.3.3 | `app.json`, `backend/mcp_server.py:23` |

## Tests (`TestDroppedEmptyFields`, through `mcp_server.py` over stdio)

These run on a copy of `backend/` and `skills/`, with JSON-RPC `initialize` and `tools/call` sent on stdin.

| input | result |
|---|---|
| exact repro: the R-14ea699279ce shape with `notes_considered` absent | saved; inbox `notes_considered: []`; `check_result` and `check_payload` pass again |
| `follow_ups` absent | saved |
| `notes_considered`, `follow_ups` and `findings` all absent | saved |
| `tooth` absent in every finding | saved, `tooth: null` |
| `tooth` and `tooth_universal` absent, plus `notes_considered` absent | saved |
| all three lists present and empty | saved |
| `notes_considered` "none" or null; `findings` null; `follow_ups` `[3]` | refused, `schema_invalid` |
| tooth "99", 18, "11\n"; tooth_universal "33", "T\n" | refused, `schema_invalid` |
| unknown field at the top or in a finding | refused, `schema_invalid` |
| wrong or absent disclaimer; absent finding text | refused, `schema_invalid` |
| other image_path | refused, `image_mismatch` |
| result as a JSON string | refused, `schema_invalid` |

On 0.3.2's `checks.py`, the repro shape gives `$: missing notes_considered`, the same error as the live run.

## Other save tools

`save_note_draft`, `save_claim_packet` and `save_halloween` take only strings. An empty string could be dropped the same way, but every one of those strings is required to be non-empty (`_str` in `checks.py`), so a valid save has no empty value to drop. Not affected.

## Runs

| check | result |
|---|---|
| Backend tests, worktree | `Ran 56 tests` / `OK` (3 new) |
| Backend tests, full `git archive` copy | `Ran 56 tests` / `OK` |
| `_validate_source_path` on an app-only archive copy | `[]`, 0 errors |
| typecheck / build | 0 errors / exit 0; `ui/dist` unchanged |
| `ui/harness/shoot.mjs` / `live.mjs` | 43/43 / 11/11 |

## Break try

A fresh subagent saw only the diff and the 3 backend files, and made 42 attempts through `call_tool`. NOT BROKEN by this change.
- Every defaulted save passed the second check.
- Every present wrong value, and every absent field that is not empty-able, was refused.
- It found one older bug: tooth `"11\n"` passed the pattern check. It is fixed above and tested.
- It noted that the fill changes the caller's dict in place. That is harmless: the dict is the tool arguments, which are written as saved.

## Skipped

- No live run.
- The host's dropping of empty lists was not traced inside the gateway.
- The third-try workaround (a result sent as a JSON string) is still refused. With the fix, the first try saves.
- The owner's other 3 buttons: no failure was sent to me.
