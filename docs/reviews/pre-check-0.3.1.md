Ready: yes

# Pre-check: dental-crew 0.3.1 (main 5346c2b)

Non-author check, 2026-11-23 17:27-17:37 PST. Copy: `/tmp/pre-5346c2b` (git archive, no `.git`, `npm ci` in `ui/`). Side copies: harness `/tmp/pre-5346c2b-h`, probes `/tmp/pre-5346c2b-probe`, agent render `/tmp/pre-5346c2b-agent`. Nothing written in the repo (but this file) or under `~/.kiro`. Gateway python: `/Applications/KiroCrew.app/.../kirocrew-backend-arm64/bin/python3`, `PYTHONDONTWRITEBYTECODE=1`.

## Runs

| check | result |
|---|---|
| backend tests, copy with no `.git` | `Ran 52 tests` / `OK` (0.3.0 #1 fixed) |
| typecheck / build / fresh vs committed `ui/dist` | exit 0 / exit 0 / `diff -rq` empty |
| `ui/harness/shoot.mjs` / `live.mjs` | 43 PASS / 11 PASS, 0 FAIL |
| `_register_agents` on the copy, agents dir patched to `/tmp` (`/tmp/pre-5346c2b-agent/probe.py`) | registered, 0 io failures; `resources` = 3 `skill://`; no `managedToolPolicy` (app declares no `mcpTools`) |
| `_placeholder_values` with `{APP_ROOT}` = `~/.kiro/crew/apps/dental-crew` | 3 globs, all files exist; `skill_names` = claim-packet, dental-image-analysis, halloween-content |
| `project_agent_view` on that spec / on today's registered 0.3.0 file | `search True`, refusal None, tools add `@kirocrew-core/skill_search` / `search False` |
| 5 action prompts (`engine.prepare`) | every absolute path real and inside app, test-data or run folder; no `docs/` |
| skill lines per prompt | analyze 1+contract, claim 1+contract, halloween 1, note contract only, post-op none |
| `fixtures/practice.json` 901dc73 vs 5346c2b | `git diff --quiet`: equal, so no new migration |
| `app.json`, `mcp_server.py:23` | 0.3.1 |
| installed `migrations.json` / `backups/` now | 1 key / 1 folder |
| live diff (below) now | 13 lines: 11 differ, 2 only in copy (`kit_records_0_2_0.json`, `AGENT-RUN-FIX.md`), 0 only installed; equals `git diff --stat 901dc73 5346c2b -- dental-crew` |

## Findings

1. **Medium. A skill file still names a repo path.** `skills/halloween-content/SKILL.md:20`: "Save to `dental-crew/reports/halloween/<slug>.md`". The prompt says "Do not save files" (`backend/prompts.py:119`) and the agent has no write tool, so a run still works. But the agent reads two rules that disagree. `test_contract_file_names_no_repo_path` (`backend/tests/test_backend.py:1022`) checks only `docs/`. Fix: "Save only with save_halloween"; also test for `dental-crew/` and `reports/`. Found with `grep -rn "docs/\|reports/" skills`.
2. **Low. The bell wording is not confirmed.** The gateway sends an approval with no slot to "the global approvals surface (notification feed / /api/approvals)" (`K/slack/gateway_runtime/turn_approvals.py:251-252`). The 180 s limit is right (`K/dashboard/state_parts/dashboard_state.py:1056`, and the real run's 180.0 s gap). `find_ui` (area notifications) has a bell, a Notifications page, and a sound category "Approvals and questions", but no control named "tool approvals". Fix: say "the notification bell" only (`ui/src/shared.tsx:14`).
3. **Low. Attach ignores the entry type.** `backend/routes.py:371` builds one set for xray and photo. `test-data/photo/caries_photo_9.jpg` typed `xray` gave 201, and it is a black-cutout photo kept off charts on purpose. Fix: compare the entry's `type`.
4. **Low. A question can copy the new line label.** `Skill file (read it first and follow it): etc passwd` gave 202. No path can follow, since `/` and `~` give 400. Fix: none needed. Or refuse the words "Skill file" and "Result contract".
5. **Low. `test-data//x` is still a false refusal** (400 `outside_test_data`). Known from 0.3.0.

## Attach inputs (probe `/tmp/pre-5346c2b-probe/probe_test.py`)

| input | result |
|---|---|
| listed `dentex_val_16.jpg` | 201 |
| same with `./`, no prefix, `panoramic/../panoramic/` | 409 `already_attached` |
| `DENTEX_VAL_16.jpg` (macOS case) | 400 `not_in_manifest` |
| trailing space / `.json` | 400 `bad_type` |
| listed photo typed xray | **201** (#3) |
| `test-data//...` | 400 (#5) |
| absolute path into test-data | 201, stored canonical |
| own root, manifest with `../out.jpg` | 400 `bad_manifest` |
| own root, listed symlink to a listed file | 409 (same file) |

My break try on the prompt lines: 4 questions (label copy x2, `~`, escaped `\u002f`): 2 gave 202 with no path (#4), 2 gave 400. No input got a path outside the app, test-data or run folder into a prompt.

## Live diff command

```
diff -rq -x node_modules -x .git -x __pycache__ -x .venv -x installed.json -x approved-grants.json -x '.kirocrew-deps*' -x data -x .app_secret -x app-crons.json ~/.kiro/crew/apps/dental-crew /tmp/pre-5346c2b/dental-crew
```

Pass after the Update: empty, exit 0.

## Plan flaws

1. **Check the registered file, not the view.** The launch view drops every `skill://` (`K/acp/skill_projection_parts/preparation.py:295-299`). Only `~/.kiro/agents/dental-crew--dental-analyst.json` shows the 3 resources.
2. **The 5 buttons depend on each other.** Note draft needs a current analysis on its image. Claim packet sends only accepted findings. Fix: the live check names the order: read an image, accept a finding, then note, claim, message, Halloween (P-002 has consent).
3. **More approvals may come.** Reading `SKILL.md` under `~/.kiro/crew/apps/` may also ask. Each one waits 180 s in the bell. Fix: the live check counts approvals per run from `security_events.jsonl`, not just the save.
4. **Runs carry no build.** Judge each run by `created_at` vs `installed.json` `updatedAt`. `R-4af0e5709400` (0.3.0, failed) stays and must not count.
5. **The analysis reads a skill copy.** `skill_search` serves a copy under the data home (`K/acp/kas_skill_scope.py:41`). The relative `references/fdi.md` and `references/style.md` in the SKILL.md files may not resolve from it. The absolute contract line covers the contract only. Fix: the live check notes whether those two files were read.

Not checked: a live run, the bell on screen, whether a read of the installed skill asks for approval.
