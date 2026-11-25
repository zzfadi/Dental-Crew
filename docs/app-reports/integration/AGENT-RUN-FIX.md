# Agent run fix: dental-crew 0.3.1

Base: main 901dc73 (0.3.0, installed). Branch `agent-fix`, worktree `/tmp/agent-fix`. `fixtures/practice.json` is unchanged, so no new migration runs. Under `~/.kiro` everything was read only.

## Cause (run R-4af0e5709400)

`K` = `/Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/lib/python3.12/site-packages/kiro_crew`.

1. **No skill reached the agent.** The app agent file `agents/dental-analyst.json` had no `skill://` resources, so the registered `~/.kiro/agents/dental-crew--dental-analyst.json` has none either. A Kiro launch serves an agent's skills only through the skill view (`K/apps/agent_launch.py:336-341`, `K/acp/skill_projection_parts/preparation.py:244`). An agent with no mapping takes the `inherited_only` branch (`preparation.py:305`). Its scope is then the default tree `~/.kiro/skills/*/SKILL.md` (`K/acp/kas_skill_scope.py:121`). That folder does not exist, and the app skills sit in `~/.kiro/crew/skills/dental-crew/`. So `skill_search` had nothing to find.
   - Proof with the gateway's own `project_agent_view` on the installed file: `search False`.
   - On the 0.3.1 file: `search True`, and the scope holds all 3 skills.
2. **The contract pointed at the repo.** `skills/dental-image-analysis/references/contract.md:3` said `docs/CONTRACT.md` "wins". That is a repo path the installed app cannot reach, so the agent went looking for it.

The prompt (`data/runs/R-4af0e5709400/prompt.txt`) named the skill by name only. No session transcript exists for app turns. The only one-session record of it is `security_events.jsonl`: 2 File Search, 1 List Directory.

## Where the save approval went

`security_events.jsonl`:
- 00:58:01.66Z: `save_analysis` asked. `app.unowned_no_implicit_trust` → `not_auto_approved`.
- 01:01:01.68Z: `rejected`, `reason interactive_rejected`.

The gap is 180.0 s, which is the background approval limit (`K/dashboard/state_parts/dashboard_state.py:1056`). So it timed out. No person decided.

An app session has no chat tab, so `approval_slot` is `""` (`K/slack/gateway_runtime/turn_approvals.py:251-262`). The code comment says such approvals are shown "ONLY on the global approvals surface (notification feed / /api/approvals)", plus a Slack DM when Slack is set up. `config.json` shows no Slack token, so it was most likely the bell only. Not checked: whether the bell showed it on screen.

## Fix

| change | file:line |
|---|---|
| `resources`: `skill://{APP_ROOT}/skills/<3 skills>/SKILL.md`. The gateway renders `{APP_ROOT}` (`K/apps/bridges_agents.py:927`). The prompt says to read any skill or contract file the message names. | `agents/dental-analyst.json` |
| App-side route as well: each prompt names its installed `SKILL.md` and the installed contract by absolute path, right after the `Run id:` line | `backend/prompts.py:14-34` |
| `contract.md` no longer points to `docs/` | `skills/dental-image-analysis/references/contract.md:3` |
| Run card: the save prompt has no chat tab; look in the notification bell, under tool approvals | `ui/src/shared.tsx:14` |
| Pre-check #1: the kit test reads `backend/tests/kit_records_0_2_0.json`, so it needs no git | `backend/tests/test_backend.py` |
| Pre-check #8: attach refuses a file the manifest does not list (`400 not_in_manifest`); paths are normalized on both sides | `backend/routes.py:371-373` |
| Version 0.3.1 | `app.json`, `backend/mcp_server.py:23` |

## Each action checked

| action | skill named | contract named | other files in prompt |
|---|---|---|---|
| analyze_image | dental-image-analysis | yes | test-data image and notes |
| draft_claim_packet | claim-packet | yes | `data/runs/<id>/accepted_result.json`, test-data plan |
| halloween | halloween-content | no (none needed) | test-data photo and X-ray |
| draft_note | none (rules in prompt) | yes | `data/runs/<id>/current_result.json` |
| draft_post_op | none (rules in prompt) | no | none |

`TestAgentReach` runs on the app-only `git archive` copy, the built folder. It uses the gateway's own helpers on plain data:
- `_placeholder_values` renders `{APP_ROOT}`;
- `expand_skill_uri` and `skill_names` give the 3 skills, all inside the app folder;
- `project_agent_view` gives no refusal, `search True` and the tools `@kirocrew-core/skill_search` and `@dental-crew:store`.

For all 5 actions, every absolute path in the prompt is a real file under the app, test-data or run data folder, and no prompt names `docs/`.

## Runs

| check | result |
|---|---|
| Backend tests, worktree | `Ran 52 tests` / `OK` |
| Backend tests, full `git archive` copy (no `.git`) | `Ran 52 tests` / `OK` |
| `TestAgentReach`, app-only archive copy | `Ran 4 tests` / `OK` |
| typecheck / build | 0 errors / exit 0, `dist/` 896 KB |
| `ui/harness/shoot.mjs` | 43/43 |
| `ui/harness/live.mjs` | 11/11 |

Kept redraw: `v2-run-save-wait-1280-light.png`. Others were put back.

## Break try

A fresh subagent saw only the diff and code. It found no break in the diff:
- every prompt path stayed in the app, test-data or run folder;
- the first line and the run-id gate held;
- 15 attach tricks gave `not_in_manifest`, `outside_test_data` or `bad_type`;
- the agent JSON rendered with no refusal.

It flagged two items, both fixed with tests:
1. `contract.md:3` still sent the agent to `docs/CONTRACT.md` (`test_contract_file_names_no_repo_path`).
2. A manifest entry spelled `xray/./x.jpg` could never be attached (normalized, in `test_attach_refuses_file_not_in_manifest`).

## Only a live run can prove

- The rendered agent file lists the 3 `skill://` resources.
- The session loads the skill through `skill_search`.
- The model reads the named files and saves.
- The approval shows in the bell and is answered within 180 s.
- Each of the 5 buttons ends `succeeded`.
