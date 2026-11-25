Ready for the owner's Sync: yes

# Pre-check of Dental Crew 0.4 (v04 f7243d6)

Non-author check, 2026-11-24 18:01-18:15 PST. All runs from my own `git archive f7243d6` at `/tmp/pc04-f7243d6` (bad control: `git archive 5346c2b` at `/tmp/pc04-5346c2b`). Scripts and logs: `/tmp/pc04-check/`. "Yes" covers f7243d6 only. Per the conductor's change sent mid-check, the first-start data code (runs v2 migration, backup) is out of scope; it is being replaced and gets its own diff re-check before Sync.

## Findings

High: none.

Medium
1. Model ladder claim is wrong. `docs/design/V0.4-SPEC.md:77` and `/tmp/v04-reports/backend.md` say `agent.model` beats the agent file, so every reader gets `claude-opus-5.5`. Gateway code says the template's own pin is tier 2, above `apps.<name>.model` and `agent.model` (`kiro_crew/config/loader.py:547-603`, `_agent_tier_model` 485-511, `_resolve_named_agent_model` docstring in `config/loader_config.py:1193-1200`: "the global default must rank below a per-agent pin"). The bridge keeps the short `name`, so `reader-vision` finds `dental-crew--reader-vision.json` (`model` at `dental-crew/agents/reader-vision.json:8`). Probe with the 0.4 agent files: reader-vision -> sonnet 5.5, reader-text -> haiku 4.5. This is what the spec wanted, but the spec text and the live-check expectation must change. Live KAS must still accept those ids.
2. Not reviewed here: first-start data handling (`dental-crew/backend/hooks.py:17-52`, `store.py` 277-363). Sync only the follow-up head, after its re-check.

Low
1. `GET /runs` (`dental-crew/backend/routes.py:593-602`) gives every user `runner: "agent:reader-vision"` and `session_key`. The UI hides them (harness `no_agent_names_in_src`), but agent names do leave the debug view through the API.
2. The "Debug view (owner only)" link shows for all users (`dental-crew/ui/src/screens-front.tsx:274`). Server gate holds: non-owner gets 403 `owner_only` (live check passed).
3. Undo in spec section 9 (`git checkout de4d2e0 -- dental-crew`) leaves the 0.4 agent and skill files in the folder Sync copies. Safer undo below.
4. `question_ok` (`routes.py:493-506`) lets a file name in plain words through ("test-data notes soap 006 md"), a known README limit. Ask runs on `kirocrew-lite` (no tools), so no read follows. 16 path-like inputs refused, 3 plain questions passed.

Checked OK: debug routes call `ctx.require_owner` (`routes.py:642-674`, host code `apps/context.py:187-210`); `test_root()` re-reads `data/config.json` and re-runs `check_root` on every use (`core.py:85-99`); every read goes through `resolve_test_file` (real path inside root, `core.py:101-115`); `/file-read` checks the absolute path is inside the root (`routes.py:611-639`); answers end with the demo line (`engine.py:327-328`) and the UI shows "For dentist review only" (`ui/src/ask.tsx:59`); CDT regex on every saved text (`checks.py:16`, `engine.py:125`); `network: false`; agents use read-only tools; committed `ui/dist/index.mjs` equals my rebuild byte for byte; `tsc` clean; `dental-analyst` and `reader-` appear 0 times in the dist.

## Counts

| Check | Result |
|---|---|
| `_validate_source_path`, f7243d6 | `[]` (0.4.0) |
| `AppManifest.validate`, f7243d6 | `[]` |
| Same script, 5346c2b | 4 `contributes.commands` errors, from each check |
| Backend tests (gateway python) | 73 ran, OK |
| Harness mock | 69 pass, 0 fail, 89 shots |
| Harness live (real backend, fake turns) | 21 pass, 0 fail |

## Model per agent (acp_backend `kas`; agent.model `claude-opus-5.5`; apps.dental-crew.model unset)

| Agent | Today, after Sync | agent.model cleared |
|---|---|---|
| reader-vision | claude-sonnet-5.5 | claude-sonnet-5.5 |
| reader-text | claude-haiku-4.5 | claude-haiku-4.5 |
| dental-debug (`auto`) | claude-opus-5.5 | claude-opus-5.5 |
| kirocrew-lite (`auto`) | claude-opus-5.5 | claude-opus-5.5 |

Cleared still gives opus for the `auto` agents: tier 5, the installed `kirocrew.json`, pins `claude-opus-5.5`. All 3 ids are in KAS scope. Today (0.3.4 installed) the reader files are absent, so the probe put the 0.4 files in a temp agents folder (`/tmp/pc04-check/model_probe2.py`); nothing in `~/.kiro` was written.

## Sync facts

- Source: `installed.json` names `/Users/fadialzuabi/Developer/kiroween2026/dental-crew`, `origin: local`. Sync copies that working folder (skips `node_modules`, `__pycache__`), so the checkout must be on the 0.4 head first. A worktree is not read.
- Grants: `permissions.api` is the same as 0.3.4; no `events`. Adds `jobs: true` (a bool; only `api`, `events` and point families are staged, `apps/manager_records.py:721, 1029-1091`). Drops `mcpServers`, `dependencies`, commands, panel tab. Nothing held back; no trust re-grant expected.
- The copy replaces the whole tree and keeps `data/` (`apps/manager_install.py:297-442`), so `agents/dental-analyst.json`, `mcp_server.py` and `panel.mjs` go away.

## Sync steps for the owner

1. Integrator fast-forwards local `main` to the re-checked 0.4 head; the checkout stays on `main`.
2. Apps > Library > Dental Crew > Sync.
3. Check `~/.kiro/crew/apps/dental-crew/installed.json` says `0.4.0` and `GET /api/apps/dental-crew/health` is ok.
4. Live check: model per run, image read, prompts per run (expect 0), a run that outlives the page.

Back to 0.3.4: `git switch --detach de4d2e0`, Sync, then `git switch main`. Data after going back depends on the replaced first-start code; check it in the re-check.

## Not checked

- First-start data code and runs v2 migration (out of scope by the conductor).
- Live KAS: whether sonnet 5.5 and haiku 4.5 are served, real replies, image read, prompts per run, jobs on the real gateway loop.
- File menu "Read X-ray" through the host menu.
- Stored grants in the installed record (not read).
