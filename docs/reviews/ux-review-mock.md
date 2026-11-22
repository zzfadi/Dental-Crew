# UX review: dental-crew UI v2, mock adapter

Reviewed commit **ffdae8d**, from a copy at `/tmp/ux-ffdae8d` (not the live tree). Built with the harness config and ran `harness/shoot.mjs`: 22 of 23 checks pass. Screenshots: `dental-crew/reports/ui/` (same names). Stand-in dashboard parts were judged for structure and words, not color.

Overall: it reads like a real office product. The huddle, chart, viewer and claims flow match the spec, the safety lines are all there, and the voice is mostly warm. The gaps are in first-glance polish.

## Top 5 for the owner's first impression

1. **Today "Needs you" shows ids, not people** (high). Evidence: `v2-today-1280-light.png`; `screens-front.tsx:62` prints `{n.count} AI drafts · {n.patient_id} · {n.image_id}`. A huddle sheet is read by name. This hurts. Fix: "Morgan M. · 6 findings on the Nov 9 pano", with the id in small meta text.
2. **"39 AI drafts" on Today** (high). Evidence: `v2-today-*`; `mock.ts:128` sums every draft finding of every patient seen today. 39 reads as a backlog the dentist failed to clear. The spec example is 4. This hurts. Fix: seed most fixture findings as accepted, so 3-5 drafts remain. Also label the tile "Findings to review" with the InfoTip.
3. **Imaging findings are below the film** (high). Evidence: `v2-imaging-1280-dark.png`. At 1280 px the findings list and Run AI read sit below the fold, so the main screen shows no AI at all. Spec §3.5 puts them in a side list. Fix: two columns at ≥ 1100 px (viewer, then a findings list about 320 px wide). Collapse the assistant panel by default on Imaging.
4. **Claim CL-001 shows Accept packet while "Drafts left: 6"** (high). Evidence: `v2-claims-1280-light.png`; `screens-clinical.tsx:303,314`. The gate covers only *drafting* (`mock.ts:280`), not accepting a seeded packet, so the screen contradicts its own rule. The packet body also shows repo paths and "Made by following …SKILL.md by hand". Fix: hide Accept while `pending > 0` and show the same reason line. Seed a packet whose findings are already decided, and strip dev notes from the shown markdown.
5. **320 px: the Ask Kiro button covers content** (medium). Evidence: `v2-today-320-light.png` (allergy text cut), `v2-chart-320-light.png` (tooth 6 hidden). Fix: add bottom padding of about 80 px to the screen body on phones, or put Ask Kiro in the bottom bar.

## Other findings

6. **Halloween "Make a card with Kiro" contrast is 2.2:1** (high, AA fail). Light mode only: white on `#ff9800` (`styles.ts:182` sets `--dc-accent:#ff9800`, and the primary button text is `#fff`). Dark mode uses `#15171a` and passes. Fix: `.dc-hw .primary{color:#1a0f00}`.
7. **Harness false positive on "diagnosis"** (low). Check `no_diagnosis_wording_outside_disclaimer` FAILs on "It is a demo. It is not a diagnosis tool.", which is the owner's line in `docs/FACT-LABEL.md` and stays. Fix: allow-list that line in `shoot.mjs`.
8. **Reduced motion is complete** (pass). `styles.ts:227` stops the only animation (`dc-progress`) and the viewer transition. There is no shimmer or sparkle to stop.
9. **Note and post-op drafts accept for hygienists too** (low). Evidence: `screens-clinical.tsx:103,363`, `who={['dentist','hygienist']}`. Spec §7 says dentist only for findings and packets, so this is allowed, but it may surprise the owner. Fix: confirm with the owner; leave it if intended.
10. **Generic error copy** (low). `api.ts:17` "Something went wrong. Please try again." has no blame, but it gives no next step. Fix: "We could not reach Dental. Try again, or check About." The `Forced failure for review.` text in `v2-state-error-1280.png` is harness-only and fine.
11. **Chart tabs wrap at 320 px** (low). `v2-chart-320-light.png`: "Plan" sits alone on a second row, and the arch picker wraps to two rows. Fix: one scrolling row, as the spec says.
12. **Role picker on every screen** (low). It takes a full row at 320 px above the work. Fix: move "You are" into the header menu or the More sheet on phones.
13. **Compare is disabled with no visible reason** (low). `v2-imaging-1280-dark.png`. Fix: tooltip "This patient has one image."
14. **Disabled "Ask in chat" is faint** (low; disabled controls are exempt from AA). Fix: show the hint "Type a question first."

## Checks that pass (harness plus eyes)

- No page-level sideways scroll at 320 or 1280, light or dark. The SYNTHETIC banner is on every screen.
- Touch targets: phone rule `button,.dc-nav,.dc-sugg{min-height:44px}` (`styles.ts:225`), and tooth buttons are 28×44.
- Contrast of the spec tokens: muted 5.8, watch 4.9, treat 5.3, dark muted 7.0, primary 5.2 / 8.4, banner 8.4 / 9.7.
- Focus ring is 2 px accent with 2 px offset (`styles.ts:12`). The tooth chart is `role="grid"` with arrow keys (`screens-clinical.tsx:22,41`). Viewer keys + − 0 i c and arrows work (harness check). `aria-live` is on run cards and the shell.
- The fact label is on the Imaging header, Claims, the findings list, note drafts and packets. The provider notice comes before every run and above the assistant input.
- No CDT codes. Claims shows "CDT code: from the office, not this tool". Universal comes before FDI everywhere.
- Drafts have a dashed border and a "Draft · AI" badge. Front desk sees 0 Accept/Reject buttons. Drafting a packet is blocked while drafts remain.
- The Halloween corner has its own look, lists consent (who and when), and has no clinical text. Clinical screens have no Halloween content.
- Empty, loading and error states exist on every screen (closed day, no search match, empty claim status, no perio chart).

Not checked: a live screen reader, and the real dashboard components (stand-ins only). Contrast was computed from the spec token hex values, not measured on pixels.
