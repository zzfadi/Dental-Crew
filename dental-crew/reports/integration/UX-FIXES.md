# UX fixes: dental-crew UI v2

Source: `docs/reviews/ux-review-mock.md` (it reviewed ffdae8d). Base: 858fbd9. Date: 2026-11-22. Nothing ran live.

Each point was first checked against 858fbd9. Points 1-6 and 10-14 still applied there. Point 7 was already done in 858fbd9, point 8 was a pass, and point 9 is left as it is (spec §7 lets hygienists accept note and post-op drafts).

## Points

| # | what changed | file:line | shown by |
|---|---|---|---|
| 1 | "Needs you" AI rows lead with the patient's name and the image: "Cora Calculus · 4 findings to review on the X-ray from Mon, Nov 23". The ids sit under it in small meta text. `/huddle` `needs_you` rows now carry `patient_name`, `image_type`, `taken_on`, and list only patients seen that day, like `stats.ai_drafts`. The mock does the same. | `ui/src/screens-front.tsx:62`; `backend/routes.py:231`; `ui/src/mock.ts` (huddle `needs.push`) | harness `ux1_needs_you_name_and_image_first`; backend `test_ux2_demo_seed_leaves_four_drafts_today` (row shape); `reports/ui/v2-today-1280-light.png`, `v2-today-320-light.png` |
| 2 | New fixture block `seed_review`: every seeded finding outside IMG-014 starts accepted by Dr. Ada Molar (`prov-1`) at 2026-11-20 17:30, with `seeded: true`. Rule-4 acceptances are marked `seeded` too. Accepted rows say who and when (date and time) and show a "demo seed" chip. A person's accept or reject stores their own id and time and clears `seeded`. Drafts keep the dashed border and "Draft · AI" badge. The SYNTHETIC banner stays. Today's tile is now "Findings to review", with an InfoTip. Backend seed and mock both give 4 drafts today, `findings_draft` 4. | `fixtures/practice.json:1575`; `backend/store.py:109`; `backend/routes.py` (`decide_finding`, `seeded=False`); `ui/src/mock.ts:64`; `ui/src/screens-front.tsx:32`; `ui/src/screens-clinical.tsx:243` | harness `ux2_findings_to_review_tile_4_same_as_backend_seed` (tile 4, 4 dashed drafts on IMG-014) and `ux2_seeded_accepts_show_who_when_and_demo_seed` (7 chips on IMG-001, a new accept stores who and when, banner on); backend `test_ux2_demo_seed_leaves_four_drafts_today` (4 drafts, all on IMG-014, huddle 4, counts 4) |
| 3 | Imaging has two columns at 1100 px and wider: the viewer, then a 320 px findings list that holds Run AI read. Below 1100 px it has one column. On Imaging the assistant panel starts collapsed at wide sizes and opens from the Ask Kiro button. Other screens keep it open. Its close button now works at every width. | `ui/src/styles.ts:146`, `:49`; `ui/src/index.tsx:60` | harness `ux3_imaging_two_columns_from_1100_assistant_collapsed` (1280 and 1100: two columns, list 320 px, Run AI read at y=351; 1099: one column) and `ux3_assistant_still_open_on_other_screens_at_1280`; `v2-imaging-1280-light.png`, `v2-imaging-two-col-1280-light.png`, `v2-imaging-320-light.png` |
| 4 | Accept packet is hidden while any draft is left. In its place: "The dentist must accept or reject N findings first." plus Go to Imaging. The seeded claim CL-001 now has all 7 findings decided (demo seed) and a draft packet ready to accept. Packet text on screen drops the "Made by following ...SKILL.md" line. Repo paths become plain labels, such as "the X-ray on file". | `ui/src/screens-clinical.tsx:316`, `:314`; `ui/src/shared.tsx:180` (`cleanPacket`) | harness `ux4_seeded_claim_ready_to_accept_packet_clean` and `ux4_accept_packet_hidden_while_drafts_left` (after a new AI read on IMG-001: 0 Accept buttons, "7 findings first"); `v2-claims-1280-light.png`, `v2-claims-320-light.png`, `v2-claims-ready-1280-light.png`, `v2-claims-pending-1280-light.png` |
| 5 | On phones (640 px and under), Ask Kiro moves into the bottom bar and the floating button is gone. Between 641 and 1099 px, where the floating button stays, the page gets 80 px of bottom padding. | `ui/src/index.tsx:171`; `ui/src/styles.ts:217`, `:226` | harness `ux5_phone_ask_kiro_in_bottom_bar_covers_nothing`; `v2-today-320-light.png`, `v2-chart-320-light.png` |
| 6 | Halloween primary buttons (Make a card, Send to agent, Keep) set background `#ff9800` and text `#1a0f00` together. Contrast is 8.76:1, up from 2.16:1 with white text. | `ui/src/styles.ts:43`; `ui/src/halloween.tsx:33`, `:55`; `ui/src/shared.tsx:141`, `:153` (`primaryClass`) | harness `ux6_halloween_primary_contrast_light` (computed styles: rgb(26,15,0) on rgb(255,152,0) = 8.76:1); `v2-halloween-1280-light.png` |
| 10 | The fallback error now says "We could not reach Dental. Try again, or check About." | `ui/src/api.ts:17` | text found once in `ui/dist/index.mjs`; no harness route triggers a non-JSON error |
| 11 | Chart tabs and the arch picker are each one row that scrolls sideways at 320 px. | `ui/src/screens-clinical.tsx:76`, `:39`; `ui/src/styles.ts:37` | harness `ux11_chart_tabs_and_arch_one_row_at_320` (1 row each, no page overflow); `v2-chart-320-light.png` |
| 12 | On phones the "You are" picker leaves the header and sits in the More sheet with "Demo roles, not access control". Wide screens keep it in the header. | `ui/src/index.tsx:174`; `ui/src/styles.ts:227` | harness `ux12_role_picker_in_more_sheet_on_phones` |
| 13 | A disabled Compare has the title "This patient has one image.", and the same line shows under the tools. | `ui/src/screens-clinical.tsx:216-217` | harness `ux13_compare_disabled_says_why`; `v2-imaging-1280-light.png` |
| 14 | A disabled "Ask in chat" shows "Type a question first." under it. | `ui/src/index.tsx:200` | harness `ux14_ask_in_chat_disabled_hint`; `v2-today-1280-light.png` |

`docs/API.md` changes list: rows X1 (needs_you fields) and X2 (`Finding.seeded`, seed rule 6), and §5 seed rule 6.

## Runs

| check | result |
|---|---|
| `npm run typecheck` | exit 0 |
| `npm run build` | exit 0 |
| `dist/` size | 712 KB (`index.mjs` 695 957 bytes, `panel.mjs` 30 147 bytes), under 2 MB |
| Backend tests (command in `reports/backend/BACKEND-CHECK.md`) | `Ran 27 tests` / `OK` (1 new) |
| UI harness `ui/harness/shoot.mjs` | 41 of 41 PASS (`reports/ui/checks.json`), 12 new |

Older checks that read drafts on IMG-001 now use IMG-014, which keeps its drafts. Backend tests that need IMG-001 drafts call a test helper, `unseed("IMG-001")`. The harness check `claim_packet_blocked_while_drafts` is replaced by the two `ux4_` checks.

## Nearby screens checked for regressions

- All 13 screens at 1280 and 320, light and dark (52 screenshots): no page-level sideways scroll, SYNTHETIC banner on every one (`no_page_sideways_scroll_320_and_1280`, `synthetic_banner_every_screen`). I looked at `v2-chart-320-dark.png` by eye: one-row tabs, Ask Kiro in the bottom bar.
- Patient panel tab: `v2-panel-320.png` rebuilt. `panel.mjs` builds and only shares `shared.tsx`.
- Run flows on Imaging, chart note, post-op, Halloween and claims: notice first, success, refusal → Ask in chat (existing checks pass).
- Roles: dentist-only Accept on IMG-014 findings; front desk and hygienist see none (`accept_reject_dentist_only`).
- Error, loading and empty states on every screen, the backend-missing card and the degraded banner (existing checks pass).
- Fact label on AI cards, no CDT codes, Universal before FDI, Halloween kept apart (existing checks pass).

Not checked: the real dashboard components and theme (harness stand-ins only), a screen reader, the live backend.
