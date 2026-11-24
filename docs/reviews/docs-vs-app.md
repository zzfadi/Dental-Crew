# Dental Crew vs the Kiro Crew apps docs

Date: 2026-11-24. App: `dental-crew/` at version 0.3.4 (main 9675d22).

Docs read with web_fetch in full mode on 2026-11-24:

| Short | Page | URL |
|---|---|---|
| O | Apps overview (updated October 12, 2026) | https://kiro.dev/docs/crew/apps/ |
| F | Build your first app (updated August 4, 2026) | https://kiro.dev/docs/crew/apps/build-first-app/ (link taken from the overview's subpage list) |
| M | Manifest reference | https://kiro.dev/docs/crew/apps/manifest/ |
| S | SDK / API reference | https://kiro.dev/docs/crew/apps/sdk/ |

Section names are the page headings. Repo cites are `path:line` under `dental-crew/`.

Groups:

1. Used directly: we use the documented field or API as documented.
2. Built ourselves: we wrote our own version of something a documented field or API already gives.
3. Under-used: we use it but leave documented parts unused that would help this app.
4. Not used: documented, and we skip it. Each row says "need: yes/no".

"unchecked" marks a guess that no page confirms.

## Group 1: used directly

| Feature | Docs page + section | Group | How we do it | Fit |
|---|---|---|---|---|
| Identity fields (name, version, displayName, description) | M: Required fields | 1 | `app.json:2-5` | All four set; kebab-case name, semver version. |
| Recommended fields (author, license, minKiroCrewVersion, tags) | M: Recommended fields; O: Version compatibility | 1 | `app.json:6-12` | All set but jobFamilies, which this app does not need. |
| agents | M: Resources; F: 4. Write the agent | 1 | `app.json:20-22`, `agents/dental-analyst.json:1-18` | One agent with read-only tools plus the store MCP. |
| skills (SKILL.md with triggers) | M: Resources; F: 5. Write the skill | 1 | `app.json:23-27`, `skills/dental-image-analysis/SKILL.md:1-6` | Three skills. Our triggers are one comma string; F shows a YAML list (unchecked whether both load). |
| mcpServers | M: Resources | 1 | `app.json:45-50`, `backend/mcp_server.py:104` | One stdio server; writes only `data/inbox/{run_id}.json`. |
| ui (entry, pages) | M: Frontend UI / ui; F: 6. Build the UI | 1 | `app.json:28-37`, `ui/vite.config.ts:5-20` | One page; host modules kept external as F says. sidebar and iconUrl left at defaults. |
| backend.hooks (routes, on_startup, on_shutdown) | M: backend.hooks | 1 | `app.json:38-44`, `backend/routes.py:67`, `backend/hooks.py:17`, `backend/hooks.py:47` | In-gateway routes, seed on startup, cancel runs on shutdown. |
| contributes.panelTabs | M: contributes.panelTabs; S: App UI contributions | 1 | `app.json:89-98`, `ui/src/panel.tsx:13-15` | One "Patient" tab, own bundle `dist/panel.mjs`. |
| Lifecycle and resources modes | M: Lifecycle & resource management; O: Two lifecycle modes | 1 | `app.json` (fields absent, so "gateway" default) | The simplest mode; Crew registers agents, skills and MCP. |
| Validation rules | M: Validation rules | 1 | `app.json:2-3`, `backend/tests/test_backend.py:1231` | Name and version pass; a test parses app.json with AppManifest. |
| Forward compatibility | M: Forward compatibility | 1 | `app.json:13`, `app.json:17`, `app.json:58` | We rely on fields these pages do not name: defaultEnabled, permissions.agentTurns, commands[].agent (unchecked). |
| App type: full-stack | O: App types / Full-stack app | 1 | `app.json:20-50` | Agent, skills, UI page, backend hooks and MCP, as in the full-stack example. |
| Apps that act on sessions | O: Apps that act on sessions | 1 | `app.json:17`, `backend/engine.py:156-158` | Our runs start agent turns; that agentTurns is this trust grant is unchecked. |
| useAppApi | S: Hooks; F: 3. Write the UI page | 1 | `ui/src/index.tsx:48`, `ui/src/api.ts:74`, `ui/src/panel.tsx:13` | All UI calls go through it, scoped by permissions.api. |
| useTheme | S: Hooks | 1 | `ui/src/index.tsx:49`, `ui/src/panel.tsx:15` | Light and dark follow the host. |
| useNotify | S: Hooks | 1 | `ui/src/index.tsx:50`, `ui/src/index.tsx:89` | Toasts, plus our own live region for screen readers. |
| useNavBadge | S: Hooks | 1 | `ui/src/index.tsx:51`, `ui/src/index.tsx:90-91` | Badge = draft count, refreshed every 30 s. |
| useNavigate | S: Hooks | 1 | `ui/src/panel.tsx:14`, `ui/src/panel.tsx:55` | Panel tab opens the patient page. |
| useChatLauncher | S: Hooks | 1 | `ui/src/index.tsx:52`, `ui/src/index.tsx:110-115` | "Ask Kiro" opens a chat with the dental agent, autoSend false. |
| Shared UI components | S: Shared UI components; F: Shared UI Components | 1 | `ui/src/screens-clinical.tsx:3`, `ui/src/screens-front.tsx:3`, `ui/src/halloween.tsx:3` | Card, Btn, Input, StatCard, Toggle, MarkdownRenderer and more. |
| App security helpers (ctx.scrub.outbound, ctx.audit.record) | S: App security helpers | 1 | `backend/engine.py:166`, `backend/core.py:64-66` | Reply excerpt scrubbed; every write and denial audited. |
| App storage | S: App storage; M: Permissions (permissions.storage) | 1 | `app.json:16`, `backend/store.py:163-171`, `backend/hooks.py:20` | JSON store over ctx.storage in the app data folder. |

## Group 2: built ourselves

| Feature | Docs page + section | Group | How we do it | Fit |
|---|---|---|---|---|
| Agent runtime (dispatchAgentAsync, getTaskResult) | S: Agent runtime | 2 | `backend/engine.py:95-170`, `backend/engine.py:283-306` | Own run records, timeouts, cancel and restart sweep around ctx.turns.run, which these pages do not name (unchecked). |
| Config (setup.configSchema, getAppConfig / setAppConfig, GET/PUT /api/apps/{name}/config) | M: setup; S: Config, App storage, Gateway REST endpoints — apps | 2 | `backend/routes.py:152-175` | Our one setting (test-data folder) lives in our own store and routes. |
| Context injection (injectContext) | S: Context injection | 2 | `backend/routes.py:178-197`, `ui/src/panel.tsx:36`, `ui/src/index.tsx:110-115` | Own /context route polled by the panel; chat gets a text header in the first message instead. |

## Group 3: under-used

| Feature | Docs page + section | Group | How we do it | Fit |
|---|---|---|---|---|
| permissions (api, storage, network set; events, mcpTools, memory, jobs not set) | M: Permissions; O: Permissions (advisory today) | 3 | `app.json:14-19` | events is unset, so useAppEvents could not replace our run polling. |
| contributes.commands (autoSend unused) | M: contributes.commands | 3 | `app.json:52-88` | Two commands interpolate {argument}, the case where M allows autoSend; users must press send. |

## Group 4: not used

| Feature | Docs page + section | Group | How we do it | Fit |
|---|---|---|---|---|
| agentReadOnlyDirs | M: Keep agents from writing an app's folders | 4 | none (`backend/mcp_server.py:4-6` says MCP never writes `data/kv/`) | need: yes. Sealing `kv` keeps agents from editing patient records by mistake. |
| contributes.fileMenuItems | M: contributes.fileMenuItems | 4 | none | need: yes. A "Read X-ray" row on .jpg/.png files fits; needs a new endpoint. |
| dependencies (commands) | M: Dependencies | 4 | none (`app.json:47` runs python3) | need: yes. Declaring python3 blocks install early instead of a silent MCP failure. |
| useAppEvents and event types (task_update, task_complete, approval, ...) | S: Hooks, WebSocket events; F: 3. Write the UI page | 4 | none (`ui/src/shared.tsx:151-162` polls every 2-5 s) | need: yes. Could replace polling; which events our runs emit is unchecked. |
| sops | M: Resources | 4 | none | need: no. Skills cover the procedures. |
| Store listing (repo, iconPath, screenshots, highlights) | M: Store listing | 4 | none | need: no. Local install, not published. |
| Hero images | M: Hero images | 4 | none | need: no. Only shown in Discover. |
| crons | M: crons; F: Adding a cron job | 4 | none | need: no. Every run starts from a button. |
| Backend process (entryPoint, port, healthCheck, routes, type) | M: backend; F: Adding a backend | 4 | none (`app.json:38-44` uses hooks) | need: no. Hooks run in the gateway. |
| contributes.sessionControls | M: contributes.sessionControls | 4 | none | need: no. The panel tab shows the patient. |
| setup scripts (onInstall, onUpdate, ...) | M: setup; F: Adding a lifecycle hook | 4 | none (`ui/dist/index.mjs` is committed) | need: no. Nothing to build on install. |
| platform | M: Platform | 4 | none | need: no. The default macos, linux fits. |
| openCommand | M: Open command | 4 | none | need: no. The app lives in the dashboard. |
| useAppInfo | S: Hooks | 4 | none | need: no. Nothing reads name or version at run time. |
| Python client (CrewClient, constructor, authentication, connection) | S: Python client, Constructor, Authentication, Connection | 4 | none | need: no. Hooks get ctx in the gateway. |
| Chat slots (createSlot, sendMessage, ...) | S: Chat slots | 4 | none | need: no. useChatLauncher and agent turns cover chat. |
| Subagents (spawn, spawnMany) | S: Subagents | 4 | none | need: no. One turn per run. |
| Cron jobs client | S: Cron jobs | 4 | none | need: no. No schedules. |
| Lessons | S: Lessons | 4 | none | need: no. Rules live in skills and the agent prompt. |
| Notifications client (sendNotification) | S: Notifications | 4 | none | need: no. useNotify covers the page. |
| Approvals (approveAction, setApprovalMode) | S: Approvals | 4 | none | need: no. The owner must approve saves. |
| Models (listModels, setSlotModel) | S: Models | 4 | none (`agents/dental-analyst.json:12` model auto) | need: no. auto is fine for a demo. |
| MCP servers client | S: MCP servers | 4 | none | need: no. mcpServers in app.json does it. |
| Agent and skill install (Node.js) | S: Agent & skill install | 4 | none | need: no. The manifest does it. |
| Gateway config | S: Config | 4 | none | need: no. App touches no gateway settings. |
| Memory search | S: Memory | 4 | none | need: no. Patient data stays out of shared memory. |
| Proxy authentication (verify_proxy_request) | S: Proxy authentication; O: Reverse-proxy for app backends | 4 | none | need: no. No standalone backend. |
| Gateway REST app endpoints | S: Gateway REST endpoints — apps | 4 | none | need: no. Owner installs from the Library. |
| AppLifecycle, GatewayManager | S: AppLifecycle, GatewayManager | 4 | none | need: no. Install is by hand. |
| Error handling (CrewError) | S: Error handling | 4 | none | need: no. No kirocrew-client calls. |
| Apps sending text into chat | O: Apps sending text into chat | 4 | none | need: no. No MCP App UI. |
| Dev mode | O: Dev mode; F: 8. Iterate | 4 | none (`ui/harness` is our own mock test page) | need: no. The harness covers UI checks. |
| Import a plugin package | O: Import a plugin package | 4 | none | need: no. Built as a Crew app. |
| Federated and registry install | O: Federated app model, Discover apps by source | 4 | none | need: no. Private repo, local install. |
| Agent-only and self-managed app types | O: App types | 4 | none | need: no. We are full-stack. |

## Row count

| Group | Rows |
|---|---|
| 1 Used directly | 22 |
| 2 Built ourselves | 3 |
| 3 Under-used | 2 |
| 4 Not used | 35 (need yes: 4) |
| Total | 62 |

Demo notes: all patient data is SYNTHETIC. Findings are for dentist review only. Demo only, not FDA-cleared.
