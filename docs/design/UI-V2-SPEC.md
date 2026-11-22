# Dental Crew UI v2: design spec

Status: step 1 output, 2026-11-22. Frozen companions: `docs/API.md` (routes, store, MCP tools) and `dental-crew/fixtures/practice.json` (one synthetic practice). This spec follows `docs/reviews/plan-review-ui-v2.md`; §0 lists where the platform code or the newer plan says otherwise.

The UI is the presentation layer only. Kiro agents and skills do the clinical work: `dental-image-analysis`, `claim-packet` and `halloween-content`, run by the app's own agent `dental-analyst`. The UI shows, asks, and records who accepted what.

## 0. Corrections to the review, with evidence

| # | review says | what the code or plan says | decision |
|---|---|---|---|
| R1 | in-process `backend.hooks.routes` | Right. The gateway reads `manifest.backend.hooks.routes` (`kiro_crew/apps/hooks_integration.py` lines 116 and 466) and mounts `/api/apps/{app_name}/{path}` (`apps/route_registry.py` line 165). Note: the built-in `meetings` manifest writes `backend.routes` with a hook path; that is a built-in form. The documented form (kiro.dev/docs/crew/apps/manifest, "hooks") is `backend.hooks.routes`. | use `backend.hooks.routes` |
| R3 | `ctx.turns` needs `permissions.agentTurns` | Right (`apps/context.py` line 334). Also: `ctx.turns.run()` **waits for the whole reply** (`apps/agent_turn_sdk.py` `run`, docstring "Send *text* ... and return the reply"). So the route must start an `asyncio` task and return a run id; it cannot await the turn inside the request. | run id + poll, `docs/API.md` §2 |
| R4 | MCP entry like mochi: `kirocrew app mcp <name>` | Wrong for this app. `kirocrew mcp-<name>` exists only for built-ins that ship `kiro_crew.apps.builtins.<name>.mcp_server` (`kiro_crew/cli.py` `_builtin_mcp_server_available`, lines 290-306 and 626-633). A third-party app needs a plain stdio command. Args are not resolved against the app root (`apps/bridges_mcp.py` `resolve_stdio_command`: only the interpreter is rewritten). | `"command": "python3", "args": ["<absolute app root>/backend/mcp_server.py"]`, §9 |
| R13 | cut compare view, `panelTabs`, Command Bar | The newer plan (this step's brief) keeps side-by-side compare, Command Bar rows and one panel tab "Patient". Caps hold: `panelTabs` ≤ 8, `commands` ≤ 20 (`apps/manifest_contributes.py` lines 143 and 173). | keep all three; cut `sessionControls` and cron |
| — | plan: "AI findings list + markers" on the image | The result schema (`docs/CONTRACT.md`) has no x/y, only `tooth` and `location_note`. A marker on the film would be a guess, and the claim-packet rule is "X-rays go out unmarked". | markers sit on a tooth strip under the image, not on the pixels, §3.5 |

## 1. Users and a day in the office

Patterns borrowed (from public product pages of Dentrix, Open Dental, Eaglesoft, Curve and Dentally for practice management; Dexis and Sidexis for imaging; Overjet, Pearl and VideaHealth for AI X-ray review; Weave for patient messages; read for layout ideas only, no code or assets copied): a morning huddle sheet, a chairs-by-hour grid, a tooth chart with colored conditions, a full-bleed dark image viewer with a findings side list, and a message inbox split by purpose.

| time | who | job | screen |
|---|---|---|---|
| 7:45 | everyone | morning huddle: who is coming, alerts, what needs a decision | **Today** |
| 7:50 | front desk (Fran) | confirm unconfirmed visits, see open chairs | **Schedule** |
| 8:00 | front desk | check a patient in, find a chart | **Patients** → **Patient chart** |
| 8:05 | hygienist (Hana) | read alerts, chart pockets, take or open an X-ray | **Patient chart** (perio), **Imaging** |
| 8:20 | dentist (Dr. Molar) | look at the film, run the AI read, accept or reject each finding | **Imaging** |
| 8:30 | dentist | explain the plan to the patient in plain words | **Treatment plan** |
| 9:00 | dentist | ask the assistant about this patient or image | assistant panel (every screen) |
| 12:30 | office manager (Otto) | build claim packets, check what is waiting on the dentist | **Claims** |
| 16:30 | front desk | send recalls, post-op notes; a fun Halloween card if the patient said yes | **Messages** (+ Halloween corner) |
| any | anyone | what this tool is and is not; data notice | **About** |

## 2. Navigation and screens

One sidebar page `/apps/dental-crew` (label "Dental", icon `Stethoscope`). Inside it, a left rail (desktop) or a bottom bar with a "More" sheet (≤ 640 px) switches screens. The screen is kept in the URL hash (`#/today`, `#/patients/P-001`, `#/imaging/IMG-001`) so reload and the back button work.

```
┌ SYNTHETIC banner ─────────────────────────────────────────────────────────┐
├──────────┬───────────────────────────────────────────────┬────────────────┤
│ Today    │  PageHeader: title · patient chip · You are ▾ │ Assistant      │
│ Schedule │                                               │ (collapsible)  │
│ Patients │            screen body                        │ knows patient  │
│ Imaging  │                                               │ + image        │
│ Plans    │                                               │                │
│ Claims   │                                               │                │
│ Messages │                                               │                │
│ About    │                                               │                │
├──────────┴───────────────────────────────────────────────┴────────────────┤
│ footer: Fact label · Data notice · Mock data chip (when mock)             │
└───────────────────────────────────────────────────────────────────────────┘
```

Rail order is the order of the day. Imaging, Plans and the chart need a patient; opening them with none shows a patient picker (EmptyState + SearchInput).

**Assistant panel** (right, 320 px, collapsible; on ≤ 960 px a floating "Ask Kiro" button opens it as a sheet). It reads the current patient and image from page state and writes them to `PUT /context` so the "Patient" panel tab in chat sees the same thing. Content:
- context line: `Patient P-001 (synthetic) · IMG-001 panoramic`.
- 3 suggested questions per screen (e.g. Imaging: "Explain finding 2 in plain words", "What should I look at next on this film?", "Compare with the last image").
- a text Input and "Ask in chat" Btn. This calls `useChatLauncher().openChat({agent: "dental-crew--dental-analyst", message, autoSend: false})`. The message starts with a context block (patient id, age, image repo path, current finding list with states). No name, phone or birth year goes in. The user sends it from the chat composer, so nothing leaves without a human press.
- above the input, the provider notice (§7).

**Command Bar rows** (`contributes.commands`, agent `dental-analyst`; each opens a new chat seeded with the prompt):

| id | title | argument | prompt |
|---|---|---|---|
| `dental-analyze` | Dental: read an X-ray or photo | text, "test-data/… path" | `Use the dental-image-analysis skill on {argument}. Findings for dentist review only.` |
| `dental-explain` | Dental: explain a finding in plain words | text | `Explain this dental finding in plain words for a patient, without a diagnosis: {argument}` |
| `dental-claim` | Dental: help with a claim packet | none | `Use the claim-packet skill. Ask me for the result JSON and the treatment plan.` |
| `dental-halloween` | Dental: make a Halloween smile card | none | `Use the halloween-content skill. First ask whether the patient agreed.` |

`autoSend` stays off for all four (the manifest docs allow `autoSend` only with an argument the prompt uses; keeping it off means a person always presses send).

**Panel tab** (`contributes.panelTabs`, one): id `patient`, title "Patient", menu label "Dental patient", entry `dist/panel.mjs`. It shows `GET /context`: the patient card (alerts, next visit), the current image's thumbnail and finding counts, and a link "Open in Dental". Read-only.

## 3. Screens

Shared on every screen: SYNTHETIC banner, PageHeader, assistant panel, footer links. Shared states:
- **Loading:** `Skeleton` blocks shaped like the content (rows for lists, a 16:9 block for an image). No spinner alone.
- **Error:** a `Card` with the API `error` sentence, the `code` in small mono text, and a "Try again" Btn. A 404 from `/health` switches the whole app to the mock adapter and shows the "Mock data" chip.
- **Empty:** `EmptyState` with one plain sentence and one action.

Breakpoints: desktop ≥ 1100 px (rail + body + assistant), tablet 641-1099 px (rail icons only, assistant as sheet), phone ≤ 640 px, tested at **320 px** (bottom bar, single column, no horizontal scroll except the schedule grid and the tooth chart, which scroll inside their own box).

### 3.1 Today (huddle) — mock

Purpose: the 7:45 huddle on one screen.

Desktop:
```
┌ Today · Mon 23 Nov ─────────────────────────── [◀ day ▶] ┐
│ [9 visits] [2 unconfirmed] [7 alerts] [4 AI drafts] [1 claim] │  StatCard ×5
├───────────────────────────────┬──────────────────────────┤
│ Visits                        │ Needs you                │
│ 8:00 Hyg 1  Bram B.  hygiene  │ • 3 AI drafts · Pip P.   │
│       [new X-ray] [recall]    │   [Review] → Imaging     │
│ 8:00 Op 1   Morgan M. filling │ • Claim CL-001 draft     │
│       ⚠ Penicillin  [plan]    │   [Open] → Claims        │
│ 9:00 Hyg 1  Cora C. ⚠ bone drug│ • Post-op text M-006     │
│ …                             │   [Draft] → Messages     │
└───────────────────────────────┴──────────────────────────┘
```
320 px:
```
┌ Today · Mon 23 ┐
│ 9 visits  7 ⚠  │ StatCards 2 per row
│ 4 AI   1 claim │
├────────────────┤
│ Needs you (3) ▾│
├────────────────┤
│ 8:00 Bram B.   │
│ Hyg 1 · hygiene│
│ [new X-ray]    │
│ 8:00 Morgan M. │
│ ⚠ Penicillin   │
└────────────────┘
```
Components: StatCard, Card, Badge (flags), Btn, SegmentedControl (day), InfoTip on "AI drafts" ("Findings the dentist has not accepted yet").
Data: `GET /huddle?date=`. Actions: row → Patient chart; "Review" → Imaging; day arrows.
States: closed day (Thanksgiving, weekends) → EmptyState "The office is closed today." Empty → "No visits today."

### 3.2 Schedule (chairs by hour) — mock

Purpose: see the week by chair; front desk confirms and checks in.

Desktop:
```
┌ Schedule · week of 23 Nov   [Day|Week]  Provider ▾ ────────┐
│        │ Op 1            │ Op 2           │ Hyg 1           │
│ 8:00   │▐Morgan M. 90m ⚠ │                │▐Bram B. ✓in     │
│ 9:00   │▐                │▐Pip P. 30m     │▐Cora C. ⚠       │
│ 10:00  │▐Gus G. ⚠ ?      │                │                 │
│ …      │                 │                │                 │
└────────┴─────────────────┴────────────────┴─────────────────┘
 block color = provider; "?" = unconfirmed; ⚠ = medical alert
```
320 px: Day view only, chairs as a SegmentedControl (Op 1 | Op 2 | Hyg 1), a list of blocks by hour.
Components: SegmentedControl (Day/Week, chair), Card blocks, Badge (status), Btn (Confirm, Check in), InfoTip (alert text).
Data: `GET /appointments?from&to`. Actions: `PATCH /appointments/{id}` with the allowed moves in API §3.4. Block click → small detail Card with patient link.
States: Thursday column shows "Closed". Empty chair hour is blank, not "free" text. Error on PATCH → toast via `useNotify()`, block keeps old status.

### 3.3 Patients — mock

Purpose: find a chart.
Desktop: SearchInput + filter chips (Provider, Has alert) above a table: Name · Age · Next visit · Alerts · AI drafts · Recall due.
320 px: SearchInput, then Cards (name, age, next visit, Badges).
Components: SearchInput, SegmentedControl (provider), Toggle ("Only with alerts"), Card, Badge.
Data: `GET /patients?q=&provider_id=&has_alert=`. Action: row → Patient chart.
States: no match → EmptyState "No patient matches “{q}”." with "Clear search".

### 3.4 Patient chart — mock data, real AI states

Purpose: one patient on one screen: alerts, teeth, gums, notes.

Desktop:
```
┌ Morgan Molarson · 36 · P-001 (synthetic)   ⚠ Penicillin allergy ┐
│ [Chart] [Perio] [Notes] [Images] [Plan]          next: Mon 8:00 │
├────────────────────────────────────────────────────────────────┤
│  Upper  1  2  3  4  5  6  7  8 │ 9 10 11 12 13 14 15 16          │
│  FDI   18 17 16 15 14 13 12 11 │21 22 23 24 25 26 27 28          │
│        ◐  ○  ○  ○  ○  ○  ○  ● │ ○  ○  ○  ●  ○  ○  ○  ○          │
│  Lower 32 31 30 29 28 27 26 25 │24 23 22 21 20 19 18 17          │
│  FDI   48 47 46 45 44 43 42 41 │31 32 33 34 35 36 37 38          │
│        ○  ○  ○  ○  ○  ○  ○  ○ │ ○  ○  ○  ○  ○  ◆  ○  ○          │
│  ○ healthy  ◐ watch  ◆ treat  ● done   ┆ dashed ring = AI draft   │
├───────────────────────────────┬────────────────────────────────┤
│ Conditions                    │ Selected: #19 (FDI 36)          │
│ #1 (FDI 18) watch · AI ✓ Dr M │ Composite planned, MOD [plan]   │
│ #19 (FDI 36) treat · plan     │ Images showing it: IMG-001      │
└───────────────────────────────┴────────────────────────────────┘
```
320 px: tabs become a SegmentedControl that scrolls; the tooth chart becomes two rows of 8 per arch half with a "Upper right | Upper left | Lower left | Lower right" SegmentedControl; conditions list under it.

Tabs:
- **Chart:** tooth grid as above. Universal number large, FDI small under it. Each tooth is a button (`aria-label="Tooth 19, FDI 36, treat: composite planned"`). Selecting shows a detail Card.
- **Perio:** for patients with `perio_chart`, a table per tooth: 6 sites (MB B DB / ML L DL), numbers colored ≥ 5 mm as `treat`, 4 mm as `watch`; a dot for bleeding; recession and mobility columns. Header StatCards: sites ≥ 5 mm, bleeding %. No chart → EmptyState "No perio chart yet."
- **Notes:** timeline newest first. Each note: date, author, kind Badge, text (MarkdownRenderer) or file link. AI drafts show a dashed border, a "Draft · AI" Badge, the fact label line, and Accept / Edit / Reject. Rejected drafts hidden behind a Toggle "Show rejected".
- **Images:** thumbnails with type, date, finding counts (draft/accepted/rejected). Click → Imaging.
- **Plan:** link card to Treatment plan.

Components: Card, Badge, Btn, SegmentedControl, MarkdownRenderer, Toggle, InfoTip, Input (add note).
Data: `GET /patients/{id}`. Actions: `POST /patients/{id}/notes`; note Accept/Reject (`/notes/{id}/accept|reject`); "Draft a chart note from the AI read" → run `draft_note` (real).
States: alerts always render first, in a `treat`-colored strip, even while other parts load.

### 3.5 Imaging — **real**

Purpose: look at a film, run the AI read, decide each finding.

Desktop:
```
┌ Imaging · IMG-001 panoramic · 9 Nov · CC-BY-3.0 (credit) ──────────────┐
│ FACT LABEL: Demo only. Not FDA-cleared. Not for clinical decisions. ⓘ  │
├──────────────────────────────────────────────┬────────────────────────┤
│ [−][+][fit] ☀───●── ◐───●── [invert] [compare]│ AI findings  (7)       │
│ ┌──────────────────────────────────────────┐ │ [Run AI read]          │
│ │                                          │ │ ① #1 (FDI 18) medium   │
│ │            dark viewer, image            │ │   Third molar high…    │
│ │                                          │ │   [Accept] [Reject]    │
│ └──────────────────────────────────────────┘ │ ② #16 (FDI 28) medium  │
│ tooth strip: 1 ①  …  16 ②  │ 17 ④ … 32 ③    │ ⑤ General · low        │
│ general (no tooth): ⑤ ⑥ ⑦                    │   …                    │
├──────────────────────────────────────────────┴────────────────────────┤
│ Notes sent with this image: synthetic_treatment_plan_001.md (pair)    │
└────────────────────────────────────────────────────────────────────────┘
```
Compare mode: two viewers side by side with linked zoom and pan, each with its own date and finding list underneath; a SegmentedControl picks the second image from the same patient (P-010 before/after is the demo pair). At ≤ 960 px compare stacks vertically.

320 px:
```
┌ IMG-001 · pano ┐
│ FACT LABEL ⓘ   │
│ ┌────────────┐ │
│ │   image    │ │ pinch zoom
│ └────────────┘ │
│ ☀ ◐ ⇆ ⧉        │ icon Btns, sliders in a sheet
│ [Run AI read]  │
│ ① #1 (FDI 18)  │
│ medium · [✓][✗]│
└────────────────┘
```

Viewer: CSS transforms only (`scale`, `translate`, `filter: brightness() contrast() invert()`); no change to pixels, no overlays drawn on the film. Keyboard: `+`/`-` zoom, arrows pan, `0` fit, `i` invert, `c` compare. Sliders are `<input type="range">` with labels. "Reset view" Btn.

Markers: the result has no coordinates, so a marker is a numbered pin on the **tooth strip** under the image (Universal order 1-16 upper, 17-32 lower), plus a "General" row for `tooth: null`. Pins and list rows link both ways (hover/focus highlights the pair).

Finding row: number, `#U (FDI F)` or "General", confidence Badge (`low` / `medium` / `high`, text always shown), finding text, location note, state Badge (Draft / Accepted by Dr. Molar 8:24 / Rejected). Accept and Reject show only for the dentist role; others see "Waiting for the dentist". Reject opens a one-line reason Input (optional).

Run AI read (real): pressing it opens a confirm Card with the provider notice text (§7), the image path, the paired note paths (or "none"), and an optional "Question for the agent" Input. "Send to agent" → `POST /runs` (`analyze_image`, `provider_notice_ack: true`). Then a progress Card: state, elapsed time, Cancel. Poll `GET /runs/{id}` (API §2 rule 8). On `succeeded`, the new analysis becomes current and its findings load as drafts; `useNotify()("AI read saved as a draft")`. Older analyses stay in a "History" SegmentedControl.

Components: Card, Btn, Badge, SegmentedControl, Toggle (invert), InfoTip (fact label, confidence), Skeleton (image), EmptyState, MarkdownRenderer (follow-ups).
Data: `GET /images/{id}`, `GET /images/{id}/file`, `GET /images/{id}/analyses`, `POST /runs`, `GET /runs/{id}`, `POST /findings/{id}/accept|reject`.
States: no analysis → EmptyState "No AI read yet." + Run AI read. `test_data_root_unset` → EmptyState "Set the test-data folder in About" + link. Run `failed` → error Card with `error.message` and "Try again". `queued` → "Waiting for a free agent (2 runs at a time)".

### 3.6 Treatment plan — mock

Purpose: show the plan in plain words, by phase, with estimates.

Desktop: one Card per phase ("1 · Fix first"), rows: tooth `#19 (FDI 36)` · plain-language name (large) · the plan's own wording (small, "[plan]") · status Badge · estimate (Fee / Insurance est. / You pay est.). Footer: totals per column and the line "Synthetic numbers. Not a fee schedule. Not billing advice." Rows with `existing` status are grey and not totaled. A "Start a claim" Btn on planned rows → Claims (creates via `POST /claims`).
320 px: each row is a Card; estimate as three small lines.
Components: Card, Badge, StatCard (totals), Btn, InfoTip ("Estimate: the office's own numbers, synthetic here").
Data: `GET /treatment-plans?patient_id=`. Rule: no CDT code column, ever.
States: no plan → EmptyState "No treatment plan on file."

### 3.7 Claims — **real** (claim-packet)

Purpose: build the paperwork for planned work. Never codes, never picks procedures.

Desktop:
```
┌ Claims ── FACT LABEL line ─────────── [Draft|Ready|Sent|Needs info|Paid] ┐
├─────────────────────────────┬──────────────────────────────────────────┤
│ CL-001 Morgan M.  draft     │ CL-001 · Spooky Mutual (SYNTHETIC)       │
│ CL-004 Felix F.  needs info │ Items: #19 (FDI 36) composite [plan]     │
│ CL-002 Gus G.    sent       │        #1 (FDI 18) extraction [plan]     │
│ CL-003 Ruby R.   paid       │ Accepted findings used: 1   Drafts: 0 ✓  │
│                             │ [Draft packet with Kiro]                 │
│                             │ ┌ Packet (Draft · AI) ────────────────┐  │
│                             │ │ MarkdownRenderer of packet          │  │
│                             │ └─────────────────────────────────────┘  │
│                             │ [Accept packet] [Reject]  (dentist)      │
│                             │ After accept: [Mark sent] (label only)   │
└─────────────────────────────┴──────────────────────────────────────────┘
```
320 px: list first; tapping a claim opens the detail full-width with a back Btn.
Rules on screen: the line "CDT code: from the office, not this tool" is visible in the detail header. If the analysis still has draft findings, "Draft packet" is disabled with the reason "The dentist must accept or reject 3 findings first" and a link to Imaging. Only accepted findings are sent (API §7).
Components: SegmentedControl (status), Card, Badge, Btn, MarkdownRenderer, InfoTip, EmptyState.
Data: `GET /claims`, `GET /claims/{id}`, `POST /claims`, `POST /runs` (`draft_claim_packet`), `POST /claims/{id}/accept|reject`, `PATCH /claims/{id}`.
States: no claims in a status → EmptyState "Nothing here." Run states as in Imaging.

### 3.8 Messages — mock, with real drafts; Halloween corner — **real**

Purpose: recalls, confirmations, post-op notes. Nothing is really sent (`network: false`); "Mark sent" is a label.

Desktop: SegmentedControl [Recalls | Confirmations | Post-op | 🎃 Halloween corner]. Left: list (patient, due, channel Badge, status Badge). Right: the message body in an Input (textarea), "Mark sent", and for post-op drafts "Draft with Kiro" (run `draft_post_op`) then Accept / Reject.
320 px: list, then detail full-width.

**Halloween corner** is a separate tab with its own look (purple-to-night gradient, orange accent, as in the current UI's `.is-hw`) and its own footer "Just for fun. Not dental advice." It never shows clinical findings, and clinical screens never show its content.
- Lists only patients with `consent.halloween: true`, showing who recorded the OK and when.
- Cards: title, caption, poem, costume, SVG (rendered with `<img src="data:image/svg+xml;...">`, never inline HTML, so scripts cannot run).
- "Make a card with Kiro" → picks the patient's photo and X-ray → provider notice → `POST /runs` (`halloween`) → Keep / Discard.
- Patient without consent: the Btn is disabled with "Only with the patient's OK".

Components: SegmentedControl, Card, Badge, Btn, Input, EmptyState, Skeleton.
Data: `GET /messages`, `PATCH /messages/{id}`, `POST /messages/{id}/accept|reject`, `GET /halloween`, `POST /halloween/{id}/accept|reject`, `POST /runs`.

### 3.9 About

Purpose: what this is, what it is not, and the settings.
Content: the fact label (`docs/FACT-LABEL.md`, bundled at build time with Vite `?raw` and rendered by MarkdownRenderer, because the installed app copy cannot read `docs/`), the data notice (§7), test-data credits (from `test-data/MANIFEST.md`, bundled the same way), and Settings: `test_data_root` Input with a "Check" Btn (`PUT /settings`, shows `no_manifest` errors), "Allow images outside test-data" Toggle (off; office manager only; InfoTip "Real patient images would go to the model provider"), "Reset demo data" Btn (type RESEED to confirm, `POST /admin/reseed`).
320 px: one column.

## 4. Real vs mock

| screen | data source | live agent? |
|---|---|---|
| Today | `practice.json` via store (mock) | no |
| Schedule | mock | no |
| Patients | mock | no |
| Patient chart | mock + real finding states, real note drafts | `draft_note` |
| Imaging | real images, real analyses | `analyze_image`, Accept/Reject |
| Treatment plan | mock | no |
| Claims | real packets on mock claims | `draft_claim_packet`, Accept/Reject |
| Messages | mock list, real post-op drafts | `draft_post_op` |
| Halloween corner | real | `halloween` |
| Assistant panel | real chat via `useChatLauncher` | yes, user presses send |
| Command Bar rows, "Patient" tab | real | chat only |

Cut for now: `contributes.sessionControls`, crons, binary upload, real SMS/email, editing appointments' time or chair, CDT anything.

"Mock" means the backend serves the fixture from its store. The UI's own mock adapter (API §8) serves the same shapes when the backend is absent, so the UI builder and the UX reviewer can work before the backend exists.

## 5. Agent action catalog

All runs use agent `dental-crew--dental-analyst` (the bridged file `~/.kiro/agents/dental-crew--dental-analyst.json`) through `ctx.turns.run`, session key `dental-crew-<patient_id>-<action>`, and save through the MCP server `dental-crew:store`. Prompt templates are in API §7.

| button (screen) | agent + skill | prompt template | API call | result shape | shows in | who must accept |
|---|---|---|---|---|---|---|
| Run AI read (Imaging) | dental-analyst + `dental-image-analysis` | API §7 `analyze_image` | `POST /runs {action: analyze_image}` → poll | AnalysisResult (`docs/CONTRACT.md`) → Analysis + Findings | Imaging list + tooth strip; chart dashed rings; Today "AI drafts" | dentist, per finding |
| Draft packet with Kiro (Claims) | dental-analyst + `claim-packet` | API §7 `draft_claim_packet` (accepted findings only) | `POST /runs {action: draft_claim_packet}` | packet markdown ending "Not billing advice." | Claims detail | dentist (Accept packet) |
| Draft a chart note (Chart, Imaging) | dental-analyst (no skill; rules in prompt) | API §7 `draft_note` | `POST /runs {action: draft_note}` | Note `{title, text}` | Chart → Notes, dashed | dentist or hygienist |
| Draft with Kiro (Messages, post-op) | dental-analyst | API §7 `draft_post_op` | `POST /runs {action: draft_post_op}` | Message `body` | Messages detail | dentist or hygienist |
| Make a card with Kiro (Halloween) | dental-analyst + `halloween-content` | API §7 `halloween` | `POST /runs {action: halloween}` | HalloweenItem text + SVG | Halloween corner only | anyone (Keep), consent required before run |
| Ask in chat (assistant panel) | dental-analyst | context block + user question | none (`useChatLauncher().openChat`) | chat reply | Crew chat | not stored; user reads it |
| Command Bar rows | dental-analyst | §2 table | none (host opens chat) | chat reply | Crew chat | not stored |

`dental-analyst` needs a prompt line for the tools: "When the message gives a Run id, save your output with the dental-crew store tool named in the message, then reply 'saved'." The integrator adds it (agent file owner).

## 6. Architecture and App Kit mapping

```
UI page (dist/index.mjs)            Gateway process                         Agent session
 useAppApi ──HTTP──► /api/apps/dental-crew/* ─► backend/routes.py (in-process)
   │                                   │  ctx.storage (data/kv/*.json)
   │ poll GET /runs/{id}               │  asyncio task ─► ctx.turns.run(key, prompt) ─► dental-analyst
   │                                   │                                               │ read image (read tool)
   │                                   │                                               │ skill
   │                                   │  reads data/inbox/{run}.json ◄── MCP stdio ◄──┘ save_* (dental-crew:store)
 useChatLauncher ─► Crew chat (assistant panel, Command Bar)
 panel.mjs ─► GET /context
```

| piece | how | source |
|---|---|---|
| page | `ui.entry: dist/index.mjs`, one `ui.pages[]` entry | kiro.dev/docs/crew/apps/manifest ("ui"); current `dental-crew/app.json` |
| HTTP from UI | `useAppApi()` `get/post/put/patch/del`, scoped by `permissions.api` | kiro.dev/docs/crew/apps/sdk ("Dashboard UI pages") |
| theme | `useTheme()` → `mode` (`light`/`dark`) toggles the token set in §8 | same page, hook table |
| toasts | `useNotify()(text)` on run done, accept, errors | same |
| sidebar badge | `useNavBadge()(count)` from `GET /counts`, refreshed every 30 s and after each accept | same |
| chat | `useChatLauncher().openChat({agent, message, autoSend: false})` | same; type stub already in `dental-crew/ui/src/sdk.d.ts` |
| UI kit | `@kirocrew/app-sdk/ui`: Card, CardTitle, Btn, Input, SearchInput, Badge, StatCard, Skeleton, ContentSkeleton, EmptyState, PageHeader, Toggle, InfoTip, SegmentedControl, MarkdownRenderer | sdk page ("Import from @kirocrew/app-sdk/ui") |
| routes | `backend.hooks.routes: "backend.routes:register_routes"`; `register_routes(ctx)` returns a list of objects with `method`, `path`, `handler(request, ctx)` | manifest page ("hooks"); `kiro_crew/apps/route_registry.py` (`_route_fields`, `dispatch`) |
| startup | `backend.hooks.on_startup: "backend.hooks:on_startup"` seeds the store and fails stale runs (API §2 rule 6) | manifest page; `apps/hooks_integration.py` |
| store | `ctx.storage.get/set` (keys in `data/kv/`), `permissions.storage: true` | `apps/app_storage.py`; `apps/context.py` line 309 |
| agent turns | `ctx.turns.run(key, text, agent=, timeout_secs=)`; key `<app>-<id>`; tools gated by the hook gate, never auto-approved by the app | `apps/agent_turn_sdk.py`; `permissions.agentTurns: true` (`apps/context.py` line 334) |
| redaction | `ctx.scrub.outbound(text)` before storing `reply_excerpt` | sdk page ("In-Gateway hooks only") |
| audit | `ctx.audit.record("finding_accept", "completed", resources="F-…")` on every accept and reject | same |
| MCP | `mcpServers.store` stdio, tools merged into agents that list `@dental-crew:store` | manifest page ("mcpServers"); `apps/bridges_mcp.py` line 1023 (namespacing); mochi agent `tools: ["@mochi:mochi"]` |
| panel tab | `contributes.panelTabs[0].entry: "dist/panel.mjs"` (resolved under the app's `ui/` dir, no `ui/` prefix) | `apps/manifest_contributes.py` `PanelTabConfig` docstring |
| commands | `contributes.commands[]`, `agent` must be one of the app's own | `apps/manifest.py` lines 833-850 |

## 7. Safety placement

| rule | where it shows | how it is enforced |
|---|---|---|
| Fact label | top line of the Imaging header; top line of Claims; on every AI card (finding list header, note draft, packet, post-op draft) as "Demo only. Not FDA-cleared. Not for clinical decisions." with an InfoTip linking About; footer link on every screen | UI component `<FactLine/>`; reviewer greps every AI card |
| SYNTHETIC banner | fixed strip on every screen and in the panel tab: "SYNTHETIC DEMO — made-up patients, public test images" | rendered by the app shell, outside screen code, so no screen can drop it |
| AI = draft until dentist Accept | dashed border + "Draft · AI" Badge; Accept/Reject only for role `dentist` (findings, packets) | API stores `decided_by`, `decided_at`; accepted state only via `/accept` |
| Nothing reaches a claim unless accepted | "Draft packet" disabled while drafts remain; packet input holds only accepted findings | API `409 findings_pending`; backend builds `accepted_result.json` |
| No CDT codes | no code column or field anywhere; Claims header line "CDT code: from the office, not this tool" | fixture has none; MCP and backend refuse `\bD\d{4}\b` (API §4) |
| Images go to the model provider | confirm Card before every run (Imaging, chart note, claims, post-op, Halloween) and above the assistant input: "Images and notes you send go to the model provider your Crew agent uses. They leave this machine." | API `400 notice_not_acknowledged` without `provider_notice_ack: true` |
| Uploads off by default | About Toggle off; attach-by-path refuses paths outside `test_data_root` | API `400 outside_test_data`; v2 has no binary upload |
| Halloween apart from clinical | own tab, own look, own footer; consent shown and required | API `403 consent_required`; separate store key |
| Patient privacy toward the model | prompts carry patient id and age only | API §7 |
| Fixed disclaimers | analysis cards end with "For dentist review only. Not a diagnosis. Not medical advice."; packets with "... Not billing advice." | contract `const`; MCP `missing_last_line` |

## 8. Design system

**Tokens.** Read dashboard theme variables with fallbacks, as `dental-crew/ui/src/styles.ts` does today (`--border`, `--text`, `--muted`, `--accent`, `--card`, `--warn`, `--font-body`, `--mono`). Add app tokens on `.dc-root`:

| token | light | dark | use |
|---|---|---|---|
| `--dc-bg` | `var(--bg, #fbfaf7)` | `var(--bg, #15171a)` | page |
| `--dc-surface` | `var(--card, #ffffff)` | `var(--card, #1e2126)` | cards |
| `--dc-text` | `var(--text, #1f2328)` | `var(--text, #e8eaed)` | body |
| `--dc-muted` | `var(--muted, #5b636e)` | `var(--muted, #a3abb5)` | secondary |
| `--dc-accent` | `var(--accent, #127a74)` | `var(--accent, #4fc3b8)` | primary Btn, focus |
| `--dc-healthy` | `#1a7f37` | `#3fb950` | healthy |
| `--dc-watch` | `#9a6700` | `#d29922` | watch |
| `--dc-treat` | `#c4321f` | `#ff7b72` | treat, high alerts |
| `--dc-done` | `#3b5bdb` | `#79a1ff` | done / existing |
| `--dc-draft` | `var(--muted)` dashed | same | AI draft outline |
| `--dc-viewer` | `#0b0c0e` | `#0b0c0e` | image viewer background (both modes) |
| `--dc-synthetic` | `#fff4d6` on `#5c4400` | `#3a2e00` on `#ffd866` | banner |

Mode comes from `useTheme().mode`; the class `.dc-dark` switches the fallbacks. Status is never color alone: each status also has a shape (○ healthy, ◐ watch, ◆ treat, ● done) and a text label.

**Type scale** (rem, base 14 px): 0.786 (11 px, labels), 0.857 (12 px, meta), 1 (14 px, body), 1.143 (16 px, card title), 1.429 (20 px, screen title), 2 (28 px, StatCard number). Tooth numbers use `--mono`. Line height 1.45 body, 1.2 titles.

**Spacing:** 4 px grid: 4, 8, 12, 16, 24, 32. Card padding 12 (phone) / 16 (desktop). Radius 8. Touch targets ≥ 44 × 44 px on phone, ≥ 36 px on desktop.

**Tooth chart visuals:** each tooth a 36 × 44 px button (28 × 40 at 320 px): Universal number (14 px, bold) above, FDI (11 px, muted) below, status glyph and fill tint from the status token at 15 % opacity, a 2 px dashed ring when the tooth has an AI draft finding, a solid ring when selected. Upper arch over lower; midline divider; the patient's right is on the viewer's left (dentist view), with a small "R | L" label.

**Accessibility:** WCAG 2.2 AA. Text contrast ≥ 4.5:1 and UI parts ≥ 3:1 in both modes (status tokens above chosen for that; the reviewer checks with a contrast tool). Every control reachable by Tab in reading order; visible focus ring 2 px `--dc-accent` with 2 px offset; tooth chart is a grid with arrow-key moves (`role="grid"`); viewer shortcuts listed under a "Keys" InfoTip; run state changes announced through an `aria-live="polite"` region; `prefers-reduced-motion` turns off pan easing, skeleton shimmer and the Halloween sparkle. Images have alt text from type, date and patient id ("Panoramic X-ray, 9 Nov 2026, P-001").

**Voice:** warm, short, plain. Talk like a kind front-desk colleague. Say "findings for dentist review", never "diagnosis". Examples: "No visits today. Enjoy the quiet.", "Waiting for the dentist", "Saved as a draft. The dentist decides." No blame in errors: "We could not load this X-ray. Check the test-data folder in About."

## 9. Permissions and target `app.json` (fragment for the integrator)

The integrator alone edits `dental-crew/app.json` and `dental-crew/agents/dental-analyst.json`. Merge this fragment; keep every other existing field.

```json
{
  "version": "0.2.0",
  "ui": {
    "entry": "dist/index.mjs",
    "pages": [{"route": "/apps/dental-crew", "label": "Dental", "icon": "Stethoscope"}]
  },
  "backend": {
    "hooks": {
      "routes": "backend.routes:register_routes",
      "on_startup": "backend.hooks:on_startup",
      "on_shutdown": "backend.hooks:on_shutdown"
    }
  },
  "mcpServers": {
    "store": {
      "command": "python3",
      "args": ["/Users/fadialzuabi/.kiro/crew/apps/dental-crew/backend/mcp_server.py"],
      "autoApprove": ["save_analysis", "save_note_draft", "save_claim_packet", "save_halloween"]
    }
  },
  "permissions": {
    "api": ["/api/apps/dental-crew", "/api/apps/dental-crew/*"],
    "storage": true,
    "agentTurns": true,
    "network": false
  },
  "contributes": {
    "commands": [
      {"id": "dental-analyze", "title": "Dental: read an X-ray or photo", "icon": "ScanLine", "agent": "dental-analyst",
       "keywords": ["xray", "x-ray", "dental", "radiograph"],
       "prompt": "Use the dental-image-analysis skill on {argument}. Findings for dentist review only.",
       "argument": {"kind": "text", "placeholder": "test-data/xray/...", "hint": "A path under test-data/"}},
      {"id": "dental-explain", "title": "Dental: explain a finding in plain words", "icon": "MessageCircle", "agent": "dental-analyst",
       "prompt": "Explain this dental finding in plain words for a patient, without a diagnosis: {argument}",
       "argument": {"kind": "text", "placeholder": "Third molar tilted forward"}},
      {"id": "dental-claim", "title": "Dental: help with a claim packet", "icon": "FileText", "agent": "dental-analyst",
       "prompt": "Use the claim-packet skill. Ask me for the result JSON and the treatment plan."},
      {"id": "dental-halloween", "title": "Dental: make a Halloween smile card", "icon": "Ghost", "agent": "dental-analyst",
       "prompt": "Use the halloween-content skill. First ask whether the patient agreed."}
    ],
    "panelTabs": [
      {"id": "patient", "title": "Patient", "menuLabel": "Dental patient", "menuDescription": "The patient and image open in Dental",
       "icon": "Stethoscope", "entry": "dist/panel.mjs"}
    ]
  }
}
```

`dental-analyst.json` change: `"tools": ["read", "glob", "grep", "@dental-crew:store"]`, plus the prompt line in §5.

Exact permission list (what the owner grants on update):

| permission | why | widens what |
|---|---|---|
| `api: /api/apps/dental-crew, /api/apps/dental-crew/*` | the UI calls its own routes | UI may call only these paths |
| `storage: true` | JSON store in `data/kv/` | app-scoped files |
| `agentTurns: true` | live runs on the app's own agent | the app can start agent turns on `dental-crew-*` sessions; tools stay behind the hook gate |
| `network: false` | unchanged | — |
| new `backend.hooks` | in-process Python | **app Python runs inside the gateway with full Crew privileges** (`docs/apps.md`, "Permissions and trust") |
| new `mcpServers.store` | write-back from the agent | a stdio process the agent starts; four auto-approved write tools that touch only `data/inbox/` |
| new `contributes` | Command Bar rows, one chat panel tab | UI surfaces only; no app code runs in the Command Bar |

Not asked: `sessionApproval`, `spawn`, `cron`, `events`, `chatSlots`, `memory`, `jobs`.

Note 2026-11-22 (integration review r3 #2, #6): `autoApprove` is removed from `app.json` because the gateway strips it for third-party apps, so every save asks the owner for approval; the "auto-approved" wording above and the uploads Toggle in §3.9 and §7 no longer apply (see `docs/API.md` change list).

Owner consent on update: the update adds a backend, an MCP server and `agentTurns`, so the owner must trust the app again (review point 2). Tell the owner before they press Update: "This version runs Python inside Kiro Crew, starts agent turns on its own dental-analyst agent, and adds a small local tool server that saves drafts. It makes no network calls of its own. The agent's model provider still sees the images you choose to send." Not verified: whether this build re-prompts on update (review "Not checked").

Known limits (shortcuts):
- `shortcut: the MCP script path is this machine's absolute install path; replace with a portable launcher when the platform resolves app-relative stdio args.`
- `shortcut: the agent name "dental-crew--dental-analyst" for ctx.turns and openChat is taken from the bridged file name; the backend builder confirms it with one live turn before building more.`

## 10. Build checklists

**UI builder** (owns `dental-crew/ui/src/*`, `dist/panel.mjs`; reads API.md and practice.json, edits neither):
1. App shell: SYNTHETIC banner, rail / bottom bar, hash router, PageHeader with "You are ▾" user picker, footer, assistant panel.
2. API client with the exact routes of `docs/API.md` and a mock adapter with the same functions (API §8). Mock on with `?mock=1` or a 404 health.
3. Screens §3.1-3.9 in this order: Today, Patients, Patient chart, Imaging, Claims, Messages + Halloween, Schedule, Treatment plan, About.
4. Viewer: zoom, pan, brightness, contrast, invert, compare with linked zoom; keyboard keys; no overlay on pixels.
5. Run flow component shared by all five actions: provider-notice confirm → `POST /runs` → poll → result → `useNotify`.
6. Hooks: `useAppApi`, `useTheme`, `useNotify`, `useNavBadge`, `useChatLauncher`; extend `src/sdk.d.ts` stubs for the new ones.
7. Only `@kirocrew/app-sdk/ui` components plus the tooth chart and viewer; tokens of §8.
8. `npm run typecheck` and `npm run build` pass; `dist/index.mjs` and `dist/panel.mjs` exist.
9. Screenshots at 1280 px and 320 px, light and dark, for each screen, in mock mode.

**Backend builder** (owns `dental-crew/backend/*`; reads API.md and practice.json, edits neither):
1. First: one live `ctx.turns.run` on `dental-crew--dental-analyst` and one `save_analysis` call through `@dental-crew:store` (review point 4). Report the result before building the rest.
2. `register_routes(ctx)` with every route in API §3, errors in the shared shape.
3. Store per API §5, single writer, one lock; seed rules; reseed with backup.
4. Run engine per API §2: task, queue of 2, timeouts, cancel, restart sweep, inbox read and re-check.
5. MCP server (`backend/mcp_server.py`, stdio, standard library only): the four tools of API §4 with the run-id gate and atomic writes.
6. Contract validation of every AnalysisResult against `docs/CONTRACT.md` (copy the schema into `backend/contract_schema.json`, since the installed copy cannot read `docs/`); a small test on one valid and one invalid result.
7. Role table API §6; `ctx.audit.record` on accept and reject; `ctx.scrub.outbound` on `reply_excerpt`.
8. Tests: seed counts (11 patients, 23 appointments, 15 analyses), each 4xx code once, run lifecycle with a fake `turns`.

**UX reviewer** checks, on the mock build first (review point 10), then live:
- Every screen at 320 px: no page-level horizontal scroll, targets ≥ 44 px, banner visible.
- Light and dark contrast (AA), focus order and ring, tooth chart arrow keys, viewer keys, reduced motion.
- Fact label on Imaging header, Claims, and every AI card; provider notice before every run; SYNTHETIC banner everywhere.
- No CDT code, no "diagnosis" wording, Universal before FDI everywhere a tooth appears.
- Drafts look different from accepted items; Accept/Reject hidden for non-dentists; claim packet blocked while drafts remain.
- Halloween corner never shows clinical text; clinical screens never show Halloween content; consent shown.
- Empty, loading and error states for each screen (force with `?mock=1&fail=<route>` in the mock adapter).
- Voice: short, warm, plain; no blame in errors.
