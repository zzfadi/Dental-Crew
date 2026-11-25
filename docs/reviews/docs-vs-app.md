# Dental Crew vs the Kiro Crew apps docs

Date: 2026-11-24. App: `dental-crew/` version 0.4.0 (main 70b4e88). This file holds the full rows behind `docs/how-it-works.html`. The 0.3.4 version is in git at `de4d2e0`.

Docs (the same 4 pages the 0.3.4 notes read with web_fetch on 2026-11-24; this 0.4 pass did not fetch them again):

| Short | Page | URL |
|---|---|---|
| O | Apps overview | https://kiro.dev/docs/crew/apps/ |
| F | Build your first app | https://kiro.dev/docs/crew/apps/build-first-app/ |
| M | Manifest reference | https://kiro.dev/docs/crew/apps/manifest/ |
| S | SDK / API reference | https://kiro.dev/docs/crew/apps/sdk/ |

Repo cites are `path:line` under `dental-crew/`. Facts come from the 0.4 code; where `docs/design/V0.4-SPEC.md` differs, the code wins. Groups: 1 Used directly, 2 Built ourselves, 3 Under-used, 4 Not used ("need: yes/no"). "Not on the 4 pages" rows have no group and are unchecked.

## 0.3.4 -> 0.4

| Part | 0.3.4 | 0.4 | 0.4 cite |
|---|---|---|---|
| Run engine | one asyncio task per run on `ctx.turns.run` | one host job per run (`ctx.job.start_async`), its runner drives the turn on the gateway loop; cancel via `ctx.job.cancel_async`; a live run at start becomes `failed/interrupted` | `backend/engine.py:183-211`, `:213-228`, `:392-405`, `:407` |
| Live state | each screen polled its own run while mounted | one run store at the app root: `GET /runs` on mount, focus, route change; 3 s while live, else 30 s | `ui/src/index.tsx:100-104` |
| Saves | MCP store server; agent called a save tool; owner approved each save | reply ends with one json block; backend parses the last one, runs the same checks, stores a draft | `backend/engine.py:73`, `:305` |
| Settings | own `GET/PUT /settings` in the app store | gateway `GET/PUT /api/apps/dental-crew/config` (`setup.configSchema`); backend reads `data/config.json` and re-checks it on every use | `app.json:58`, `ui/src/api.ts:43`, `backend/store.py:285` |
| Chats | 4 Command Bar rows, a panel tab, "Ask in chat" buttons | no chats in the app path; "Open debug chat" in the owner-only debug view | `ui/src/debug.tsx:55`, `backend/routes.py:657` |
| Data | demo practice seeded on first start | starts empty; first 0.4 start moves old data to `data/backups/pre-0.4-<time>/`; owner loads the test practice from `test-data/` | `backend/store.py:254`, `backend/routes.py:677` |
| Model per action | one agent, `model: auto` | backend picks the agent: `reader-vision` claude-sonnet-5.5, `reader-text` claude-haiku-4.5, one-shot `kirocrew-lite` and `dental-debug` `auto` (claude-opus-5.5 on this host). Agent-file pin wins on `kas` (`docs/reviews/pre-check-0.4.md`) | `backend/engine.py:26`, `agents/reader-vision.json:8`, `agents/reader-text.json:8` |
| Ask Kiro | a chat on `dental-analyst` | an in-page `ask` run on `run_oneshot` | `backend/engine.py:262` |

## Group 1: used directly

| Feature | Docs | How we do it | Fit |
|---|---|---|---|
| Identity fields | M Required fields | `app.json:2-5` | All set, 0.4.0 |
| Recommended fields | M Recommended fields | `app.json:6-12` | All but jobFamilies |
| agents | M Resources; F 4. Write the agent | `app.json:30`, `agents/*.json` | 3 agents, read tools only |
| skills | M Resources; F 5. Write the skill | `app.json:35` | 4 skills incl. dental-crew-dev |
| ui page | M ui; F 6. Build the UI | `app.json:41`, `ui/vite.config.ts` | One page; mock swapped out of dist |
| backend.hooks | M backend.hooks | `app.json:51`, `backend/hooks.py:17`, `backend/routes.py:68` | In-gateway routes and startup |
| permissions (api, storage, jobs, network false) | M Permissions | `app.json:14-22` | Least set; no events |
| agentReadOnlyDirs | M Keep agents from writing an app's folders | `app.json:24` | kv, runs, jobs, backups sealed |
| contributes.fileMenuItems | M contributes.fileMenuItems | `app.json:72-77`, `backend/routes.py:611` | "Read X-ray" opens Imaging |
| setup.configSchema + config route | M setup; S Gateway REST endpoints, apps | `app.json:58`, `ui/src/api.ts:43-44` | test_data_root; re-checked on use |
| useAppApi get/post/put/patch/del | S Hooks; F 3. Write the UI page | `ui/src/index.tsx:38`, `ui/src/api.ts:87` | No request() |
| useTheme, useNotify, useNavBadge | S Hooks | `ui/src/index.tsx:39-41` | Host look, toasts, draft badge |
| useChatLauncher | S Hooks | `ui/src/debug.tsx:55` | Debug chat only |
| Shared UI components | S Shared UI components | `ui/src/ask.tsx:4`, `ui/src/debug.tsx:5` | Host look |
| Security helpers (scrub, audit) | S App security helpers | `backend/engine.py:274`, `backend/core.py:64` | Replies scrubbed, writes audited |
| Apps that act on sessions | O Apps that act on sessions | `backend/engine.py:262-266` | One turn per run |
| Lifecycle mode | M Lifecycle & resource management | `app.json` (default) | Gateway |
| Validation, forward compat | M Validation rules; M Forward compatibility | `app.json:2-3`, `:13` | Passes; keeps U fields |
| Full-stack type | O App types | `app.json:30-77` | Agents, skills, page, hooks |

## Group 2: built ourselves

| Docs feature | Docs | Our version | Cite |
|---|---|---|---|
| Agent runtime (dispatchAgentAsync, getTaskResult) | S Agent runtime | Own run record v2 around `ctx.job` + `ctx.turns` | `backend/engine.py:183-300` |
| useAppEvents (live updates) | S Hooks, WebSocket events | App run store + poll; no bundle dispatches `mc:app:<event>` (spec row 9) | `ui/src/index.tsx:100-104` |

## Group 3: under-used

| Feature | Docs | Ours | Left off |
|---|---|---|---|
| permissions | M Permissions | `app.json:14-22` | events, mcpTools, memory (need: no) |
| setup | M setup | `app.json:58` | Scripts (onInstall...); dist is committed |

## Group 4: not used

| Feature | Docs | Why |
|---|---|---|
| mcpServers | M Resources | need: no. Removed in 0.4; replies carry the result |
| contributes.commands | M contributes.commands | need: no. Removed in 0.4 (no chats) |
| contributes.panelTabs | M contributes.panelTabs | need: no. Removed in 0.4 |
| dependencies | M Dependencies | need: no. Nothing spawns python3 now |
| Context injection | S Context injection | need: no. No chats to inject into |
| useNavigate | S Hooks | need: no. Panel tab gone |
| useAppInfo | S Hooks | need: no |
| Models client | S Models | need: no. Agent file picks the model |
| sops, crons, Backend process, sessionControls, platform, openCommand | M | need: no |
| Store listing, Hero images | M | need: no. Local install |
| Python client, Chat slots, Subagents, Cron client, Lessons, Notifications, Approvals, MCP client, Agent install, Gateway config, getAppDataDir, Memory, Proxy auth, AppManifest, AppLifecycle, Errors | S | need: no |
| Chat text, Library Launchpad, Dev mode, Import plugin, Registry install, Other app types | O | need: no |

## Not on the 4 pages (unchecked, no group)

| What we use | Nearest docs | Cite |
|---|---|---|
| `ctx.job` (register, start_async, get, cancel_async) | M Permissions (jobs) | `backend/engine.py:152-211` |
| `ctx.turns.run`, `ctx.turns.run_oneshot` | S Agent runtime | `backend/engine.py:262-266` |
| `ctx.require_owner` | S App security helpers | `backend/routes.py:642-644` |
| `ctx.storage`, `ctx.data_dir`, `ctx.logger` | S App storage | `backend/core.py:40`, `backend/store.py:189-208` |
| `permissions.agentTurns` | O Apps that act on sessions | `app.json:20` |
| `defaultEnabled` | M Forward compatibility | `app.json:13` |
| `openChat` with `autoSend` | S Hooks | `ui/src/debug.tsx:55` |
| Agent JSON `resources` (skill://) | F 4. Write the agent | `agents/reader-vision.json:9` |
| Skill `app:` and string `triggers` | F 5. Write the skill | `skills/*/SKILL.md:3-5` |

## Row count

| Group | Rows |
|---|---|
| 1 Used directly | 19 |
| 2 Built ourselves | 2 |
| 3 Under-used | 2 |
| 4 Not used | 13 (need yes: 0) |
| Not on the 4 pages | 9 |

Test data is SYNTHETIC. Findings are for dentist review only. Demo only, not FDA-cleared.
