Facts OK: yes

# Fact check 3: docs/how-it-works.html (44c6623)

Non-author re-check of the changed lines only, 2026-11-24 12:36-12:50 PST, read-only. `44c6623` is the only commit after `b696d01`. It changes only `docs/how-it-works.html` (+11/-7), and `git diff --stat b696d01 HEAD` shows nothing else. No setting was changed, `kirocrew telemetry disable` was not run, and no secret value was read. Screenshots: `/tmp/hiwcheck-3/`. `K` = `.../site-packages/kiro_crew`.

Counts: 0 wrong, 0 unlabeled unchecked. My 2 wrong claims from check 2 are fixed. Earlier checks cover the rest of the page, and both unchecked points stay labeled ("app-turn slots not checked", "not traced in code").

## Changed lines

| tab | claim (short) | verdict | evidence | fix |
|---|---|---|---|---|
| 8 | step 1: move main by push or merged PR | true | page step; matches the rule below | - |
| 8 | each change goes to a GitHub branch and PR; agent chats cannot push main | true | `K/security/denied_rules_catalog.py:1235` rule `git-publish-push-protected-branch-name` blocks `git push` to `main`/`mainline`/`master`; `:1244` also blocks `refs/heads/main` | - |
| 8 | you push from your own terminal or merge the PR; check with `git fetch`, `git log origin/main -1` | true | the rule binds agent shells only; plain git commands | - |
| 8 | source `K/security/denied_rules_catalog.py:1235` | true | the id sits on line 1235 | - |
| 9 | transcript: find it by the Run id; the gateway log names both only when a turn is cut | true | 25 transcripts hold "Run id: R-"; the only `gateway.log` line naming both is "prompt req 5 cut ... session=dental-crew-R-0a3fa8d2ec48 sid=sess_..." | - |
| 9 | local metrics on by default | true | `K/config/sections_telemetry.py:30-31,47-48` (`enabled` default True) | - |
| 9 | public build sends a reviewed product-metrics list to Kiro, tagged with a hashed install id | true | `K/metrics/kiro_export.py:10-14,34-37,46-52` (`allow=PRODUCT_METRICS`; `machineId` = SHA-256 of the install id) | - |
| 9 | no prompts, files or sign-in token | true | `sections_telemetry.py:54` "no prompts, files or credentials"; `kiro_export.py:49` "No sign-in token or other credential is sent" | - |
| 9 | off: Settings → Privacy, or `kirocrew telemetry disable` | true | `sections_telemetry.py:35-37,57-58`; `kiro_export.py:19-21` | - |
| 9 | tables wrap at 360 px | true | new CSS `table-layout:fixed`, `th,td{overflow-wrap:anywhere;word-break:break-word}`; look below | - |
| Changes | "0.3.4 page fix 2" line | true | matches the 4 changes above | - |

## Look

| check | result |
|---|---|
| self-contained | no `<link>`, `<img>`, `src="http"`, `@import`, `url(http)` |
| network requests / console errors | 0 / 0 (light and dark, 1280 and 360) |
| keyboard | ArrowRight walks 9 tabs; End → `#tele`; Home; ArrowLeft wraps; `#mcp` deep link |
| 360 px, all 9 tabs, light and dark | page never wider than the viewport; 0 elements scroll sideways inside a panel (`ov.js`); tab 9 Cost cells wrap and show whole (`light-360-tele.png`) |
| print | 10 panels |

Low (not a fact): at 360 px the narrow fixed columns break code paths mid-word, so tab 9 rows run tall. They are still readable.
