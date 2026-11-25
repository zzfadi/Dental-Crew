# Update fix: dental-crew 0.3.2

Base: main 5346c2b (0.3.1, refused by the Update). Branch `update-fix`, worktree `/tmp/update-fix`. `fixtures/practice.json` and `ui/` are unchanged, and the rebuilt `ui/dist` is byte-identical. Under `~/.kiro` everything was read only.

## Cause

`K` = `/Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/lib/python3.12/site-packages/kiro_crew/apps`.

- The Update route calls `update_app` (`K/manager_install.py:551`), which calls `_validate_source_path` (`K/manager_tree.py:39`), which calls `AppManifest.validate(app_root=...)`.
- For each `contributes.commands[].agent`, `validate` builds the app's own agent names with `_declared_agent_names` (`K/manifest.py:837-858`).
- That function skips any agent spec that holds a template placeholder (`K/manifest_containment.py:255-256`, using the regex at `:174`). The comment says a templated spec "vouches for no name here: fail closed".
- In 0.3.1, `agents/dental-analyst.json` gained `skill://{APP_ROOT}/...`. So `dental-analyst` dropped out of the own set, and every command naming it failed.
- 0.3.0 had no placeholder, which is why it passed.

## Full error list on 5346c2b

`_validate_source_path` on a `git archive 5346c2b dental-crew` copy gives 4 errors, the same 4 the owner saw:

```
contributes.commands[dental-analyze]: agent 'dental-analyst' is not one of this app's own agents (declared in `agents`)
contributes.commands[dental-explain]: agent 'dental-analyst' is not one of this app's own agents (declared in `agents`)
contributes.commands[dental-claim]: agent 'dental-analyst' is not one of this app's own agents (declared in `agents`)
contributes.commands[dental-halloween]: agent 'dental-analyst' is not one of this app's own agents (declared in `agents`)
```

## Choice

I kept `resources`, spelled with no placeholder: `skill://~/.kiro/crew/skills/dental-crew/<skill>/SKILL.md` for the 3 skills.

- These are the namespaced links the gateway itself makes for an app's skills (`K/bridges_skills.py` `_register_skills`). They point into the installed app's `skills/` folder. Its docstring says "Only the namespaced path is safe to name in a `skill://` mapping".
- `~/` is the form the host's own agents use (for example `kirocrew-conductor.json`).
- The Update check now counts `dental-analyst` as an own agent: `_declared_agent_names` gives `{'dental-analyst'}`.
- The skill view still maps all 3 skills. `expand_skill_uri` plus `skill_names` give the 3 names, and `project_agent_view` gives no refusal and `search True`, with tools `@kirocrew-core/skill_search` and `@dental-crew:store`.
- The second route from 0.3.1 stays: each run prompt names the installed `SKILL.md` and the contract by absolute path.

Limit: the links sit under the default data home `~/.kiro/crew`. If `KIROCREW_HOME` moves the data home, the mapping finds nothing, and the prompt route still applies.

## Validation after the fix

`_validate_source_path` on a `git archive HEAD dental-crew` copy of the fixed build:

```
errors on app-only archive of fixed build: 0 []
```

New test: `TestAgentReach.test_gateway_update_check_passes`. It runs the same function on the app folder and expects `[]`, with `dental-analyst` among the own agents.

## Runs

| check | result |
|---|---|
| Backend tests, worktree | `Ran 53 tests` / `OK` |
| Backend tests, full `git archive` copy | `Ran 53 tests` / `OK` |
| typecheck / build | 0 errors / exit 0, `dist/` 896 KB, unchanged |
| `ui/harness/shoot.mjs` | 43/43 |
| `ui/harness/live.mjs` | 11/11 |

Changed files: `agents/dental-analyst.json` (resources), `app.json` and `backend/mcp_server.py` (0.3.2), `backend/tests/test_backend.py` (`TestAgentReach`), and this file.

Not checked live: the Update itself, the rendered agent file after it, and the skill loading in a real session.
