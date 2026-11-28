---
name: dental-crew-dev
app: dental-crew
description: "How the Dental Crew app is built, how to add a feature, run its tests, and check the app as it grows. Use when changing or debugging Dental Crew."
triggers: dental crew dev, dental-crew backend, add a dental feature, dental crew tests, debug a dental run
---

# Dental Crew: build, test, check

Demo practice data is synthetic. Pumpkin Parlour accepts separately consented personal photos for its Halloween portrait job. Findings are for dentist review, never a diagnosis. Every AI screen shows the FDA demo label ("Demo only. Not FDA-cleared. Not for clinical decisions.") and every screen shows the SYNTHETIC banner. No insurance (CDT) codes are made up. `network: false`.

## Map

| Part | Where | Job |
|---|---|---|
| Manifest | `dental-crew/app.json` | permissions, agents, skills, page, file menu |
| Routes | `backend/routes.py` | every `/api/apps/dental-crew/*` route |
| Engine | `backend/engine.py` | one host job (`ctx.job`) per AI run; the turn runs on the gateway loop |
| Turn texts | `backend/prompts.py` | what each action sends |
| Checks | `backend/checks.py` | the result checks every reply's json block must pass |
| Store | `backend/store.py` | `data/kv/*.json`, empty start, test-practice loader, `data/config.json` reader |
| Startup | `backend/hooks.py` | empty start (pre-0.4 data moved to `data/backups/pre-0.4-<time>/`), sweep, job runners |
| Readers | `agents/dental-image-reader.json`, `agents/dental-claim-writer.json`, `agents/dental-quick-writer.json` | backend-only, `read` tool only, never shown in the UI |
| Halloween artist | `agents/pumpkin-artist.json` and `backend/portrait.py` | the agent designs paint layers from the submitted face and optional X-ray, and the backend renders the JPEG |
| Debug chat | `agents/dental-debug.json` | read tools only, never writes app data |
| Page | `ui/` | presentation only; calls the routes with `useAppApi` |
| Contract | `docs/CONTRACT.md`, `docs/design/V0.4-SPEC.md` | routes, bodies, codes, run record |

## Data

The app ships no data and starts empty. Every test source lives in the repo's `test-data/` (listed in `test-data/manifest.json`; type `fixture` for `practice/`): the fake practice, saved AI reads, samples, mock images and backend test fixtures. Tests and the harness load from there; the owner loads the practice into an installed app with the debug view's "Load test practice" (`POST /debug/load-test-practice`). Never add demo data under `dental-crew/`. The UI mock (`ui/src/mock.ts`) is built only into the harness; `ui/vite.config.ts` swaps it for `mock-off.ts`.

## How a run works

POST /runs -> run `queued` -> `ctx.job.start_async(action, dedupe_key, params={"run_id"})` -> the job's runner drives `Engine.body` -> `running` -> turn (`ctx.turns.run` with `dental-image-reader`, `dental-claim-writer`, or `dental-quick-writer` for note, post-op and ask; each agent file pins its model) -> reply saved to `data/runs/<id>/reply.txt` -> `saving` -> last json block parsed and checked -> a draft is stored -> `succeeded`. Any failure is `failed` with an `error.code` from `docs/CONTRACT.md`. A run live at gateway start becomes `failed/interrupted`.

## Add a feature

1. Write the contract first: add the route, body, codes and fields to `docs/CONTRACT.md` (and the spec, when a UI builder works from it). The UI reads errors as `{error, code, details?}`.
2. Route: add an `@route(...)` handler in `backend/routes.py`. Raise `ApiError(status, code, message)` for every refusal. Check roles with `app.allow`. Resolve every file through `app.resolve_test_file` (never open a path from a request directly).
3. A new AI action: add it to `engine.ACTIONS`, pick its agent in `AGENT_FOR` (add it to `LITE` for a short 180 s turn), write its turn text in `prompts._build` (it must end with `reply_rule(...)`), add its check, and store the result as a draft in `Engine._store_output`. A person must accept every draft.
4. Store changes are additive. A change to stored records gets a one-time migration in `store.py` that first copies `data/kv/` into `data/backups/<name>/`, and a test on a copy of real records.
5. Settings: add the field to `setup.configSchema` in `app.json`; read it with `app.settings()` on every use and validate it there (the gateway stores it unchecked).
6. Agents: read tools only (`read` only where a run opens an image or input file; dental-quick-writer has none), no MCP tools. Backend readers have no `skill://` resources: `ctx.turns.run` injects no skills, so `backend/prompts.py` pastes the skill text into the message. Only dental-debug (a chat agent) maps `skill://~/.kiro/crew/skills/dental-crew/<skill>/SKILL.md` (never `{APP_ROOT}`).

## Run the tests

From `dental-crew/`, with the gateway's own Python (it has `aiohttp` and `kiro_crew`):

```
/Applications/KiroCrew.app/Contents/Resources/backend-dist/kirocrew-backend-arm64/bin/python3.12 -s -m unittest discover -s ../dental-dev/tests -t ../dental-dev
```

The fake ctx (`dental-dev/tests/harness.py`) uses the host's real `JobSDK`, a scripted `ctx.turns`, and writes only to a temp folder. `set_root(ctx, path)` writes `data/config.json` as the gateway would. `discover` runs every `test_*.py` (backend and portrait; naming only `test_backend` skips the portrait tests). All tests must pass before a commit.

Tests and the UI harness live in `dental-dev/` beside `dental-crew/`, so install does not copy them. UI harness, from `dental-crew/ui/`: `npx vite build --config vite.harness.config.ts`, serve `/tmp/v04-ui-harness` (`python3 -m http.server 8775`), then `node ../../dental-dev/ui-harness/shoot.mjs`. Live check: see the top of `dental-dev/ui-harness/live.mjs`.

## Check the app as it grows

- Update check: `kiro_crew.apps.manager_tree._validate_source_path(<folder>)` must return `[]`. Run it on an archive of the commit (`git archive <sha> dental-crew | tar -x -C <new folder>`), not only the working tree. `TestAgentReach.test_gateway_update_check_passes` runs it on the repo folder.
- `GET /health`: `ok`, `jobs_ok`, `test_data_root_ok` all true after install.
- Debug view (`#/debug`, owner only): a cost strip (run count, average time, sent and reply chars, error classes), then each run's state, runner, agent, model, total time, job status, error, reply and prompt. Cost fields are blank on runs from before 0.4.5.
- `data/backups/` holds a copy before each migration. Undo is in `docs/design/V0.4-SPEC.md` section 9.
- **Browser Support:** Chrome 152 (Kiro desktop app, Electron 44) and current Safari and iOS Safari. Newly available features are OK behind feature detection; no polyfills.
- Web guides: before building UI, `npx -y modern-web-guidance@latest search "<2-5 words>"`, then `retrieve "<id>"`. Before a commit that changes `ui/`, from `dental-crew/`: `npx -y modern-web-guidance@latest legacy-scan ui/src --json`, and check each hit against its keepWhen and dropWhen. Known keeps: Enter on the "You are" radios (not a text box), `[...a].sort()` (tsconfig `lib` is ES2022), `role="switch"` (Chrome ignores the `switch` attribute).
- Never install, Sync, push or change approval settings from an agent chat: the owner does those.

## Release and Sync

- Bump `version` in `app.json` on every Sync that changes Python (a patch bump, or a suffix such as `0.4.5-dev.1`). The gateway reloads the hooks only when the version or the two hook files change, so a Sync of Python with the same version keeps the old code running. Update the version test and the docs in the same commit. About shows the running version; wait about 15 s after Sync, then check it and `GET /health`.
- Sync only from a release checkout: tag the commit (owner), `git worktree add /tmp/dental-release-<version> v<version>`, then the owner runs `kirocrew app update dental-crew --source /tmp/dental-release-<version>/dental-crew` once. That folder becomes the recorded source. Never Sync from a feature branch or uncommitted files.
- Traces for one run (owner): set `telemetry.traces_enabled`, start one AI run, then `kirocrew trace show dental-crew-R-<run id>`. Turn it off after.
- Supported agent backends are `kas` and `kiro`. On claude, codex or copilot the model pins and tool limits may not apply.
