Facts OK: no

Non-author check of 87af893 (`docs/reviews/docs-vs-app.md`, `docs/how-it-works.html`), 2026-11-24. Sources: the 4 pages O, F, M, S (web_fetch full; headings read from the page HTML) and the repo. All 62 rows read; 60 hold. Group counts (22/3/2/35, need-yes 4) and every slide row match the notes.

## Wrong rows

| Row | What is wrong | Cite | Fix |
|---|---|---|---|
| useAppApi (group 1) | Code calls `api.request(path, init)`. S names only get, post, put, patch, del. So "as documented" is not shown. | S Hooks: "methods (get, post, put, patch, del)"; `ui/src/api.ts:75-78` | Mark `request` unchecked, or switch to get/post/put/del. |
| App storage (group 1) | Store runs on `ctx.storage` and `ctx.data_dir`. S App storage names getAppDataDir, getAppConfig, setAppConfig only. M gives just `permissions.storage`. | S App storage table; `backend/core.py:40-41`, `backend/store.py:163-171` | Keep group 1 for `permissions.storage`; mark `ctx.storage` unchecked, as done for ctx.turns.run. Same on slide 4. |

## Gaps

1. O "Use the Library Launchpad" (open, pin, update, disable, uninstall, Create Folders From Project) has no row. Need: no.
2. S "Manifest and lifecycle helpers / AppManifest" has no row. We use it: `backend/tests/test_backend.py:1231`. The Validation row cites M only.
3. Other unnamed things the app uses, missing from the Forward compatibility row: `ctx.logger`, `ctx.data_dir`, `ctx.storage`, `useAppApi().request`, `useChatLauncher()` read as `{ openChat }` with `autoSend` (`ui/src/index.tsx:52,115`), agent JSON `resources` and `welcomeMessage` (`agents/dental-analyst.json:11-17`), skill frontmatter `app:`. None appear on the 4 pages.

## The 5 unchecked terms

| Term | Named on the 4 pages? |
|---|---|
| ctx.turns.run | No. S app context names only ctx.scrub.outbound and ctx.audit.record. |
| agentTurns | No. M permissions lists api, events, mcpTools, storage, cron, memory, network, jobs. O only says a trust-dialog grant exists. |
| defaultEnabled | No. |
| commands[].agent | No. M command fields: id, title, subtitle, icon, keywords, prompt, autoSend, argument. Only crons[] has agent. |
| skill triggers as one string | No. F shows a YAML list `triggers: [sample, domain]` only. |

## Form

Headless Chromium, file URL. 1280x800 and 360x740: 0 console errors, 0 network requests. Arrow keys, Home/End and Enter on Next reach all 8 slides.

| Slide | Headline words | Prose | Labels |
|---|---|---|---|
| 1 | 6 | 23 | 27 |
| 2 | 5 | 11 | 55 |
| 3 | 4 | 0 | 62 |
| 4 | 4 | 0 | 38 |
| 5 | 3 | 9 | 23 |
| 6 | 2 | 8 | 8 |
| 7 | 3 | 13 | 130 |
| 8 | 3 | **29** | 0 |

- Slide 8 fails the 25-word prose cap. Its 5 list items are full sentences. No other paragraphs.
- Slide 7 is too dense for a slide: 4 table rows plus 31 tiles, 130 label words. At 1280 it overflows by 64 px, which hides the last line. Slide 3 (13 rows) is near the limit.
- At 360 px, slides 2, 3, 4 and 7 scroll inside the slide: 1183, 2380, 1673 and 2736 px tall in a 636 px view. The slide has no tabindex and the arrow keys change slides, so the keyboard cannot scroll to the hidden rows. Fix: `tabindex="0"` on the slide, or split slides 3 and 7.
- The page holds only the comparison and the demo notes (SYNTHETIC, dentist review, FDA demo label). Slide 8 sums up the comparison.

## Low

- Slide 6 "Left off" leaves out mcpTools; the notes list it.
- Slide 8 names 2 of the 4 need-yes rows; it leaves out dependencies.
- ui row: F's externals include lucide-react; `ui/vite.config.ts:5` leaves it out. This is harmless, because no source imports it.
- Lifecycle row: the O heading says "Two lifecycle modes", but its table lists 3 modes. The row is right.
- Dependencies row covers `commands` only. M also has managedBy, capabilities and optionalCommands. F skill `always` has no row.

Not checked: whether undocumented fields work at run time. Kiro Crew source was out of scope.
