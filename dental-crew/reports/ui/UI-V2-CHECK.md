# UI v2 check

Date: 2026-11-22. Built from `docs/design/UI-V2-SPEC.md` §10 "UI builder" steps 1-9, against `docs/API.md` as written.

How it was checked: `dental-crew/ui/harness/` builds the page with plain stand-ins for the host modules (`@kirocrew/app-sdk` hooks and `@kirocrew/app-sdk/ui` components), because the real ones come from the dashboard's `window.__kirocrew_modules` and cannot run outside it. The stand-in `useAppApi` answers 404 to every call, like a missing backend. `harness/shoot.mjs` drives headless Chrome (playwright-core) through every screen, records each check in `checks.json` and writes the screenshots here. Run it again with the commands at the top of `shoot.mjs`.

## Results

| check | result | evidence |
|---|---|---|
| Every §3 screen works on the mock adapter, `?mock=1` | pass | 13 views × 2 widths × 2 themes: `v2-<screen>-<1280\|320>-<light\|dark>.png` |
| Mock also turns on when `/health` returns 404 | pass | `health_404_uses_mock`: no `?mock=1`, "Mock data" chip shown |
| Loading state on every screen (`&slow=1`) | pass | `loading_state_each_screen`; `v2-state-loading-1280.png` |
| Error state on every screen (`&fail=<route>`) | pass | `error_state_each_screen` (10 routes); `v2-state-error-1280.png` |
| Empty states | pass | closed day, no search match, no claims in a status, no perio chart; `v2-state-empty-*.png` |
| SYNTHETIC banner on every screen | pass | `synthetic_banner_every_screen` (52 shots); also on the panel tab, `v2-panel-320.png` |
| Fact label on every AI card, the Imaging header and Claims | pass | `fact_label_imaging_and_claims`, `fact_label_on_ai_cards` (findings list, packet), `note_draft_has_fact_label_and_dentist_buttons`; post-op draft shows it too |
| Provider notice before every run | pass | `run_imaging_notice_then_success`, `provider_notice_before_every_run` (chart note, post-op, Halloween); claim packet uses the same `RunFlow`; `v2-run-notice-1280.png` |
| AI findings stay drafts until a dentist accepts | pass | dashed "Draft · AI" rows; accepted rows say who and when; `v2-run-done-1280.png` |
| Accept/Reject only for the dentist, "Demo roles, not access control" beside them and on About | pass | `accept_reject_dentist_only` (dentist 6 buttons, 6 lines beside; front desk 0; hygienist 0 on claims), `demo_roles_line_on_about`; `v2-imaging-frontdesk-1280.png` |
| No CDT codes anywhere | pass | `no_cdt_codes` (`\bD\d{4}\b` over all screen text) |
| No "diagnosis" wording except the fixed disclaimer | pass, one exception | `no_diagnosis_wording_outside_disclaimer` finds only About's bundled `docs/FACT-LABEL.md` line 8, "It is a demo. It is not a diagnosis tool." Spec §3.9 requires that file verbatim, and I do not own it. See "Issues" 1. UI text itself has none. |
| Universal before FDI wherever a tooth appears | pass | `universal_before_fdi`; chart cells show Universal large, FDI small under it |
| Halloween content never on clinical screens, clinical text never in the Halloween corner | pass | `no_halloween_on_clinical`, `no_clinical_in_halloween`; SVG shown via `<img src="data:image/svg+xml,...">` only |
| `turn_refused` / `agent_refused` → plain sentence + "Ask in chat instead" via openChat, autoSend off | pass | `refused_run_plain_sentence_and_ask_in_chat` (captured `{agent: "dental-crew--dental-analyst", autoSend: false}`), `agent_refused_shows_ask_in_chat`; `v2-run-refused-1280.png`. Force with `&runfail=<code>`. |
| `dist/index.mjs` and `dist/panel.mjs` both build | pass | see note below |
| `dist/` under 2 MB, test-data not inlined | pass | 704 KB total (index 688 KB, panel 29 KB). Mock images are 15 copies at 480 px in `ui/src/mock-images/` (348 KB). Credits come from `test-data/MANIFEST.md` (About) and `manifest.json` (Imaging header). |
| `npm run typecheck`, `npm run build` | pass | both exit 0 |
| Screenshots at 1280 and 320, light and dark, mock mode, no page sideways scroll at 320 | pass | `no_page_sideways_scroll_320_and_1280` (`scrollWidth - innerWidth = 0` on all 52); schedule week grid, perio table and tooth strip scroll in their own box |
| Viewer keys and compare | pass | `viewer_keys_zoom_invert`, `viewer_compare_two_views` (IMG-012 vs IMG-013); `v2-imaging-compare-1280.png` |

Two Vite entries: review 13 asked for `lib.entry: {index, panel}`. One build with both entries split the shared code into a third chunk file. So `npm run build` runs `vite build` (index) then `vite build --mode panel` (panel), and each file stands alone. Same two outputs, no shared chunk for the host to find.

## Not checked

- The real host components and theme. Screenshots use the harness stand-ins, so colors and spacing of `Btn`, `Card`, `SegmentedControl` and the rest will differ in the dashboard.
- The live backend. Nothing here ran against `dental-crew/backend/`; only the mock adapter.
- Contrast ratios with a contrast tool, screen reader output, and the Command Bar rows (manifest is the integrator's).
- The panel tab with data: without a backend it shows a "needs the Dental backend" error by design (the mock lives in the page tab's memory).

## API issues

1. `docs/FACT-LABEL.md` line 8 says "not a diagnosis tool", which breaks the no-"diagnosis" rule outside the fixed disclaimer. Suggest: "It is a demo. It does not find or name disease." (owner: integrator).
2. `GET /claims/{id}` has no count of draft findings, but spec §3.7 disables "Draft packet" with "The dentist must accept or reject N findings first". The mock adds `drafts_pending`; with the real backend the UI treats a missing field as 0 and relies on `409 findings_pending` from `POST /runs`. Suggest adding `drafts_pending` to that response.
3. §3.9 says a `draft_post_op` run sets `state: "draft"` on the message, but Message has `status`, not `state`. The UI reads `status === "draft"` plus `draft_from === "agent"`.
4. No `GET /messages/{id}`; the UI reads `/messages` and picks one.
5. `GET /halloween` gives only `consent_patients` ids; the UI calls `GET /patients/{id}` for name and "OK recorded by". A `consent` block per patient there would save the calls.
6. §3.2 example `stats.ai_drafts: 4` does not match the derivation rules on the fixture (the mock gets 39 for Monday, since every batch finding is seeded as a draft). Fine if the example is only a shape.
7. `POST /claims` takes `analysis_id`, but no route says which analysis belongs to a plan item; the UI sends none.

## Files

- Code: `dental-crew/ui/src/` (`index.tsx` shell, `api.ts` client, `mock.ts` adapter, `shared.tsx` run flow and states, `screens-front.tsx`, `screens-clinical.tsx`, `halloween.tsx`, `panel.tsx`, `styles.ts`, `sdk.d.ts`). The v1 `data.ts` was removed.
- Build: `dental-crew/ui/dist/index.mjs`, `dental-crew/ui/dist/panel.mjs`.
- Harness (not shipped): `dental-crew/ui/harness/`.
- Results: `dental-crew/reports/ui/checks.json` and the `v2-*.png` files here. The v1 `UI-CHECK.md` stays as history; its v1 screenshots were removed.
