# Plan review: Dental Crew 0.4

Non-author, read-only. Main de4d2e0, installed 0.3.4. Package paths are under the installed `kiro_crew/`.

Counts: holds 3, fails 4, unknown 1.

## Premises

| # | Verdict | Evidence | Plan change |
|---|---|---|---|
| P1 runtime from hooks | fails as named | `dispatchAgentAsync`/`getTaskResult` belong to standalone `kirocrew-client` and read `.app_secret` (SDK page). In hooks the runtime is `ctx.turns.run` (apps/agent_turn_sdk.py:280) with `permissions.agentTurns` plus the owner's trust grant (Apps page). We already call it (dental-crew/backend/engine.py:156). | Keep `ctx.turns`. Swap our run table for `ctx.job` (`permissions.jobs`, job_sdk.py:1-8; manifest page). |
| P2 task events | fails | `task_update`/`task_complete` come only from Slack and Mochi (slack/client.py:945), never from app turns. Apps publish with `ctx.events.publish`, gated by `permissions.events` (apps/event_bus.py:50-62; context.py:289). | Backend publishes its own `run_update` event. The page subscribes and refetches on mount. |
| P3 image + skills | holds (own agent) | The prompt is text only. The agent opens the X-ray by full path with `read`, and skills load from agent `resources` (dental-crew/agents/dental-analyst.json). With the default agent, skill loading is unknown. | Keep an app agent with `read` and our skills. |
| P4 text-result save | holds, with a limit | It drops the MCP save tool and its prompt. Reads still pass the hook gate. `auto` mode applies only to the app's own agent (agent_turn_sdk.py:12-21). | Keep the default. Probe: count bell prompts per run. |
| P5 who runs, model | fails | No agent means the host default template (agent_turn_sdk.py:147), which is not own, so every tool call asks. `run()` has no model option (:280-287). `run_oneshot` uses `kirocrew-lite`: cheaper, no tools, no image (:422-427). | Model per action needs one app agent file per model. Use oneshot for text-only actions. |
| P6 manifest fields | fails in part | `configSchema`: holds (manifest page). Hooks read `ctx.config` (context.py:353); `getAppConfig` is the REST client. `injectContext` needs a chat slot, so it fails here (SDK page). `agentReadOnlyDirs` covers only `apps/<name>/data/`, not test-data (manifest page). `fileMenuItems` and `dependencies.commands` hold (manifest page). | Put patient context in the prompt. Protect `data/`. Allowlist the posted path. |
| P7 Cmd+K | holds | Each command opens a new chat (manifest page, contributes.commands). | Drop all 4 commands and the panel tab. Ask Kiro becomes an in-page run. |
| P8 hidden debug view | unknown | Not on the 4 docs pages. The package has `permissions.chatSlots` + `hiddenSessions` (apps/chat_slot_sdk.py:1-8; hidden_sessions.py:1-10; manifest_sections.py:724-732). | Spec probe: a debug run in a hidden slot, transcript read on demand. Fallback: store the scrubbed reply. |

## Plan flaws

1. Points 3 and 6 clash. Model choice and prompt-free tools need app agent files (P4, P5). Ship them as backend-only agents.
2. Step 3 will hand work back and forth unless the spec freezes three things: the event name, the run record shape, and the `permissions` block.
3. Probes need an installed app. Use a scratch `dental-probe`, never `dental-crew`.
4. New permissions (`jobs`, `events`, `chatSlots`, `hiddenSessions`) may need the owner's trust grant again after Update. The plan has no step for it.
5. Update-route risk. Removing agents, commands and the MCP server changes what Update reconciles. The pre-check must run `_validate_source_path` on an archive copy and show the harness fails on 5346c2b.
6. Events reach every dashboard client (event_bus.py:72-80). Send ids and states, no patient text.
7. Data risk. The Job SDK writes `data/jobs/` beside `runs.json` and drafts. No migration or backup step exists.
8. No live check after Sync. Add owner presses per action.

## Top 5 plan changes

1. Keep `ctx.turns`, and swap only our run table for `ctx.job`. Use `ctx.events` for live state.
2. Keep app agents as backend-only files, one per model, with no `@store` tool. Use `run_oneshot` for text-only actions.
3. Remove `contributes.commands` and `panelTabs`. Put the debug view behind `chatSlots`+`hiddenSessions` after a probe.
4. The spec freezes events, run shape and permissions, then probes prompt count, image read, event delivery and hidden slot.
5. Before Sync, back up `~/.kiro/crew/apps/dental-crew/data/`, migrate `runs.json`, plan the re-grant and a live check.
