Ready for the owner's Sync: yes

# Pre-check: dental-crew 0.3.4 (main 509d73b)

Non-author check, 2026-11-24 03:38-04:00 PST, read-only. Copy: `/tmp/pre-509d73b` (git archive, full repo, no `.git`). Probes: `/tmp/pre-509d73b-{h,agent,postop,pp,mig}`, `/tmp/pre-9529af4-route/route_check.py`. Gateway python, `PYTHONDONTWRITEBYTECODE=1`. `K` = `.../site-packages/kiro_crew`. Installed now: 0.3.3, updatedAt 2026-11-24T06:16:28Z.

## Findings

No High.

1. **Medium. FIX-0.3.4.md has the own-agent rule backwards.** It says app turns need the file name `dental-crew--dental-analyst` "to count as the app's own agent". The gateway's own `_is_own_agent` (`K/apps/agent_turn_sdk.py:114-139`), run read-only on this Mac, gives the opposite: `'dental-crew--dental-analyst' -> False` and `'dental-analyst' -> True`. It builds `<app>--<agent>.json` from the agent name, and `dental-crew--dental-crew--dental-analyst.json` does not exist. So app turns (`backend/engine.py:15`) are not own-agent. They never follow `approval_mode: auto` (`K/slack/gateway_runtime/service_boot.py:703-706` -> `turn_approvals.py:140-145`). Every save asks in the bell. `security_events.jsonl` has 0 real `approval_mode_auto_approve` events. This is not a regression: 0.3.3 behaves the same. Changing `engine.AGENT` would make saves skip the bell under the owner's `auto` mode. That is the owner's call; no change is recommended here. Fix: correct the FIX-0.3.4.md text and the `shared.tsx:11-12` comment.
2. **Medium. The agent is never told the Halloween title limit.** `backend/checks.py:225-229` refuses a title over 80 characters or with any control character. The prompt (`backend/prompts.py:159`) says only "title". The skill shape says `# <Title>` (`skills/halloween-content/SKILL.md:26`). The tool schema has `"title": _S` with no `maxLength` (`backend/mcp_server.py:45`). A refused save lets the agent retry, and each retry is a new bell prompt. Fix: add "title: one line, at most 80 characters" to the prompt and the skill.
3. **Medium. The Cmd+K "Dental: read an X-ray or photo" command asks for a relative path.** `app.json` `dental-analyze` uses placeholder `test-data/xray/...`. A chat's working folder is not the repo, so that open fails, as in R-14ea699279ce. The 0.3.3 skill also says "Never open a relative path" (`skills/dental-image-analysis/SKILL.md` step 1). Fix: use `dental-explain` for the live check; later, take a full path.
4. **Low. The title check lets format characters through.** U+200B and U+FEFF pass (`backend/checks.py:228`). They are not line breaks.
5. **Low. The long name stays in places.** Chats opened at 02:12 and 02:18 keep `dental-crew--dental-analyst` as their agent, so reopening them still fails (`turn_admission.py:571-574`). `docs/API.md:164,202` and `ui/src/shared.tsx:12` (a comment) show it too. Fix: use a new chat.
6. **Low. A post-op on an A-017-type visit reads "post op visit."** It is harmless wording (`backend/prompts.py:60`).

## Ran

| check | output |
|---|---|
| Update route pre-copy checks (`_validate_source_path`, name, path safety, admission, market, repo trust, sessionApproval, held grants, data-dir checks) | copy: `[]`, all pass; repo `dental-crew/`: `[]`, all pass; 5346c2b: the owner's 4 `contributes.commands[...]: agent 'dental-analyst' is not one of this app's own agents` errors |
| version | `app.json:3` 0.3.4; `backend/mcp_server.py:23` 0.3.4 |
| repo `dental-crew/` vs copy (`diff -rq`, minus `node_modules`, `__pycache__`) | equal |
| backend tests, no `.git` | `Ran 64 tests` / `OK` |
| typecheck / build / `ui/dist` | exit 0 / exit 0 / byte-equal |
| `shoot.mjs` | 45 PASS, 0 FAIL |
| `live.mjs`, fresh server on port 8767 | 11 PASS |
| `plainpaths.mjs` | 12 cases, 0 fail |
| diff b54ce7d..509d73b | only the 4 fixes, the version, `live.mjs` `LIVE_PORT`, new harness checks and tests. No other code change. Fixtures unchanged |
| `_materialized_kiro_agent` (snapshot refreshed read-only) | `dental-analyst` -> `'dental-analyst'`; `dental-crew--dental-analyst` -> `''`; `dental-crew/dental-analyst` -> `''` |
| files in `~/.kiro/agents` declaring `dental-analyst` | only `dental-crew--dental-analyst.json` |
| `contain_command_agents`, installed and copy | all 4 commands keep `dental-analyst` |
| Ask Kiro chat on `dental-analyst` | tools `read`, `glob`, `grep`, `@dental-crew:store`, plus `skill_search` scoped to the 3 skills. A save needs `data/runs/<id>/expect.json` of an open app run, else `unknown_run` (`backend/mcp_server.py:86-93`); the save asks in that chat |
| post-op prompt, 26 inputs on the fixture seed and 26 on a copy of the installed store | M-006, M-007, every appointment A-001..A-022, and no appointment. 0 alert, medicine or condition words; 0 note text. M-006: `surgery visit (Surgical extraction (impacted)).` |
| Halloween title | 80 chars ok; 81 `too_long`; tab, `\n`, `\r`, U+2028, U+0085, `\x0b`, `\x7f` refused |
| `plainPaths` on `docs/FACT-LABEL.md` and `test-data/MANIFEST.md` | lines 26, 32, 56 -> `CONTRACT.md`, `manifest.json`, `SUMMARY.md`; 0 repo paths left; URLs 1/1 and 239/239 unchanged |
| data step: 0.3.4 `on_startup` x2 on a copy of installed `data/` | 0 writes; 12 patients, 123 images; backups 1; migrations 1; 14 runs kept (9 succeeded) |

## Approvals section of FIX-0.3.4.md

- `turn_approvals.py:251-262`: true; no slot means `approval_slot = ""`.
- `turn_approvals.py:466-481`: true; logs `unowned_no_implicit_trust` / `not_auto_approved`.
- `bridges_mcp.py:1071-1088`: true; the app's `autoApprove` is stripped.
- `:140-145`, `:285-297`: true, but only for own-agent turns (finding 1).
- `:265-280`: true; `hooks.auto_approve_sources` is unset today.

"Always allow" on the save card: `dashboard/always_allow_tool.py` writes `@dental-crew:store/save_analysis` (one tool) into `hooks.auto_approve_tool_identities` in `config.json`. That is not a session or workspace scope. It applies to every later session, so it would carry over to the next app run. `server_is_crew_owned('dental-crew:store')` is False, so the card offers it. The list is unset today. Not traced end to end: the app-turn gate reading that tier.

## Plan flaws

1. **The judge needs more than the 5 runs.** Ask Kiro and Cmd+K are chats, not app runs, so they are not in `runs.json`. The judge must find their sessions under `~/.kiro/sessions/` by time.
2. **"No unavailable" proof.** After the Sync time, `gateway.log` must have 0 `UnknownMemoryStore` / `is unavailable` lines.
3. **"No not_found" proof.** After the Dental page and About open, `security_events.jsonl` must have 0 `file_read not_found` rows under `KiroCrew.app/Contents/Resources/`.
4. **Pick `dental-explain` for Cmd+K** (finding 3).
5. **Halloween may ask twice** (finding 2).
6. **Judge only runs created after the new `updatedAt`.** The 14 older runs stay.
7. **The Sync copies the repo tree.** It equals 509d73b now. Any edit before the Sync ships too.

## Owner steps

1. Apps → Library → Dental Crew → press Sync once.
2. Open a new chat with Ask Kiro on the Dental page. Ask one question. Do not reopen the old 02:12 or 02:18 chats.
3. Press Cmd+K. Pick "Dental: explain a finding in plain words". Type a short finding.
4. Messages → Post-op → M-006 → Draft with Kiro.
5. Messages → 🎃 Halloween corner → Pip Pumpkinseed → Make a card with Kiro.
6. Imaging → IMG-014 → Run AI read.

Each save asks in the bell. Approve within 3 minutes. A refused save asks again.
