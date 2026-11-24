Facts OK: no

# Fact check: docs/how-it-works.html (b1ab00b)

Non-author check, 2026-11-24 12:14-12:45 PST, read-only. Commit `b1ab00b` changes only `docs/how-it-works.html` (594 lines). `dental-crew/` is unchanged since 509d73b. Gateway functions were run with the gateway python and `PYTHONDONTWRITEBYTECODE=1`. The author's `/tmp/hiw-check/*.py` and `shoot.js` were read first: they only read. They were re-run, with screenshots in `/tmp/hiwcheck-r/`. `K` = `.../site-packages/kiro_crew`.

Counts: 4 wrong, 0 unlabeled unchecked. All 8 questions are answered.

## Claims

| tab | claim (short) | verdict | evidence | fix |
|---|---|---|---|---|
| 1 | agent copied to `~/.kiro/agents/dental-crew--dental-analyst.json`, store MCP inside | true | installed file `mcpServers.dental-crew:store` | - |
| 1 | skills "copied" to `~/.kiro/crew/skills/dental-crew/` | **wrong** | `ls -la`: 3 symlinks into `~/.kiro/crew/apps/dental-crew/skills/` (`K/apps/bridges_skills.py`) | "linked (symlinks into the installed app)" |
| 1 | backend runs in the gateway as in-gateway hooks | true | app.json `backend.hooks`; SDK page "In-Gateway hooks" | - |
| 1 | at most 2 AI runs at once | true | `backend/engine.py:23` `MAX_ACTIVE = 2`, `:79` | - |
| 2 | 12 features in use; panel tab "Patient"; 4 Cmd+K rows; network false; no `useAppEvents` | true | `dental-crew/app.json` panelTabs, commands, permissions; grep `ui/src` | - |
| 2 | docs gap: SDK and manifest pages do not list `ctx.turns` / `agentTurns` | true | [SDK](https://kiro.dev/docs/crew/apps/sdk/), [manifest](https://kiro.dev/docs/crew/apps/manifest/) (0 matches) | - |
| 3 | `agent.approval_mode`: `auto` (default) or `interactive`, restart needed | true | `K/config/sections_agent.py:96-106` | - |
| 3 | this Mac uses `auto` | true | `KiroCrewConfig.load().agent.approval_mode` | - |
| 3 | Ask Kiro / Cmd+K fill text, not sent | true | `ui/src/index.tsx:115` `autoSend: false`; app.json commands have no `autoSend` | - |
| 3 | chat has no run id, so saves refuse | true | `backend/mcp_server.py:84-93` `unknown_run` | - |
| 3 | app-turn approval chain: gate, grant, own+auto, bell, 180 s | true | `K/slack/gateway_runtime/turn_approvals.py:140-145,264-296,466-481`; `service_boot.py:703-706`; `dashboard_state.py:1056` | - |
| 3 | auto in a dashboard chat: "not checked" | labeled | settled below (a) | add the answer |
| 4 | own agent: long name no, short name yes; chat finds short name only | true | `_is_own_agent`, `_materialized_kiro_agent` run on this Mac | - |
| 4 | `_spawn_denial` lets all 3 names run | true | `/tmp/hiw-check/spawn.py`: `None` for each | - |
| 4 | FIX-0.3.4.md:32 had it backwards | true | pre-check-0.3.4.md finding 1 | - |
| 4 | Option C: "Cmd+K rows get dropped" | **wrong** | `AppManifest.validate` refuses the whole install or Update when a command names a non-own agent: the owner's 4 errors on 5346c2b (`K/apps/manifest.py` `_declared_agent_names`) | "Cmd+K rows that name it make Install/Sync fail; remove `agent` from those rows" |
| 4 | Option B under auto: no save prompt | true, labeled "your call" | `turn_approvals.py:285-297`, needs policy to allow `trust` | - |
| 5 | 4 save tools; refuses unknown run, wrong action, closed run, bad draft | true | `backend/mcp_server.py:28-48,81-113` | - |
| 5 | stdlib only, no network, gateway python runs it, finds data from its own path | true | imports `datetime json os sys tempfile`; `mcp_server.py:21-22`; agent file `python3.12 -s` | - |
| 5 | one-shot runs kirocrew-lite, all tools refused | true | `K/apps/agent_turn_sdk.py:12-14,66-68,423-444` | - |
| 5 | Reply JSON "not tested" | labeled | `ctx.turns.run` returns the reply text (`agent_turn_sdk.py:280-300`), so the idea is possible | - |
| 6 | ladder: chat menu, crew pin, agent file, `apps.<app>.model`, `agent.model`, installed defaults, backend | true | `K/config/loader.py:547-620` `resolve_effective_model`; `K/session_parts/policy.py:345-418` | - |
| 6 | both paths get a pinned model today; `apps.dental-crew.model` unset | true | `/tmp/hiw-check/model.py`, `model2.py` (values not printed) | - |
| 6 | `ctx.turns.run` takes no model | true | `agent_turn_sdk.py:280-288` signature | - |
| 6 | `agent.role_models` for app turns: "not checked" | labeled | settled below (c) | add the answer |
| 7 | app calls no cloud API, holds no key; ids from `secrets` only | true | grep `backend/`: `secrets.token_hex` in `engine.py:97,216,224,236,259`; no key or token | - |
| 7 | `network: false` is a promise; gateway only warns on `true` | true | `K/apps/permissions.py:52-53` | - |
| 7 | KAS by default, or kiro-cli | true | `K/config/sections_agent.py:251-256` | - |
| 7 | sign-in used for model calls: "not traced in code" | labeled | (b) below | - |
| 8 | Kiro Crew 0.13.0+ | true | `app.json` `minKiroCrewVersion` 0.13.0 | - |
| 8 | `kirocrew app install <git URL> --ref main --subdirectory dental-crew`; app starts disabled | true | `K/cli_parser_agent.py:1119-1125`; [Publishing](https://kiro.dev/docs/crew/apps/publishing/) | - |
| 8 | "Or skip the clone" with the git-URL install | **wrong** | that install copies only `dental-crew/`. `test-data/` is a sibling (219 files), so step 6 has no folder to pick and every AI button is off | "Clone anyway, for test-data; the git-URL route is for code only" |
| 8 | test-data must be named `test-data` and hold `manifest.json` | true | `backend/core.py:184-217` `check_root` | - |
| 8 | GitHub `main` = 2710dac; local main 31 ahead | **wrong** (stale) | local `origin/main` = 2710dac; `git rev-list --count origin/main..b1ab00b` = 32 (this page's own commit) | "32", or say "at 509d73b" |
| 8 | `data/` stays, git ignores it | true | `.gitignore` `dental-crew/data/` | - |
| 8 | registries, Powers, `kirocrew app import` | true | [Apps overview](https://kiro.dev/docs/crew/apps/) | - |

No line tells the owner to loosen approvals. The "Always allow" row is marked "Loosens", and B is "your call". No line reads as a diagnosis tool. The footer says "for dentist review only".

## Missing answers

None. Tabs 1-8 map to questions 1-8. Q4 ("keep it inside") and Q5 ("ships inside, needed") give clear answers.

## Look

| check | result |
|---|---|
| self-contained | no `<link>`, `<img>`, `src="http"`, `@import`, `url(http)` |
| network requests | 0 (Playwright, light/dark, 1280/360) |
| console errors | 0 |
| keyboard tabs | ArrowRight walks 8 tabs and wraps; Home, End, ArrowLeft work; `#mcp` deep link opens MCP |
| 360 px | no page wider than the viewport, all 8 tabs, light and dark |
| dark | readable (`/tmp/hiwcheck-r/dark-360-agent.png`) |
| no JS | not judged: the harness cannot count sections with JS off (`nojs-1280.png` saved) |

## The author's 4 unchecked points

- **(a) auto in a dashboard chat: settled, it does not apply.** Only channel dispatchers (Slack, Discord, Feishu, WeCom, app turns) read `agent.approval_mode` (`K/slack/events_queue.py` `_configured_approval_mode`, `K/discord/gateway.py:73`). No file under `K/dashboard/` reads it. A dashboard chat uses its own per-session mode and trust (`K/dashboard/chat_turn/tool_approval.py:232-262`, `K/approval_mode_policy.py`). The page may say so.
- **(b) Kiro sign-in for model calls: not settled.** The page already labels it "not traced in code". Keep the label.
- **(c) `agent.role_models` and AI-button runs: settled, no effect.** Its keys are `background`, `subagent` and `subagent_light` (`K/config/sections_agent.py:115-130`). App sessions take their model from `_session_model` -> `resolve_effective_model`, which has no role tier (`K/session_parts/policy.py:345-418`, `K/config/loader.py:547-620`). `background` applies only to Crew's own lite and heartbeat agents (`K/agent_parts/spec_build.py:110-128`).
- **(d) reply JSON instead of the save tool: labeled "not tested".** It is possible, since `ctx.turns.run` returns the reply text. The costs the page lists (no in-turn retry, big replies) are fair. Keep the label.
