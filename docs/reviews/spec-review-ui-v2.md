# Spec review: UI v2 step 1 (e344827)

`K` = installed `kiro_crew/apps` (in `/Applications/KiroCrew.app`).

## Findings

1. **high: MCP args ARE anchored to the app root (R4 wrong).** `K/bridges_mcp.py:186-223` and `:445` rewrite a relative `.py` target under the real app root when the command is a python launcher. Fix: `"args": ["backend/mcp_server.py"]`, drop the absolute path and its shortcut line; integrator checks `~/.kiro/mcp.json` after Update.
2. **high: no live backend before Update; moving the live check is right.** Hooks load only from the installed copy (`K/hooks_integration.py:116,520-534`), behind `app_execution_denied` (`:244-259`); update needs the owner (`K/routes_install.py:78`). Fix: backend builder uses a fake ctx, runs `mcp_server.py` over stdio by hand, and may try prompts in a plain chat on `dental-crew--dental-analyst`.
3. **high: spawn ceiling can refuse every turn.** `ctx.turns.run` first calls `_vet_spawn_governance`, which needs `capabilities.spawn` (`K/agent_turn_sdk.py:158-176`, `subagent_parts/agent_policy.py:283`). Config has no `capabilities` key; default unknown. Fix: integrator's first live turn checks for `AgentTurnRefused`.
4. **medium: one session per patient+action is shared and kept forever.** `run` keeps and appends to the session (`K/agent_turn_sdk.py:291-293`). Two images of one patient share context and can run on one key at once. Fix: key `dental-crew-<image_or_claim_id>-<action>` and one live run per key.
5. **medium: `timeout_secs` excludes session start.** Cold start is outside the budget (`K/agent_turn_sdk.py:300-302`). Fix: track run tasks and cancel them in `on_shutdown`.
6. **medium: `ctx.scrub.outbound` returns `ScrubResult`, not text.** `K/scrub_sdk.py:58-98` (`.text`, `.redacted`). Fix: API §1.4 says store `.text`.
7. **medium: route shape rules missing from API §0.** `register_routes(ctx)` is called sync and must return a `list` (`K/route_registry.py:189,200`); items need attributes `method`, `path`, `handler`, not dict keys (`:43-66`); `handler` is an async aiohttp handler (`:286`). Fix: add to API §0.
8. **medium: Command Bar rows skip the provider notice and the test-data check.** `dental-analyze` takes any path (`kind` is only `url|text`, `K/manifest_contributes.py:211-252`). Fix: prompt says "only paths under test-data/"; subtitle carries the notice.
9. **medium: role is self-chosen.** "You are ▾" lets anyone pick Dr. Molar (API §0 "Acting user"). Fix: About and the Accept button say "Demo roles, not access control".
10. **medium: mock adapter may bundle 6.4 MB of test-data into `dist/index.mjs`.** API §8 uses `import.meta.glob(...?url)`; in Vite lib mode assets are inlined (unverified); `dist/` ships. Fix: UI builder reports `dist` size; keep it under 2 MB.
11. **medium: shared files.** Root `.gitignore` (backend needs `__pycache__/`, `.pytest_cache/`), `README.md` (both will want to document), `docs/API.md` (both read, builders may find bugs), `dental-crew/ui/dist/` (rebuilt after merge). Fix: backend owns `.gitignore` additions; integrator owns README and API changes; builders log API issues in their CHECK file.
12. **low: `autoApprove` is stripped on a governed host** (`K/bridges_mcp.py:1071-1086`, `platform/governance.py:488`). Fix: allow an owner prompt mid-run.
13. **low: panel needs a second Vite entry.** `vite.config.ts` has one lib entry and `emptyOutDir: true`. Fix: `lib.entry: {index, panel}`.
14. **low: "no diagnosis wording" grep hits the fixed disclaimer.** Fix: allowlist it.
15. **low: chat replies (assistant, Command Bar) carry no fact label or SYNTHETIC line.** Fix: agent prompt adds the fact line.

## Confirmed (docs: [manifest](https://kiro.dev/docs/crew/apps/manifest/))

- Agent id `dental-crew--dental-analyst`: `K/agent_turn_sdk.py:114-139` needs the file `<app>--<agent>.json` in `~/.kiro/agents` (present). Command `agent` = `dental-analyst` (`K/manifest.py:833-859`).
- `@dental-crew:store` tool ref and `dental-crew:store` server name: `K/bridges_mcp.py:1023`, `K/bridges_mcp_config.py:160-185`.
- `ctx.turns.run` blocks (`K/agent_turn_sdk.py:280-300`); key `<app>-[A-Za-z0-9._-]{1,400}` (`:225`); no per-app cap found.
- `backend.hooks.routes|on_startup|on_shutdown` names ([manifest](https://kiro.dev/docs/crew/apps/manifest/), `K/hooks_integration.py:116-121`); startup bounded, shutdown awaited (`K/lifecycle.py:460-476`).
- `permissions.storage` → `data/kv/{key}.json` (`K/app_storage.py:4`); `agentTurns` (`K/context.py:334`); `ctx.audit.record(op, outcome, resources=)` always set (`K/context.py:364`, `K/audit_sdk.py:75`); `ctx.scrub` always set (`K/context.py:103`).
- `commands` and `panelTabs` fields; `dist/panel.mjs` resolves under `ui/` (`K/manifest_contributes.py:302-337,573-592`).
- Hooks `useAppApi`, `useTheme`, `useNotify`, `useNavBadge`, `useChatLauncher` and all 15 named components exist (`static/dist/vendor/kirocrew-app-sdk.d.ts:27-130,234-250`).

Not checked: live turn, spawn default, Vite size, Update re-prompt.
