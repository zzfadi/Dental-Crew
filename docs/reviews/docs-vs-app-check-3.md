Facts OK: yes

Diff re-check of cdeba11..646004a against `docs/reviews/docs-vs-app-check-2.md`. Sources: the 4 pages (O, F, M, S) and the repo.

## Wrong rows

None.

- **Restored row "Apps that act on sessions" (group 1).** O "Apps that act on sessions" says an app can start sessions after a trust grant. `backend/engine.py:154-158` calls `ctx.turns.run`. `backend/routes.py:556-631` is `start_run`, which calls `engine.launch` at line 629. `agentTurns` stays in the "not on the 4 pages" table. Group 1 now has 21 rows, 65 in total; the counts match.
- **Slides.** Slide 4 adds the row "Session turns", citing O and `backend/engine.py:156`. Slide 2 adds the chip "Session turns (O)".
- **Check-2 Low notes, all fixed.** Slide 9 now says "not on the 4 pages". Slide 1 gets focus when the page loads. Prev and Next move focus to the slide. Slide 5 lists patch.

## Slide 7

It holds all 34 names and cites from before, under 6 headings: Store look 2, Manifest extras 7, Gateway client 11, Config and data 3, Install and auth 5, Dashboard and dev 6. The sum is 34. At 1280 it fits in 3x2 boxes and reads as a slide.

## Form (headless Chromium, file URL)

1280x800 and 360x740: 9 slides, 0 console errors, 0 network requests, no sideways scroll. At 1280 no slide overflows. At 360, ArrowDown and Space reached the last row on all 9 slides. Focus lands on the slide at load and after Next.

| Slide | Headline | Prose | Labels |
|---|---|---|---|
| 1 | 6 | 25 | 31 |
| 2 | 5 | 0 | 136 |
| 3 | 4 | 0 | 100 |
| 4 | 5 | 0 | 72 |
| 5 | 4 | 6 | 65 |
| 6 | 5 | 7 | 35 |
| 7 | 5 | 10 | 135 |
| 8 | 6 | 4 | 78 |
| 9 | 3 | 25 | 0 |

Slides 1 and 9 sit at the 25-word cap. On slide 2, the 10-word legend is counted as labels. Slide 7's list items are tile labels, not prose.

The page holds only the comparison and the demo notes. The banner on every slide says SYNTHETIC, dentist review and Not FDA-cleared.

## Low

- Slide 2 puts the "Session turns (O)" chip in the "SDK (S)" box. It cites O, so it belongs in "Manifest (M, O, F)".
- Slide 7 files useAppInfo (an S hook) under "Gateway client".
- Slide 2 is still the densest slide, with about 64 chips. It works as a map.
- Because the slide now takes focus, its green focus ring shows after keyboard moves. This is expected.

Not checked: whether the unnamed parts work at run time. Kiro Crew source was out of scope. Scripts: `/tmp/dvacheck3-1124/`.
