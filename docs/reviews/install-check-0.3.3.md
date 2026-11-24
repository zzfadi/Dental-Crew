Install OK: yes

# Install check: dental-crew 0.3.3 (Sync at 06:16:28Z)

Read-only, 2026-11-23 22:20-22:25 PST. Scripts and outputs: `/tmp/install-0.3.3/`. Release copy: `/tmp/pre-b54ce7d/dental-crew`. Nothing written under `~/.kiro` or in the repo except this file.

## What the Sync button did

- **The button is the Update.** In the dashboard bundle (`kiro_crew/static/dist/assets/first-load-shared-CUrTu998.js`), the Library label `"sync": "Sync"` has the tooltip "Sync app from its source directory". The owner's press logged `POST /api/apps/dental-crew/update ok` at 06:16:28.288Z (`security_events.jsonl`). That is `handle_update_app` (`apps/routes_install.py:60`), the route checked in pre-check-0.3.2/0.3.3-r2.
- **The same steps ran**, in this order (events, UTC):
  1. 06:16:28.021 `deregister_skills`;
  2. 06:16:28.250 `register_skills` (3);
  3. 06:16:28.288 `app_update completed`, which covers the source check (`_validate_source_path`), the copy and the `installed.json` write;
  4. 06:16:28.963 `app_hooks_disable`;
  5. 06:16:29.043-.061 `app_module_load ok` for `backend.routes` and `backend.hooks:on_startup`, then `app_hooks_enable completed`.
- **The backend runs the new code.** This app's backend runs inside the gateway. A disable bumps its load generation, and the enable loads `routes` and `hooks` from the new files (`apps/module_loader.py:55-61`), 0.8 s after the copy. The installed files equal the 0.3.3 release copy (below). The store MCP server starts per session from the installed `backend/mcp_server.py`.
- **Why no trust prompt.** `config.json` `agent.apps_trusted` = `["dental-crew"]` and `apps_trusted_local` = `["dental-crew"]`. That is per-app trust for this app alone, not a global setting. The "Trust this app and update" dialog is the consent step for an app without that trust. Not traced: the exact frontend condition that skips it.
- **Approval mode.** `agent.approval_mode` is `auto`, but app saves still asked a person in the 0.3.2 runs (`app.unowned_no_implicit_trust not_auto_approved`), so the bell prompts stay.

## Checks

| # | check | output |
|---|---|---|
| 1 | `installed.json` | version **0.3.3**, enabled **true**, updatedAt **2026-11-24T06:16:28Z** (was 04:03:49Z), origin local, source `.../kiroween2026/dental-crew`, approvedGrantsStored true |
| 2 | `diff -r` installed vs `/tmp/pre-b54ce7d/dental-crew`, excluding `data`, `node_modules`, `__pycache__` and the gateway files `installed.json`, `approved-grants.json`, `.app_secret`, `app-crons.json`, `.kirocrew-deps*` | **empty, exit 0**. Extra top-level names: only `data` and `installed.json` |
| 3 | data | 12 patients, 123 images; runs R-4af0e5709400, R-0d9e1e92ed78, R-9ce66aa276bf, R-14ea699279ce, R-0a3fa8d2ec48 kept (all failed, pre-0.3.3); backups 1 (`pre-migrate-b27ab91721dd`); migrations 1 key; `test_data_root` `/Users/fadialzuabi/Developer/kiroween2026/test-data`; installed `check_root` on it: 216 entries |
| 4 | `~/.kiro/agents/dental-crew--dental-analyst.json` (written 22:16 PST) | `dental-crew:store` = `python3.12 -s ~/.kiro/crew/apps/dental-crew/backend/mcp_server.py`; 3 `skill://~/.kiro/crew/skills/dental-crew/<skill>/SKILL.md`; no `autoApprove` |
| 5 | skill links `~/.kiro/crew/skills/dental-crew/*` (made 22:16 PST) | claim-packet, dental-image-analysis, halloween-content point at `~/.kiro/crew/apps/dental-crew/skills/<skill>`; each SKILL.md exists |
| 6 | backend answers (dashboard's own calls, from events; no gateway token used) | `GET /health ok` at 06:16:28.877, during the swap. After the 06:16:29.061 reload: 13 dental route calls, all `ok` (`GET /counts` every 30 s, `GET /huddle`, `PUT /context`; last 06:21:35). No `/health` call after the reload was logged |
| 7 | Update log | no error. `gateway.log`: no new dental-crew warning |

## Not run

- `GET /api/apps/dental-crew/health` called by me: it needs the gateway token, which I did not use. The new code's routes answer `ok`, which shows it is up.
- The frontend condition that hides the trust dialog.

## Owner button order (0.3.3)

Set "You are" to Dr. Ada Molar (dentist). Start one button and wait until its run ends before pressing the next. Each save asks for approval in the Kiro Crew notification bell; approve it within 3 minutes. A refused save asks again.

1. Claims → CL-001: press Reject on the old packet, then "Draft packet with Kiro".
2. Messages → Post-op → M-006 → "Draft with Kiro".
3. Messages → 🎃 Halloween corner → Pip Pumpkinseed (P-002) → "Make a card with Kiro".
4. Imaging → IMG-014 (Cora Calculus) → "Run AI read".
5. Patients → Cora Calculus → Notes → "Draft a chart note from the AI read".
6. Imaging → IMG-014 → "Run AI read" again.

Do not run an AI read on a P-001 image before step 1.
