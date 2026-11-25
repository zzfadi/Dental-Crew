Ready for the owner's Sync: yes

Non-author pre-check of 0.4.2, 2026-11-24 19:12-19:35 PST. Run from `git archive c620010` in `/tmp/pc042` (bad control: `git archive 5346c2b` in `/tmp/pc042bad`). Gateway python: `/Applications/KiroCrew.app/.../kirocrew-backend-arm64/bin/python3`. Diff `39c5130..c620010`.

## Checks

| # | Check | Result |
|---|---|---|
| 1 | `_validate_source_path` + `AppManifest.validate` on `/tmp/pc042/dental-crew` | `[]` `[]`, version 0.4.2 (`/tmp/pc042-validate.py`) |
| 1 | Same harness on 5346c2b | 4 errors from `_validate_source_path` ("agent 'dental-analyst' is not one of this app's own agents"); `AppManifest.validate` gives `[]` there too |
| 2 | `agents/reader-lite.json:5-7` | tools `["read"]` only, same as `reader-text.json:5-7`; no write, shell or `@` MCP tools; `resources: []` (narrower than reader-text). Declared in `app.json:33` beside the other readers |
| 3 | `backend/engine.py:28-31`, `:106-108`, `:175`, `:262-270` | Prompt (`prepare`), scrub `:272`, reply.txt, `save` `:303` and `error_code_for` `:64-73` unchanged. Lite budget 180 s + same 120 s outer margin. Key `dental-crew-<run id>`, one per run, no collision. Any exception ends in `_fail` (timeout, agent_refused, turn_refused, agent_error). Vision/text path still 600/720 s, same agents. No `oneshot` left outside comments; `ui/dist` has none |
| 4 | Own probe `/tmp/pc042-probe.py`, `_session_model(app_name="")`, temp agents dir `/tmp/pc042-agents/dental-crew--*.json` | kas, `agent.model` opus 5.5, `apps.dental-crew.model` haiku 5.5. reader-lite: claude-haiku-5.5 (bare and `dental-crew--` name). reader-vision: sonnet 5.5. reader-text: haiku 4.5. dental-debug: opus 5.5 |
| 5 | Backend tests | 70/70 OK |
| 5 | Mock harness (`shoot.mjs`, port 8791) | 72/72 pass, 90 shots, `/tmp/pc042-mock.log` |
| 5 | Live harness (`live.mjs` + `live_server.py`, port 8792) | 22/22 pass, incl. `live_post_op_lite_draft` runner `agent:reader-lite`, `/tmp/pc042-live.log` |
| 6 | Model rows (README, CONTRACT, SPEC §5, slide 2, `docs-vs-app.md:26-28`) | True per probe and code |
| 6 | Slide rules, changed slides | Slide 2 headline 4 words, prose 21 words, labels 1-4 words. Slide 8 item swap keeps 6 words |

## Findings

| Sev | Finding | Evidence |
|---|---|---|
| High | none | |
| Medium | none | |
| Low | "App model setting" cite points at `AGENT_FOR`, not the comment that explains it | slide 2 and `docs-vs-app.md:27` cite `backend/engine.py:28`; the comment is `:26-27` |
| Low | "haiku 5.5, via pin" can read as the setting being used. The pin is a copy: a later change to `apps.dental-crew.model` will not move reader-lite | `how-it-works.html` slide 2 row; `docs-vs-app.md:27` "applies it through the pin" |
| Low | Author report says the bad commit gives "4 and 4 errors". `AppManifest.validate` gives `[]` on 5346c2b; only `_validate_source_path` catches it | `/tmp/v04-reports/lite-haiku-0.4.2.md` Checks; my run above |

Counts: High 0, Medium 0, Low 3.

## Not checked

- No live AI run: the model the provider really serves is unproven.
- Whether per-run lite sessions are closed or count against a session ceiling over many runs.
- Debug chat model path.
- Slides not re-rendered at 1280/360; unchanged slides not recounted.
- Docs pages not re-fetched.
