Facts OK: no

# Fact check 2: docs/how-it-works.html (b696d01)

Non-author re-check, 2026-11-24 12:30-12:55 PST, read-only. `b696d01` changes only `docs/how-it-works.html` (+86/-14). Its parent is `9587c64`, which holds the review reports. Every changed line was read via `git diff b1ab00b b696d01 -- docs/how-it-works.html`. Local data files were read only to count rows. No token or env value was used, and no gateway HTTP call was made. Screenshots: `/tmp/hiwcheck-2/`. `K` = `.../site-packages/kiro_crew`.

Counts: 2 wrong, 0 unlabeled unchecked.

## Claims

| tab | claim (short) | verdict | evidence | fix |
|---|---|---|---|---|
| 1 | skills are linked, not copied | true (fixed) | `ls -la ~/.kiro/crew/skills/dental-crew/`: 3 symlinks; `K/apps/bridges_skills.py:52,141-146` | - |
| 3 | `agent.approval_mode` does not reach dashboard chats | true (fixed, matches (a)) | only channel dispatchers and app turns read it (`K/slack/events_queue.py`, `K/discord/gateway.py:73`); nothing under `K/dashboard/` | - |
| 4 | Option C: Cmd+K rows naming it make Install and Sync fail | true (fixed) | the owner's 4 errors on 5346c2b; `K/apps/manifest.py:840-859` | - |
| 6 | `agent.role_models` has no effect on app runs | true (fixed, matches (c)) | `K/config/sections_agent.py:115-130`; `K/config/loader.py:547-620` has no role tier | - |
| 8 | clone anyway; the git-URL install has no test-data | true (fixed) | `--subdirectory dental-crew` copies one folder; `test-data/` is a sibling | - |
| 8 | "GitHub main is pushed after each finished change" | **wrong** | `git log origin/main -1` = `2710dac` (local ref, not fetched); 0.3.4 (`509d73b`) is not on GitHub | state it as a step ("push main after each change"), or say "GitHub has 2710dac, app 0.1.0" |
| 8 | header "app commit 509d73b" | true | `git diff --quiet 509d73b b696d01 -- dental-crew` | - |
| 9 | run record: state, times, error, reply start, agent, session key via `GET /runs`, `/runs/{id}` | true | `backend/engine.py:95-105`; `backend/routes.py:635-652` | - |
| 9 | run folder: prompt, expect, done, inbox draft | true | `~/.kiro/crew/apps/dental-crew/data/runs/` (16 folders); `data/inbox/` | - |
| 9 | app audit rows: run_start, note_add, decisions, refusals | true | `backend/core.py:60-66`; `security_events.jsonl`: `dental-crew.run_start` x6, `.note_add` x4 | - |
| 9 | transcript in `~/.kiro/sessions/.../messages.jsonl`; gateway log ties `dental-crew-R-` to `sess_` | true, but rarely | 25 transcripts hold "Run id: R-"; only 1 gateway.log line names both (`session=dental-crew-R-0a3fa8d2ec48 sid=sess_f20bd889...`) | add "only when a turn is cut; else search for the Run id" |
| 9 | gateway log, `kirocrew logs -f`, app writes via `ctx.logger` | true | `~/.kiro/crew/gateway.log` | - |
| 9 | security events: each tool OK | true | `app.unowned_no_implicit_trust`, `auto_approved`, `rejected` rows | - |
| 9 | kiro-cli log `$TMPDIR/kiro-log/kiro-chat.log` | true | `K/agent_scratch.py:55,180-181` | - |
| 9 | `/api/status`, `/api/system` | true | `K/dashboard/routes/realtime.py:45-46` | - |
| 9 | `/api/usage/turns?slot=`: tokens, credits, cost, duration, model, stop reason; rows app-stamped | true | `K/dashboard/routes/system.py:130`; `K/dashboard/handlers/telemetry.py:1646-1670` (row-level app isolation); row keys include `input`, `output`, `credits`, `cost`, `duration_ms`, `model`, `stop_reason`, `app` | - |
| 9 | 0 usage rows for AI-button runs; dental-analyst chats have them | true | `~/.kiro/crew/usage/tokens/*.jsonl`: 348 rows, 0 with slot `dental-crew-R-`, 0 with `app=dental-crew`, 5 with agent `dental-analyst` (14 runs exist) | - |
| 9 | `useAppEvents` + `permissions.events`; app-turn slots "not checked" | true, labeled | [SDK](https://kiro.dev/docs/crew/apps/sdk/); [manifest](https://kiro.dev/docs/crew/apps/manifest/) `permissions.events` | - |
| 9 | local metrics `~/.kiro/crew/metrics/*.jsonl`, "on here", cost "-" | **wrong (missing cost)** | `K/config/sections_telemetry.py:30-58`: while recording is on, the public build also sends the reviewed product metrics to Kiro telemetry after the privacy notice. `telemetry.enabled` is unset, which means on by default; 3 shards exist | Cost: "product metrics go to Kiro (no prompts, files or credentials); off in Settings → Privacy". The cloud box already hints at it |
| 9 | traces: off here; `~/.kiro/crew/traces`; no prompt text | true | `sections_telemetry.py:141-155`; `traces_enabled` False; folder absent | - |
| 9 | OTLP export: not set; data leaves the Mac | true | `sections_telemetry.py:98-140,157-175`; no endpoint set | - |
| 9 | `ctx.turns.run` returns text only | true | `K/apps/agent_turn_sdk.py:280-300` | - |
| 7 | sign-in used for model calls: "not traced in code" | labeled | unchanged | - |

No line tells the owner to loosen approvals, permissions or privacy. Traces and OTLP show their cost ("data leaves the Mac"). A new `permissions.api` or `events` grant is shown as a cost.

## Look

| check | result |
|---|---|
| self-contained | no `<link>`, `<img>`, `src="http"`, `@import`, `url(http)` |
| network requests / console errors | 0 / 0 |
| keyboard | ArrowRight walks 9 tabs, `#t-tele` included; End → `#tele`; Home; ArrowLeft wraps; `#mcp` deep link |
| 360 px, light and dark | page never wider than the viewport. The tab 9 tables scroll sideways inside their box: at 360 px the Cost column is cut ("not checke", "data leaves the Mac") until scrolled (`/tmp/hiwcheck-2/dark-360-tele.png`). Low: let the cells wrap |
| print | 10 panels |

## Unchecked points

- **AI-button runs and app events:** not settled. The page labels it ("app-turn slots not checked"). Keep the label.
- **Kiro sign-in for model calls:** not settled. Tab 7 labels it "not traced in code". Keep the label.
