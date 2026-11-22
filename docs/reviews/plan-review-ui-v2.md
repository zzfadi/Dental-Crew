# Plan review: dental-crew UI v2

Checked against kiro.dev/docs/crew/apps (+ manifest, sdk), local docs (apps.md, mcp-apps.md) and code in the installed `kiro_crew/apps/`, plus the meetings, auto-improvement, mochi and ops-mission-control manifests.

## Wrong premises
1. **Backend route.** Both paths are real. A child-process backend sits behind `/apps/dental-crew/api/*` (HMAC `X-Crew-Proxy`). In-process `backend.hooks.routes` sits behind `/api/apps/dental-crew/*`. All four built-ins use the in-process form with `useAppApi`. Fix: use in-process hooks plus `useAppApi`, with `permissions.api: ["/api/apps/dental-crew/*"]`. Drop the HMAC code.
2. **Trust.** App Python runs with full Crew privileges. Adding a backend, or new permissions, widens the grant, so the owner must consent again on update. Fix: give the owner the exact permission list ahead of time.
3. **dispatch_agent_async.** This is a `kirocrew-client` REST call; no dispatch route was found in this build. The in-gateway path is `ctx.turns`, which needs `permissions.agentTurns`, not `sessionApproval`. It runs only the app's own agents on `dental-crew-<id>` keys, with tools gated. Fix: use `agentTurns` and leave `sessionApproval` off.
4. **MCP reaching the agent.** The `agentTools` seam is first-party only, so this app cannot use it. Use an `mcpServers` stdio entry (as mochi does: `kirocrew app mcp <name>`). It registers on enable. Fix: list the tools in `agents/dental-analyst.json` and test one call before building the other four.
5. **contributes.** All exist with these caps: `panelTabs` ≤ 8, `sessionControls` ≤ 2 (`statusPath` returns ok/warn/none), `commands` ≤ 20. A command only opens a chat seeded with a prompt; no app code runs. `mcp-apps.md` covers `ui://` MCP renders, which is a different feature.

## Least-privilege live path
6. **Compare.** Artifacts and app config: no push, and they mix with the owner's data. Session events: `useAppEvents` plus permitted events only show chat progress. Backend + store: one source of truth. Pick: in-process routes, a JSON store in the app data dir, `agentTurns`, and the UI polling one `/runs/{id}`. Keep the MCP server for writes only (`save_*`). `network: false` stays.

## Hand-offs and owners
7. Several workers write `app.json`. Fix: the integrator alone edits it; the others hand over fragments.
8. Nobody owns `docs/API.md` after step 1. Fix: freeze it at the end of step 1 and route any change through the integrator.
9. The synthetic practice is used by both the mock adapter and the seed data. Fix: put one `fixtures/practice.json` in step 1 and have both read it.
10. The UX reviewer's input is not named. Fix: the build must run with the mock adapter first.

## Scope
11. **Real:** Imaging with AI findings (live skill run), Claims (claim-packet), Accept/Reject, the Halloween corner, and the assistant panel.
12. **Mock or static:** Schedule, Today, Patients, Messages.
13. **Cut:** compare view, Universal/FDI toggle beyond labels, cron, `sessionControls`, `panelTabs`, Command Bar.

## Safety
14. Put the fact label on every AI result card, the Imaging screen header and the Claims screen. Link it from the footer.
15. Show a "SYNTHETIC" banner on every screen. Refuse uploads outside `test-data/` until the owner turns them on.
16. A finding stays a draft until the dentist presses Accept. Store who accepted it and when. Nothing reaches a claim unless accepted.
17. CDT codes are ADA-licensed. Show none and invent none; keep the claim-packet rule `[plan, not checked]`.
18. Images go to the model provider, as `FACT-LABEL.md` says. Show this before every run.

Not checked: the `kirocrew-client` dispatch route, live MCP-to-agent wiring, and whether the owner's update re-prompts consent.
