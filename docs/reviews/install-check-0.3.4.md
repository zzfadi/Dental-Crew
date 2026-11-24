Install OK: yes

# Install check: dental-crew 0.3.4 (Sync at 2026-11-24T19:43:30Z)

Read-only, 2026-11-24 12:00-12:05 PST. Scripts and outputs: `/tmp/install-0.3.4/` (`before.txt`, `after.txt`, `check.sh`, `agent_probe.py`). Release copy: `/tmp/pre-509d73b/dental-crew`.

## Log counting

- `gateway.log` did not rotate: 875 lines before, 921 now, with the same first line. Lines 876-921 were counted.
- `security_events.jsonl` rotated: 20060 lines before, 18871 now. It was filtered by time from 2026-11-24T19:43:00Z instead.

## Checks

| # | check | before (03:51 PST) | after |
|---|---|---|---|
| 1 | `installed.json` | 0.3.3, 2026-11-24T06:16:28Z | **0.3.4, 2026-11-24T19:43:30Z**, enabled true |
| 2 | `diff -r` installed vs `/tmp/pre-509d73b/dental-crew`, minus `data`, `installed.json`, `node_modules`, `__pycache__` and gateway files | - | **empty, exit 0**; extra top-level names: `data`, `installed.json` only |
| 3 | data | 12 patients, 123 images, 14 runs, 1 backup | **12 patients, 123 images, 14 runs** (same ids), backups `pre-migrate-b27ab91721dd`, migrations 1 key, `test_data_root` still set |
| 4 | `~/.kiro/agents/dental-crew--dental-analyst.json` | written Nov 23 22:16 | **written Nov 24 11:43**; `name` = `dental-analyst`; store server `.../apps/dental-crew/backend/mcp_server.py`; no `autoApprove`; 3 `skill://` links, each realpath under `~/.kiro/crew/apps/dental-crew/skills/` |
| 5 | gateway's own lookup, after the Sync | - | `_materialized_kiro_agent('dental-analyst')` -> `'dental-analyst'`; `('dental-crew--dental-analyst')` -> `''`. `contain_command_agents` on the installed app: dental-analyze, dental-explain, dental-claim, dental-halloween all keep `dental-analyst` |
| 6 | Sync and reload (events) | - | 19:43:30.361 `deregister_skills`; .593 `register_skills` (3); .631 `app_update completed`, `POST /api/apps/dental-crew/update ok`; 19:43:34.969 `app_hooks_disable`; 19:43:35.052-.071 `app_module_load ok` for routes and on_startup, `app_hooks_enable completed` |
| 6b | backend answers | - | 34 dental route calls after the reload, 34 `ok`, the last at 20:00:31Z (`GET /counts`). The last `/health` call came at 19:43:31.380Z `ok`, before the reload; none was logged after it |
| 7 | `gateway.log` lines 876-921 | - | **0** `UnknownMemoryStore`, **0** `is unavailable`. The last such line is line 812, from before the Sync (the 02:12/02:18 chats) |
| 7b | `file_read not_found` under `KiroCrew.app/Contents/Resources/` after the Sync | - | 0 |
| 8 | approval mode | - | `agent.approval_mode` = `auto`. Whether the gateway started with `--approval` could not be read (`ps` not permitted here) |

## Findings

1. **Low. No `/health` call after the reload.** The new code's other routes answered `ok` 34 times, which shows the backend is up. I did not call `/health` myself, because that needs the gateway token.
2. **Low, carried from pre-check-0.3.4 #1.** `_is_own_agent('dental-crew', 'dental-crew--dental-analyst')` is still False, so app-run saves keep asking in the bell under `auto`.

## Owner steps

1. Open a new chat with Ask Kiro on the Dental page. Ask one question. Do not reopen the old 02:12 or 02:18 chats.
2. Press Cmd+K. Pick "Dental: explain a finding in plain words". Type a short finding.
3. Messages → Post-op → M-006 → Draft with Kiro.
4. Messages → 🎃 Halloween corner → Pip Pumpkinseed → Make a card with Kiro.
5. Imaging → IMG-014 → Run AI read.

Each save asks in the bell. Approve within 3 minutes. A refused save asks again.
