Spec OK: yes

Diff re-check vs /tmp/v04-spec-fix1/V0.4-SPEC.before.md. Read-only. K = installed `kiro_crew/`.

## 1. Answers in the spec

| Label | Held | Evidence |
|---|---|---|
| H1+H2 | yes | Draft app.json has no `events`, no `/config`, no publish; p2 A 0 errors. §2: store in index.tsx, fetch on mount/focus/route change, 3 s live / 30 s visible. |
| M1 | yes | Row 7 and §5 say path in text; agent_turn_sdk.py:280-287. |
| M2 | part | Short names: :114-139 holds. Model cite is wrong for this host (check 4). |
| M3 | yes | One line under the table. |
| M4 | yes | §4 body and reply match the bundle. |
| M5 | yes | hooks_integration.py:982-988 runs `reconcile_all` after the enable loop. |
| M6+M7 | yes | §9 steps 1-6 in order; `pre-runs-v2`; undo with `/.`. |
| M8 | yes | Body fields match routes.py:556-620; 202 `{run}`; `GET /runs` `limit/patient_id/state` (:635-644); `output.kind` matches engine.py; `job_status` matches job_sdk_records.py:26-37. |
| M9 | yes | `require_owner` is at context.py:187-210 (calls `require_owner_dashboard_request`, 403 `owner_only`). |
| L1-L4 | yes | No `dependencies`; labels in §6; rows 18-19 relabelled; §8 ownership. |

## 2. Unasked changes

- §8 lost the backend task list.
- §8 also lost most UI tasks.
- §3 lost "no write or MCP tools", the `skill://` form, and "never writes app data" (dental-debug).
- §7 lost "agentReadOnlyDirs cannot seal config.json"; §1 lost "data/inbox left alone".
- The D6 line (`ctx.config` = manifest extras, hooks_integration.py:379) was replaced, not kept.
- Row 1 lost "debug chat only from debug view"; §6 still says it.

## 3. New claims

- `/*` covers `/config`: yes. On the server, `_app_owns_path` (token_auth_app_scope.py:161-183) and `_api_pattern_matches` (:197-213). On the client, `iQ`.
- `ctx.require_owner` from an app route: yes. It is a context method; our handlers get `request` (routes.py `start_run(app, request, body)`).
- Run store aims at the real cause: yes. `RunFlow` keeps `run` in `useState` and polls in its own effect (shared.tsx:145-162), and the hash router unmounts it.
- Contract enough to build in parallel: yes, with gaps. HTTP list omits `item_not_planned`, `not_in_manifest`, `confirm_required`, `already_attached`, `not_accepted`, 413 `too_large`. /health omits `synthetic`. How `RunFlow` picks its run from the store (action + target) is not named.

## 4. Point 6 provider

- This host: `agent.acp_backend = kas`. Neither kiro-cli nor claude_code, so agent_state.py:16-17 does not apply.
- Model ladder for every surface (session_parts/policy.py:345-364), highest first: crew pin, template pin, `apps.<name>.model`, global `agent.model`, then the installed agent file. The agent file is last.
- I did not read those settings. Per-action models work only if no higher tier pins a model and KAS serves the pinned id. Unproven here; §9 step 5 records the model per run.

## 5. New High

None. M1 below would be High if the live check shows one model for both readers.

## Findings

**M1. Medium. Model per action unproven on `kas`.** Fix: in §3, cite policy.py:345-364 and `acp_backend=kas`. Name the fallback if the live check shows one model.

**M2. Medium. §8 task lists dropped.** Fix: restore the backend and UI task lists from the before copy, minus events.

**L1. Low. Contract gaps** (check 3). Fix: add the 6 codes, `synthetic`, and the store match key.

**L2. Low. Agent and data-folder lines dropped.** Fix: restore "no write or MCP tools", `skill://` form, dental-debug "never writes app data", the config.json seal note, and the D6 line.

**L3. Low. Undo leaves 0.4 files.** `git checkout de4d2e0 -- dental-crew` keeps added files (reader-*.json, dental-crew-dev) and dirties main. Sync reads only the repo folder, so a worktree will not do. Fix: note that 0.3.4's app.json does not list the extras, and add `git checkout main -- dental-crew` once the undo is done.

Not checked: KAS use of agent-file model; live runs.
