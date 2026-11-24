Ready: yes

# Pre-check: dental-crew 0.3.2 (main 9529af4)

Non-author check, 2026-11-23 18:08-18:25 PST. Copy: `/tmp/pre-9529af4` (git archive of the full repo, no `.git`). Probes: `/tmp/pre-9529af4-{route,agent,mig,prompts,break}`. Nothing written in the repo (but this file) or under `~/.kiro`. Python: gateway `python3`, `PYTHONDONTWRITEBYTECODE=1`. `K` = `.../site-packages/kiro_crew/apps`.

## Update route checks (`handle_update_app` `K/routes_install.py:60` -> local branch `:299-330` -> `update_app` `K/manager_install.py:551`)

| # | check (file:line) | 9529af4 copy | 5346c2b copy | repo tree (the real source) |
|---|---|---|---|---|
| 1 | `_validate_source_path` (`manager_install.py:580`, `K/manager_tree.py:39`) | `[]` | **4 errors**: `contributes.commands[dental-analyze\|dental-explain\|dental-claim\|dental-halloween]: agent 'dental-analyst' is not one of this app's own agents` | `[]` |
| 2 | manifest name = `dental-crew` (`:585`) | true | true | true |
| 3 | `_check_path_safety` (`:594`) | true | true | true |
| 4 | `app_admission_denied` (`:599`) | None | None | None |
| 5 | installed record (`:613`) | 0.3.0 | 0.3.0 | 0.3.0 |
| 6 | market source (`:625`) | false | false | false |
| 7 | `repository_bound_grant_denied` (`:640`) | None | None | None |
| 8 | sessionApproval widening (`:659`) | None | None | None |
| 9 | held-back grants (`:671`) | api 2, a sandbox artifact (#14); `permissions` = installed | same | same |
| 10-13 | data-dir obstruction (`:743`), tmp name (`:753`), `.app_secret` link (`:764`), data in two places (`:780`) | "", "", false, false | same | same |
| 14 | approved-grants snapshot (`:798`) | **not run**: `PermissionError` (sandbox hides it) | same | same |

Not run, since they write: the copy and record write (`:863-886`), `_register_app_off_loop`, `start_app_backend`, `_rerun_on_enable_after_update` (`routes_install.py:345-358`). The harness gives the owner's 4 errors on 5346c2b, so it can fail.

## Other runs

| check | result |
|---|---|
| backend tests, copy with no `.git` | `Ran 53 tests` / `OK` |
| typecheck / build / fresh vs committed `ui/dist` | exit 0 / exit 0 / `diff -rq` empty |
| `shoot.mjs` / `live.mjs` | 43 PASS / 11 PASS, 0 FAIL |
| `fixtures/practice.json` vs 5346c2b / vs `/tmp/pre-901dc73` | equal / `cmp` equal |
| `_register_agents` on the copy, agents dir patched to `/tmp` | registered, 0 io failures; 3 `skill://~/.kiro/crew/skills/dental-crew/<skill>/SKILL.md`; no `autoApprove`; no `managedToolPolicy` |
| `expand_skill_uri` + `skill_names` | 3 files exist; 3 names match their `name:` lines |
| link targets (`realpath`) | `~/.kiro/crew/apps/dental-crew/skills/<skill>/SKILL.md`: the installed tree, so they follow the Update |
| `project_agent_view` | `search True`, refusal None, tools add `@kirocrew-core/skill_search`, `@dental-crew:store` |
| data replay: 0.3.2 `on_startup` x2 on a copy of the installed `data/` | 0 writes each; 0 kv files changed; backups 1 -> 1; migrations 1 key; runs R-4af0e5709400, R-0d9e1e92ed78, R-9ce66aa276bf kept (failed) |
| 5 prompts, `app_root` = installed folder | each app path exists in the copy at the same place: SKILL.md x3, `references/contract.md`; test-data and run files real; no `docs/` |

## Findings

1. **Medium. A skill still names a repo path (0.3.1 #1, not fixed).** `skills/halloween-content/SKILL.md:20` says save under `dental-crew/reports/halloween/`. The prompt overrides it (`backend/prompts.py:119`), and the agent cannot write. Fix: "Save only with save_halloween".
2. **Low. `~` ignores `KIROCREW_HOME`.** Links are made under `config_dir()` (`K/bridges_sources.py:67-68`), but `skill://~/` expands to `Path.home()` (`kiro_crew/agent_discovery_parts/spec_fields.py:319-320`). `agents/dental-analyst.json` resources then miss. It is unset on this host. Fix: note it in README's limits; the prompt route still works.
3. **Low. Any `{X}` anywhere in the agent JSON refuses all 4 commands** (`K/manifest_containment.py:255`), even in the prompt text. Fix: keep `test_gateway_update_check_passes`, and say so in a comment beside `agents/dental-analyst.json`'s prompt.
4. **Low. Skills vanish during the swap.** `manager_install.py:863-864` moves the old tree away before the copy, so a run started then gets no skill. Fix: no run until the Update returns.
5. **Low. Carried from 0.3.1:** bell wording "under tool approvals" not confirmed (`ui/src/shared.tsx:14`); attach ignores the entry type (`backend/routes.py:371`).

Break try (fresh subagent, diff and route code only): placeholders `{APP_ROOT}`, `{HOME}`, `{RUN_ID}` in resources or the prompt, and a removed agent name: refused (4 errors). `{app_root}`, `skill:///abs`, `../../etc`, `*`: passed (resources are never read). Post-copy grants, sessionApproval: no effect. Breaks: #2, #4 and #3 above.

## Plan flaws

1. **The Update copies the repo tree, not 9529af4.** `installed.json` `source` is `.../kiroween2026/dental-crew`. Today the tree equals HEAD (only ignored `__pycache__`, `node_modules`). Any edit there before the Update ships too. The install check's diff against `/tmp/pre-9529af4/dental-crew` catches it.
2. **The post-copy steps cannot be replayed read-only.** Registration, backend start and on-enable run only in the real Update. The install check must read the results: the response, `installed.json` 0.3.2, the registered agent file, `/health`.
3. **Add a link check to the install check.** The registered agent's 3 resources must exist, and their `realpath` must sit under the installed `skills/`.
4. **Button order (0.3.1 flaw 2) is still not written.** The claim on CL-001 (P-001) needs no draft findings. An AI read on a P-001 image adds drafts and blocks it. The chart note on Cora Calculus uses `images[0]` = IMG-014.
5. **Extra read approvals may still appear.** Count them per run from `security_events.jsonl`.
6. **The 3 failed 0.3.0 runs stay.** Judge by `created_at` vs the new `updatedAt`.

Not checked: the real Update, the trust dialog, a live skill load.
