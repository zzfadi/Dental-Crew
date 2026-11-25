Facts OK: no

Non-author check, 2026-11-24 18:52-19:10 PST. Main 3df8728 (app.json 0.4.1). Docs fetched fresh: [O](https://kiro.dev/docs/crew/apps/), [F](https://kiro.dev/docs/crew/apps/build-first-app/), [M](https://kiro.dev/docs/crew/apps/manifest/), [S](https://kiro.dev/docs/crew/apps/sdk/). No High findings. Most rows and cites hold.

| Sev | Slide | Row | What is wrong | Evidence |
|---|---|---|---|---|
| Medium | 2 | Note, post-op, ask | "host default" is stale. Pre-check saw `apps.dental-crew.model` unset; config now has `claude-haiku-5.5`. `agent.model` is `claude-opus-5.5`, `kirocrew-lite.json` is `auto`, `kirocrew.json` pins opus. Whether the app key reaches `run_oneshot` / `auto` agents is unchecked. Notes row "claude-opus-5.5 on this host" may be wrong. | `~/.kiro/crew/config.json` (apps.dental-crew.model); `docs/reviews/pre-check-0.4.md:34-43` |
| Low | 6 | dependencies in "Dropped in 0.4" | Never used in 0.3.4 (group 4, need: yes), so not dropped. "need: no" now is true: no python3 or subprocess in `backend/`. | `git show de4d2e0:docs/reviews/docs-vs-app.md` line 73; grep `backend/*.py` |
| Low | 6 | headline | "all need no" is not plain words. True in substance: read-only dirs and file menu are now used, dependencies need no, useAppEvents moved to group 2 (still polled). | `app.json:24`, `app.json:72`, `ui/src/index.tsx:100-104` |
| Low | 8 | "Three 0.3.4 gaps now used" | 0.3.4 had 4 "need: yes" gaps; 2 are now used. Third is presumably config route, which was group 2, not a gap. | de4d2e0 notes lines 56, 71-74 |
| Low | 1, notes | App version | Slide 1 "App 0.4.0", notes "0.4.0 (main 70b4e88)", Identity "0.4.0". Main is 0.4.1. | `dental-crew/app.json:3` |
| Low | notes | Row count | Group 4 says 13 rows; table has 12. Slide 6 shows 13 items and omits useAppInfo. | `docs/reviews/docs-vs-app.md` Group 4 |
| Low | 3 | Full-stack type "Matches example" | O example uses `backend.entryPoint`; ours uses `backend.hooks`. | O App types; `app.json:51` |
| Low | notes | Library Launchpad, "Chat text" | "Launchpad" word not in fresh O text (Library tiles are). | O page, Library section |

Confirmed true in code: slide 2 rows (engine.py:183 launch, :262/:265 turns, :274 scrub, :305 save; index.tsx:100-104 poll 3 s/30 s; api.ts:43-44 config; debug.tsx:55 openChat; store.py:254 empty_start; routes.py:657, :677). Models: reader-vision `claude-sonnet-5.5` (agents/reader-vision.json:8) for analyze_image and halloween; reader-text `claude-haiku-4.5` (agents/reader-text.json:8) for claims; note, post-op, ask on run_oneshot (engine.py:27, :262). Pre-check says pin wins on kas (pre-check-0.4.md:12). Group 4: no mcpServers, commands, panelTabs in app.json; useNavigate only in sdk.d.ts.

Format: headlines 3-6 words; prose max about 25 (slide 1, at cap); labels 1-4 words; every slide a table, legend or list; short cites on slides, full in notes. Only slide 6 headline fails plain words.

Not checked: Crew source (events reaching the page, app-level model for run_oneshot); live KAS model ids; rendering at 1280/360 px; exact docs heading names (fetch drops headings); installed copy is 0.4.0, not 0.4.1; no runs in installed runs store.
