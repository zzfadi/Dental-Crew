Facts OK: no

Diff re-check of 87af893..cdeba11 against `docs/reviews/docs-vs-app-check.md`. Sources: the 4 pages (O, F, M, S) and the repo. Check 1's 2 wrong rows, 3 gaps, 4 form failures and 5 Low notes are fixed. The 14 entries in "Not on the 4 pages" are all absent from the 4 pages' text, and the code uses each one at its cite. The new and changed rows hold, except the one below.

## Wrong rows

| Row | What is wrong | Cite | Fix |
|---|---|---|---|
| Apps that act on sessions (deleted) | Fix 1 deleted this group 1 row. The app does start agent turns, so a feature that O documents and our code uses now has no grouped row. The U table names the section only as "nearest docs" for agentTurns. | O "Apps that act on sessions"; `backend/engine.py:156-158` | Put the row back in group 1 (agent turns start). Keep `agentTurns` in the U table as the unchecked field name. Add a chip on slide 2. |

## Form (headless Chromium, file URL)

1280x800 and 360x740: 9 slides, 0 console errors, 0 network requests, no sideways scroll. At 1280 no slide overflows. At 360, slides 1-8 scroll inside the slide. ArrowDown and Space reached the last row on all 9 slides.

| Slide | Headline | Prose | Labels |
|---|---|---|---|
| 1 | 6 | 25 | 31 |
| 2 | 5 | 0 | 133 |
| 3 | 4 | 0 | 100 |
| 4 | 4 | 0 | 59 |
| 5 | 4 | 6 | 64 |
| 6 | 5 | 7 | 35 |
| 7 | 5 | 10 | 148 |
| 8 | 6 | 4 | 78 |
| 9 | 3 | 24 | 0 |

Slide 1 prose is 24 words in the marked lines plus the 1-word path line, so it sits at the 25 cap. Slide 2's legend line (10 words) is counted as labels.

Density: slide 7 (34 tiles, 148 words) still reads as an index, not a slide. Slide 2 (63 chips) is close behind. Both fit at 1280. Splitting them would break the 9-slide cap, so I leave them as Low.

The page holds only the comparison and the demo notes. The SYNTHETIC, dentist-review and FDA demo label banner is on every slide.

## Low

- Slide 9 says "Fourteen used parts are undocumented". The notes say only "not on the 4 pages". Fix: "Fourteen used parts are not on the 4 pages."
- Slide 1 is not focused when the page loads; one Tab reaches it. Pressing the Next button leaves focus on the button rather than the slide.
- The slide 5 useAppApi "Left off" cell lists get, post, put, del. The notes row also lists patch.
- Slide 7 and slide 2 density, as above.

Not checked: whether the 14 unnamed parts work at run time (Kiro Crew source is out of scope). Scripts and output: `/tmp/dvacheck2-1124/`.
