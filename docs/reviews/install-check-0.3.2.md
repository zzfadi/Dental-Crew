Install OK: yes

# Install check: dental-crew 0.3.2

Read-only, 2026-11-23 20:08-20:12 PST. Scripts and outputs: `/tmp/install-0.3.2/`.

## Checks

| # | check | before (17:39) | after |
|---|---|---|---|
| 1 | `installed.json` version, updatedAt, enabled | 0.3.0, 2026-11-24T00:55:40Z | **0.3.2, 2026-11-24T04:03:49Z**, true |
| 2 | `diff -r` installed vs `/tmp/pre-9529af4/dental-crew`, excluding `data` and the gateway files (as pre-check-0.3.0.md) | 13 lines (vs 5346c2b) | **empty, exit 0**; extra top-level names: only `data`, `installed.json` |
| 3a | `migrations.json` keys / `data/backups` | 1 / 1 | **1 / 1** (`pre-migrate-b27ab91721dd`), as predicted |
| 3b | runs kept | R-4af0e5709400, R-0d9e1e92ed78, R-9ce66aa276bf | **all 3 kept**, plus new R-14ea699279ce (see finding 1) |
| 3c | patients / `test_data_root` | 12 / set | **12 / `/Users/fadialzuabi/Developer/kiroween2026/test-data`** |
| 4 | `~/.kiro/agents/dental-crew--dental-analyst.json` (written 20:03) | no `resources` | **3 `skill://~/.kiro/crew/skills/dental-crew/<skill>/SKILL.md`**; each file exists; realpath under `~/.kiro/crew/apps/dental-crew/skills/`; no `autoApprove`; `dental-crew:store` = `python3.12 -s .../apps/dental-crew/backend/mcp_server.py` |
| 5 | backend answers (dashboard's own `/health`, from `security_events.jsonl`) | - | `app_route_dispatch GET /health ok` at 04:03:53Z and 04:04:26Z |
| 6 | Update log (`security_events.jsonl`) | - | 04:03:49 `deregister_skills`, 04:03:50 `register_skills` (3), `app_update completed`, `POST .../update ok`; 04:03:54 `app_hooks_enable completed`, `backend.routes` and `backend.hooks:on_startup` loaded. No error. `gateway.log`: no new dental-crew warning or error after 04:03 |

Skills reach the agent: at 04:04:54 the first 0.3.2 run logged `kas_skill_scope_denied ... every skill denied except 3: claim-packet, dental-image-analysis, halloween-content for agent dental-crew--dental-analyst`.

## Findings

1. **High for the live check (not the install). The first 0.3.2 run failed at the save.** R-14ea699279ce, analyze_image IMG-014, 20:04:53-20:06:12 PST: `no_output`. The approvals were answered (3x `save_analysis auto_approved` after `not_auto_approved`, 04:05:19-04:06:00Z). The agent says the store refused the result 3 times with `$: missing notes_considered`, although it sent `notes_considered: []`, and suspects empty lists and `tooth: null` are dropped before the store. Not verified. Fix: test `backend/mcp_server.py` and `backend/checks.py` with `notes_considered: []`.
2. **Low.** The 3 failed 0.3.0 runs and the new failed 0.3.2 run stay in `runs.json`. Judge runs by `created_at` vs 04:03:49Z.

## Not run

- `GET /api/apps/dental-crew/health` directly: it needs the gateway token, which is not used. The dashboard's own `/health` results are read instead.

## Owner button order

Unchanged from `/tmp/install-0.3.2/button-order.md`. The run in finding 1 was step 4. It does not block steps 1-3, because IMG-014 is P-011, not P-001.

Before you start: open the Dental page and set "You are" to Dr. Ada Molar (dentist). Start one button, wait until its run ends, then press the next.

Each save asks for approval in the Kiro Crew notification bell. There is no chat tab for it. Approve it within 180 s, or the save is refused and the run fails.

1. Claims → CL-001 (Pat P-001): press Reject on the old packet, then press "Draft packet with Kiro". Do this first: an AI read on a P-001 image would add draft findings and block this button.
2. Messages → Post-op → M-006 → "Draft with Kiro".
3. Messages → 🎃 Halloween corner → Pip Pumpkinseed (P-002) → "Make a card with Kiro". It uses photo IMG-003 and X-ray IMG-002.
4. Imaging → IMG-014 (Cora Calculus, P-011) → "Run AI read".
5. Patients → Cora Calculus → Notes → "Draft a chart note from the AI read". It uses the newest read of IMG-014 from step 4.
6. Imaging → IMG-014 → "Run AI read" a second time.

Do not run an AI read on any P-001 image before step 1.
