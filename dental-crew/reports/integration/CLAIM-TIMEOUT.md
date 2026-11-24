# Claim packet timeout: R-0a3fa8d2ec48 (fixed in 0.3.3)

Base: main 6f61a48 (0.3.3). Branch `claim-fix`, worktree `/tmp/claim-fix`. The version stays 0.3.3. `fixtures/practice.json`, `ui/` and `docs/reviews/` are unchanged, and the rebuilt `ui/dist` is byte-identical. Under `~/.kiro` everything was read only.

## Cause: an extra approval used up the turn

Sources:
- Transcript: `~/.kiro/sessions/bf788d0aa8a67e88/sess_f20bd889-a336-456c-9225-625d96bfd2cc/messages.jsonl` (title "Run id: R-0a3fa8d2ec48").
- Events: `~/.kiro/crew/security_events.jsonl`.

| time (Z) | what | source |
|---|---|---|
| 04:17:42.7 | `dental-crew.run_start started R-0a3fa8d2ec48` | events |
| 04:17:50 | turn starts, with the prompt that names the skill file | transcript lines 1-2 |
| 04:17:54 | `tool_call load_resource {"id": "skill::claim-packet"}`, then `pending_interaction tool_approval "Load skill: claim-packet"`. The 4 `read_file` calls queue behind it. | transcript 5-10 |
| 04:17:54.7 | `app.unowned_no_implicit_trust not_auto_approved Load skill: claim-packet` | events |
| 04:20:54.8 | `Load skill: claim-packet rejected {'reason': 'interactive_rejected'}`. That is 180 s later: the background approval limit (`kiro_crew/dashboard/state_parts/dashboard_state.py:1056`). No person answered. | events; transcript 15 `denied` |
| 04:20:54.8-.9 | 4× `Read File auto_approved {'reason': 'hook_auto_approve'}`. The reads needed no person. | events |
| 04:21:22 | `save_claim_packet` asked: `not_auto_approved` | events; transcript 32-33 |
| 04:22:50 | `The tool call was cancelled before it was approved`; `usage_summary aborted`; `turn_end`. This is 300 s after the turn started, so `TURN_TIMEOUT = 300` (`backend/engine.py:16`) ran out. The save prompt had been open only 88 s. | transcript 37-40 |
| 04:22:56.4 | `save_claim_packet rejected`; run `failed/timeout` | events; runs.json |

`gateway.log` has no dental-crew line between 04:17 and 04:23Z.

So the agent loaded the skill with `load_resource`, which asks the owner for an approval. The prompt sits in the notification bell with the label "Load skill: claim-packet". That prompt waited 180 s and was refused. The save approval then had only the last 88 s of a 300 s turn. The image read run R-14ea699279ce read the skill file directly and needed no such approval.

The cause is in the app: 300 s fits one 180 s approval, not two. The prompt also did not tell the agent to avoid the loader.

## Fix

| change | file:line |
|---|---|
| `TURN_TIMEOUT` 300 → 600, so `OUTER_TIMEOUT` is 720. Two 180 s approvals plus work fit. No gateway cap on `timeout_secs` was found (`apps/agent_turn_sdk.py:371-383`). | `backend/engine.py:16-19` |
| Run prompt, under "Skill file": "Open that file with the read tool. Do not load the skill with load_resource: that asks the owner for an extra approval and can run out the time." | `backend/prompts.py:31-33` |
| The same rule in the agent prompt, for every turn and the Command Bar | `agents/dental-analyst.json` |

## The other two runs

| run | skill named | approvals expected after the fix |
|---|---|---|
| post-op M-006 (`draft_post_op`) | none | 1 (save); the agent prompt rule covers a loader call |
| Halloween P-002 (`halloween`) | halloween-content | 1 (save); the read-not-load line is in the prompt |
| claim packet CL-001 | claim-packet | 1 (save) |

Worst case, with the loader still asked plus the save: 360 s, which fits 600 s.

## Tests

- `test_turn_budget_holds_two_approvals`: 600 ≥ 2×180 + 120; outer > turn; the agent prompt has the rule.
- `test_every_action_prompt_names_installed_skill_and_contract`: each action that names a skill has the read-not-load line, and the others have no `load_resource` text.
- `test_analyze_happy_path...`: the turn is called with `timeout_secs=600`.

| check | result |
|---|---|
| Backend tests, worktree | `Ran 57 tests` / `OK` |
| Backend tests, full `git archive` copy | `Ran 57 tests` / `OK` |
| `_validate_source_path` on an app-only archive copy | `[]`, 0 errors |
| build; `ui/dist` | exit 0, unchanged |
| `shoot.mjs` / `live.mjs` | 43/43 / 11/11 |

Break try: a fresh subagent saw only the diff and the 3 files. NOT BROKEN.
- All 5 prompts keep the `Run id:` first line.
- The 3 skill actions carry the line.
- Timeouts are ordered 600 < 720, and with 2 slots runs queue without starving.
- The Update check gives `[]`.
- It noted that a raw `new_run` with a newline question forges a line. That is old behaviour, blocked at the route by `question_ok` (tested in `TestQuestionGuard`), and the MCP gate refuses a forged id.

## Skipped

- No live run.
- The model may still call `load_resource` despite the rule; the 600 s budget covers that case.
- Making the skill load auto-approved is a gateway policy, not app-side, so it is not done.
