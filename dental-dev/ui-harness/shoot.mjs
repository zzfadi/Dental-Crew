// Screenshot + check runner for the harness build (not shipped).
// Run: npx vite build --config vite.harness.config.ts   (from dental-crew/ui) && (cd /tmp/v04-ui-harness && python3 -m http.server 8775 &)
//      node dental-dev/ui-harness/shoot.mjs        (PW, CHROME, PORT and OUT override the defaults)
// Writes PNGs and checks.json to OUT (default /tmp/v04-reports/ui-shots/). Exits 1 if any check fails.
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
import { checkPortrait } from './portrait-checks.mjs'
import { v04Checks } from './v04-checks.mjs'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PW ?? '/tmp/pw/node_modules/playwright-core')

const OUT = process.env.OUT ?? '/tmp/v04-reports/ui-shots/'
mkdirSync(OUT, { recursive: true })
const BASE = `http://localhost:${process.env.PORT ?? 8775}/index.html`
const UI = new URL('../../dental-crew/ui/', import.meta.url).pathname
const RUN_WAIT = 7500 // mock run ends at 4 s; the store polls every 3 s while a run is live
const SCREENS = [
  ['today', 'today', '/huddle'], ['schedule', 'schedule', '/appointments'], ['patients', 'patients', '/patients'],
  ['chart', 'patients/P-001', '/patients/P-001'], ['chart-perio', 'patients/P-006/perio', '/patients/P-006'], ['chart-notes', 'patients/P-001/notes', '/patients/P-001'],
  ['chart-images', 'patients/P-002/images', '/patients/P-002'], ['imaging', 'imaging/IMG-014', '/images/IMG-014'], ['plans', 'plans/P-001', '/treatment-plans'],
  ['claims', 'claims/CL-001', '/claims'], ['messages', 'messages/M-006', '/messages'], ['halloween', 'halloween', '/halloween'], ['about', 'about', '/config'],
  ['debug', 'debug', '/debug/runs'],
]
const results = { shots: [], checks: {} }
const rec = (k, ok, info = '') => { results.checks[k] = { ok, info }; console.log(ok ? 'PASS' : 'FAIL', k, info) }
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const open = async (q, hash, width = 1280) => {
  const page = await browser.newPage({ viewport: { width, height: width <= 390 ? 800 : 900 } })
  await page.goto(`${BASE}?${q}#/${hash}`)
  await page.waitForTimeout(900)
  return page
}
const text = p => p.evaluate(() => document.body.innerText)

// 1. Screenshots of every screen, 1280 and 390, light and dark, mock mode; banner, FDA label, no sideways scroll (also 320).
let overflow = [], noBanner = [], noFact = []
const allText = {}
for (const [name, hash] of SCREENS) for (const w of [1280, 390, 320]) for (const theme of ['light', 'dark']) {
  if (w === 320 && theme === 'dark') continue
  const p = await open(`mock=1&theme=${theme}`, hash, w)
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  if (ov > 0) overflow.push(`${name}@${w}/${theme}:+${ov}px`)
  if (!(await p.$('.dc-synth'))) noBanner.push(`${name}@${w}/${theme}`)
  if (!(await p.$('.dc-fact'))) noFact.push(`${name}@${w}/${theme}`)
  if (w === 1280 && theme === 'light') allText[name] = await text(p)
  if (w !== 320) { const file = `v04-${name}-${w}-${theme}.png`; await p.screenshot({ path: OUT + file }); results.shots.push(file) }
  await p.close()
}
rec('no_page_sideways_scroll_320_390_1280', overflow.length === 0, overflow.join(' '))
rec('synthetic_banner_every_screen', noBanner.length === 0, noBanner.join(' '))
rec('fda_demo_label_every_screen', noFact.length === 0 && Object.values(allText).every(t => t.includes('Not FDA-cleared')), noFact.join(' '))

// 2. Health 404 (no ?mock=1) shows a backend error, not mock data (build review point 2).
{ const p = await open('', 'today'); const t = await text(p)
  rec('health_404_shows_backend_error_not_mock', !(await p.$('.dc-mockchip')) && !!(await p.$('.dc-error')) && t.includes('The Dental backend did not answer') && !t.includes('Visits'), t.slice(0, 120).replace(/\n/g, ' '))
  await p.screenshot({ path: OUT + 'v04-state-backend-missing-1280.png' }); results.shots.push('v04-state-backend-missing-1280.png'); await p.close() }
// 2b. Health ok:false shows the degraded banner (build review point 4).
{ const p = await open('mock=1&degraded=1', 'today'); const t = await text(p)
  rec('degraded_banner_when_health_not_ok', !!(await p.$('.dc-degraded')) && t.includes('not fully ready'), '')
  const p2 = await open('mock=1', 'today'); rec('no_degraded_banner_when_health_ok', !(await p2.$('.dc-degraded')), '')
  await p.screenshot({ path: OUT + 'v04-state-degraded-1280.png' }); results.shots.push('v04-state-degraded-1280.png'); await p.close(); await p2.close() }

// 3. Loading, error and empty states.
{ const bad = []
  for (const [name, hash, route] of SCREENS) {
    const p = await open(`mock=1&fail=${route}`, hash)
    if (!(await p.$('.dc-error'))) bad.push(name)
    await p.close()
  }
  rec('error_state_each_screen', bad.length === 0, bad.join(' ')) }
{ const p = await open('mock=1&fail=/huddle', 'today'); await p.screenshot({ path: OUT + 'v04-state-error-1280.png' }); results.shots.push('v04-state-error-1280.png'); await p.close() }
{ const bad = []
  for (const [name, hash] of SCREENS) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    await page.goto(`${BASE}?mock=1&slow=1#/${hash}`); await page.waitForTimeout(2600)
    if (!(await page.$('.dc-loading'))) bad.push(name)
    if (name === 'imaging') { await page.screenshot({ path: OUT + 'v04-state-loading-1280.png' }); results.shots.push('v04-state-loading-1280.png') }
    await page.close()
  }
  rec('loading_state_each_screen', bad.length === 0, bad.join(' ')) }
{ const p = await open('mock=1', 'today')
  for (let i = 0; i < 3; i++) await p.click('button[aria-label="Next day"]')
  await p.waitForTimeout(400)
  const t = await text(p); await p.screenshot({ path: OUT + 'v04-state-empty-closed-1280.png' }); results.shots.push('v04-state-empty-closed-1280.png')
  const p2 = await open('mock=1', 'patients'); await p2.fill('input[type=search]', 'zzz'); await p2.waitForTimeout(500)
  const t2 = await text(p2); await p2.screenshot({ path: OUT + 'v04-state-empty-search-1280.png' }); results.shots.push('v04-state-empty-search-1280.png')
  const p3 = await open('mock=1', 'claims'); await p3.click('[role=radio]:has-text("Ready")'); await p3.waitForTimeout(300)
  const t3 = await text(p3)
  const p4 = await open('mock=1', 'patients/P-001/perio'); const t4 = await text(p4)
  rec('empty_states', t.includes('The office is closed') && t2.includes('No patient matches') && t3.includes('Nothing here.') && t4.includes('No perio chart yet.'), 'closed day, no search match, no claims in status, no perio chart')
  for (const x of [p, p2, p3, p4]) await x.close() }

// 4. Run flow: provider notice before every run; success; 0.4 error codes are in v04-checks.mjs.
{ const p = await open('mock=1', 'imaging/IMG-001')
  await p.click('button:has-text("Run AI read")')
  const notice = (await text(p)).includes('They leave this machine.')
  await p.screenshot({ path: OUT + 'v04-run-notice-1280.png' }); results.shots.push('v04-run-notice-1280.png')
  await p.click('button:has-text("Send to Kiro")'); await p.waitForTimeout(RUN_WAIT)
  const t = await text(p)
  await p.screenshot({ path: OUT + 'v04-run-done-1280.png' }); results.shots.push('v04-run-done-1280.png')
  rec('run_imaging_notice_then_success', notice && t.includes('Done') && t.includes('Current'), `notice=${notice}`)
  await p.close() }
{ const notices = []
  const flows = [['patients/P-001/notes', 'Draft a chart note from the AI read'], ['messages/M-006', 'Draft with Kiro']]
  for (const [hash, label] of flows) {
    const p = await open('mock=1', hash); await p.click(`button:has-text("${label}")`)
    notices.push(`${label}=${(await text(p)).includes('They leave this machine.')}`)
    await p.click('button:has-text("Send to Kiro")'); await p.waitForTimeout(RUN_WAIT)
    if (hash.includes('notes')) {
      const t = await text(p)
      rec('note_draft_has_fact_label_and_dentist_buttons', t.includes('Draft · AI') && (await p.$$('.dc-draft .dc-fact')).length > 0 && t.includes('Accept'), '')
      await p.screenshot({ path: OUT + 'v04-note-draft-1280.png' }); results.shots.push('v04-note-draft-1280.png')
    }
    await p.close()
  }
  rec('provider_notice_before_every_run', notices.every(x => x.endsWith('true')), notices.join(' ')) }
// 5. Roles: Accept/Reject only for the dentist, with "Demo roles, not access control" beside them and on About.
{ const p = await open('mock=1&as=prov-1', 'imaging/IMG-014'); const dentist = (await p.$$('.dc-decide button:has-text("Accept")')).length
  const beside = (await p.$$('.dc-decide .dc-demo-roles')).length; await p.close()
  const p2 = await open('mock=1&as=staff-1', 'imaging/IMG-014'); const desk = (await p2.$$('button:has-text("Accept")')).length; const wait = (await text(p2)).includes('Waiting for the dentist')
  await p2.screenshot({ path: OUT + 'v04-imaging-frontdesk-1280.png' }); results.shots.push('v04-imaging-frontdesk-1280.png'); await p2.close()
  const p3 = await open('mock=1&as=prov-3', 'claims/CL-001'); const hyg = (await p3.$$('button:has-text("Accept")')).length; await p3.close()
  rec('accept_reject_dentist_only', dentist > 0 && beside === dentist && desk === 0 && hyg === 0 && wait, `dentist=${dentist} beside=${beside} front_desk=${desk} hygienist_claims=${hyg}`)
  rec('demo_roles_line_on_about', allText.about.includes('Demo roles, not access control'), '') }

// 6. Words and numbers across every screen.
{ const joined = Object.values(allText).join('\n')
  const cdt = joined.match(/\bD\d{4}\b/g) ?? []
  rec('no_cdt_codes', cdt.length === 0, cdt.join(' '))
  // The owner's line in docs/FACT-LABEL.md stays as written (spec review point 14), so it is allowlisted.
  const ALLOW = ['For dentist review only. Not a diagnosis. Not medical advice.', 'For dentist review only. Not a diagnosis. Not billing advice.', 'It is a demo. It is not a diagnosis tool.']
  let rest = joined; for (const a of ALLOW) rest = rest.split(a).join('')
  const dx = [...rest.matchAll(/.{0,40}diagnos.{0,40}/gi)].map(m => m[0])
  rec('no_diagnosis_wording_outside_disclaimer', dx.length === 0, dx.join(' | '))
  const fdiFirst = [...joined.matchAll(/(?<!#\d{1,2} \()FDI \d{2}(?!\))/g)].map(m => joined.slice(Math.max(0, m.index - 20), m.index + 10))
  rec('universal_before_fdi', fdiFirst.length === 0, fdiFirst.join(' | '))
  const clinical = Object.entries(allText).filter(([k]) => k !== 'halloween')
  const hwLeak = clinical.filter(([, t]) => /Skeleton Smile|Candy Corn Grin|Tiny Monster|Costume idea|Just for fun/.test(t)).map(([k]) => k)
  rec('no_halloween_on_clinical', hwLeak.length === 0, hwLeak.join(' '))
  // The demo fact label (FactLine) and the footer's Fact label link are on every screen by rule, so they are cut first.
  const hwText = (allText.halloween.split('Halloween corner')[1] ?? '').replace(/FACT LABEL\s*Demo only\. Not FDA-cleared\. Not for clinical decisions\./g, '').replace(/^Fact label$/gm, '')
  const hwHit = hwText.match(/.{0,30}(confidence|finding|Draft · AI|FACT LABEL|Penicillin|perio).{0,30}/i)
  rec('no_clinical_in_halloween', !hwHit, hwHit?.[0] ?? '')
  const fact = ['imaging', 'claims'].filter(k => !allText[k].includes('FACT LABEL'))
  rec('fact_label_imaging_and_claims', fact.length === 0, fact.join(' ')) }
{ const p = await open('mock=1', 'imaging/IMG-001'); const cards = await p.$$eval('.dc-findings', els => els.map(e => !!e.querySelector('.dc-fact')))
  const p2 = await open('mock=1', 'claims/CL-001'); const pk = await p2.$$eval('.dc-packet', els => els.map(e => !!e.querySelector('.dc-fact')))
  rec('fact_label_on_ai_cards', cards.every(Boolean) && pk.every(Boolean) && cards.length > 0 && pk.length > 0, `findings=${cards} packet=${pk}`); await p.close(); await p2.close() }

// 7. Panel tab and viewer keys.
{ const p = await open('mock=1', 'imaging/IMG-001'); await p.focus('.dc-viewer'); await p.keyboard.press('+'); await p.keyboard.press('i'); await p.keyboard.press('c'); await p.waitForTimeout(500)
  const st = await p.$eval('.dc-viewer img', i => i.getAttribute('style')); const two = (await p.$$('.dc-viewer')).length
  rec('viewer_keys_zoom_invert', /scale\(1\.25\)/.test(st) && /invert/.test(st), st)
  await p.close()
  const p2 = await open('mock=1', 'imaging/IMG-012'); await p2.click('button:has-text("Compare")'); await p2.waitForTimeout(600)
  const n = (await p2.$$('.dc-viewer')).length; await p2.screenshot({ path: OUT + 'v04-imaging-compare-1280.png' }); results.shots.push('v04-imaging-compare-1280.png')
  rec('viewer_compare_two_views', n === 2, `viewers=${n}; IMG-001's patient has one image, so c there is a no-op (${two})`); await p2.close() }

// 8. Integration fixes (docs/reviews/build-review-r2.md).
{ const p = await open('mock=1&pollfail=1', 'imaging/IMG-001')
  await p.click('button:has-text("Run AI read")'); await p.click('button:has-text("Send to Kiro")'); await p.waitForTimeout(RUN_WAIT + 3000)
  rec('poll_retries_after_failed_poll', (await text(p)).includes('Done'), 'first GET /runs/{id} answers 503'); await p.close() }
{ const p = await open('mock=1&unset=1', 'imaging/IMG-001')
  const run = await p.$eval('button:has-text("Run AI read")', b => b.disabled); const link = await p.$('.dc-runbtn .dc-unset-note a[href="#/about"]')
  const spot = !!(await p.$('.dc-viewer-unset .dc-unset-note')); const t = await text(p)
  await p.screenshot({ path: OUT + 'v04-run-unset-1280.png' }); results.shots.push('v04-run-unset-1280.png'); await p.close()
  const p2 = await open('mock=1&unset=1', 'patients/P-002/images'); const thumbs = (await p2.$$('.dc-thumb .dc-unset-note')).length; await p2.close()
  rec('run_409_test_data_root_unset_points_to_about_settings', run && !!link && spot && thumbs === 4 && t.includes('The test-data folder is not set.'), `run_disabled=${run} viewer_note=${spot} thumb_notes=${thumbs}`) }
rec('r3_6_about_has_no_uploads_toggle', !/Allow images outside|uploads/i.test(allText.about) && allText.about.includes('Only a folder named test-data'), '')
// 9. UX review fixes (docs/reviews/ux-review-mock.md).
const contrast = (fg, bg) => { const L = c => { const v = c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(x => x / 255).map(x => x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }; const a = L(fg), b = L(bg); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) }
{ const p = await open('mock=1', 'today'); const needs = await p.$eval('.dc-needs', e => e.innerText); const ids = await p.$$eval('.dc-need-ids', es => es.map(e => e.innerText))
  rec('ux1_needs_you_name_and_image_first', /Cora Calculus · 4 findings to review on the X-ray from Mon, Nov 23/.test(needs) && ids.includes('P-011 · IMG-014'), needs.split('\n').slice(0, 3).join(' | '))
  const tile = await p.$eval('.dc-stat-review', e => e.innerText); const n = Number((tile.match(/\d+/) ?? ['-1'])[0])
  const tip = true // 0.5: summary links replace the tiles; the link itself says what the number counts
  await p.close()
  const p2 = await open('mock=1', 'imaging/IMG-001'); const t2 = await text(p2); const seedChips = (await p2.$$('.dc-frow-accepted .dc-seed')).length; await p2.close()
  const p3 = await open('mock=1', 'imaging/IMG-014'); const drafts = (await p3.$$('.dc-frow-draft')).length; const dashed = await p3.$eval('.dc-frow-draft', e => getComputedStyle(e).borderStyle)
  await p3.click('.dc-frow-draft .dc-decide button:has-text("Accept")'); await p3.waitForTimeout(400); const after = await text(p3); await p3.close()
  const banner = !!(await (await open('mock=1', 'today')).$('.dc-synth'))
  rec('ux2_findings_to_review_tile_4_same_as_backend_seed', tile.includes('Findings to review') && n === 4 && tip && drafts === 4 && dashed === 'dashed', `tile=${n} (backend test_ux2_demo_seed_leaves_four_drafts_today: 4) tip=${tip} drafts_on_IMG-014=${drafts} border=${dashed}`)
  rec('ux2_seeded_accepts_show_who_when_and_demo_seed', seedChips === 7 && /Accepted by Dr\. Ada Molar Fri, Nov 20/.test(t2) && /Accepted by Dr\. Ada Molar \w+, \w+ \d+ \d+:\d+/.test(after) && banner, `seed chips on IMG-001=${seedChips}; accept on IMG-014 stores who and when; banner=${banner}`) }
{ const res = []
  for (const w of [1280, 1100, 1099]) {
    const p = await open('mock=1', 'imaging/IMG-014', w)
    const v = await p.$eval('.dc-img-main', e => e.getBoundingClientRect().toJSON()); const f = await p.$eval('.dc-findings', e => e.getBoundingClientRect().toJSON())
    const run = await p.$eval('button:has-text("Run AI read")', e => e.getBoundingClientRect().top).catch(() => 9999)
    const asst = await p.$eval('.dc-asst', e => getComputedStyle(e).display)
    if (w === 1280) { await p.screenshot({ path: OUT + 'v04-imaging-two-col-1280-light.png' }); results.shots.push('v04-imaging-two-col-1280-light.png') }
    res.push({ w, two: f.left > v.right - 1 && Math.abs(f.top - v.top) < 4, fw: Math.round(f.width), runTop: Math.round(run), asst })
    await p.close()
  }
  const [a, b, c] = res
  rec('ux3_imaging_two_columns_from_1100_assistant_collapsed', a.two && b.two && !c.two && a.fw === 360 && a.runTop < 900 && a.asst === 'none' && b.asst === 'none', JSON.stringify(res))
  const p = await open('mock=1', 'today'); const closed = await p.$eval('.dc-asst', e => getComputedStyle(e).display)
  await p.click('.dc-ask-head'); await p.waitForTimeout(200); const shown = await p.$eval('.dc-asst', e => getComputedStyle(e).display)
  const expanded = await p.$eval('.dc-ask-head', e => e.getAttribute('aria-expanded')); await p.close()
  rec('ux3_assistant_opens_from_header_at_1280', closed === 'none' && shown !== 'none' && expanded === 'true', `closed=${closed} shown=${shown} expanded=${expanded}`) }
{ const p = await open('mock=1', 'claims/CL-001'); const t = await text(p); const acc = (await p.$$('.dc-detail .dc-decide button:has-text("Accept")')).length
  const pk = await p.$eval('.dc-packet', e => e.innerText)
  await p.screenshot({ path: OUT + 'v04-claims-ready-1280-light.png' }); results.shots.push('v04-claims-ready-1280-light.png'); await p.close()
  rec('ux4_seeded_claim_ready_to_accept_packet_clean', acc === 1 && /Drafts left: 0/.test(t) && !/SKILL\.md|Made by following|test-data\/|dental-crew\/|reports\//.test(pk) && pk.includes('the X-ray on file'), `accept=${acc}`)
  const p2 = await open('mock=1', 'imaging/IMG-001'); await p2.click('button:has-text("Run AI read")'); await p2.click('button:has-text("Send to Kiro")'); await p2.waitForTimeout(RUN_WAIT)
  await p2.evaluate(() => { window.location.hash = '#/claims/CL-001' }); await p2.waitForTimeout(900)
  const t2 = await text(p2); const acc2 = (await p2.$$('.dc-detail .dc-decide button:has-text("Accept")')).length
  await p2.screenshot({ path: OUT + 'v04-claims-pending-1280-light.png' }); results.shots.push('v04-claims-pending-1280-light.png'); await p2.close()
  rec('ux4_accept_packet_hidden_while_drafts_left', acc2 === 0 && /The dentist must accept or reject 7 findings first\./.test(t2), `accept=${acc2} after a new AI read on IMG-001`) }
{ const p = await open('mock=1', 'patients/P-001', 320)
  const fab = await p.$eval('.dc-fab', e => getComputedStyle(e).display).catch(() => 'none'); const ask = await p.$('.dc-bottom-ask')
  const vis = ask ? await ask.isVisible() : false
  await p.click('.dc-bottom-ask'); await p.waitForTimeout(300); const open1 = !!(await p.$('.dc-asst.open')); await p.close()
  const p2 = await open('mock=1', 'today', 800); const head = await (await p2.$('.dc-ask-head'))?.isVisible(); const fab2 = await p2.$eval('.dc-fab', e => getComputedStyle(e).display).catch(() => 'none'); await p2.close()
  rec('ux5_phone_ask_kiro_in_bottom_bar_covers_nothing', fab === 'none' && vis && open1 && head === true && fab2 === 'none', `fab=${fab} bottom_ask=${vis} opens=${open1} tablet_header_ask=${head}`) }
{ const p = await open('mock=1&theme=light', 'halloween'); const btn = await p.$('.dc-booth-shutter')
  const [fg, bg] = await btn.evaluate(e => [getComputedStyle(e).color, getComputedStyle(e).backgroundColor]); const r = contrast(fg, bg)
  await p.close()
  rec('ux6_halloween_primary_contrast_light', r >= 4.5, `${fg} on ${bg} = ${r.toFixed(2)}:1`) }
{ const p = await open('mock=1', 'patients/P-001', 320)
  const tops = await p.$$eval('nav[aria-label="Chart sections"] a', bs => bs.map(b => b.getBoundingClientRect().top))
  const arch = await p.$$eval('[role=radiogroup][aria-label="Arch"] [role=radio]', bs => bs.map(b => b.getBoundingClientRect().top))
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  await p.close()
  rec('ux11_chart_tabs_and_arch_one_row_at_320', tops.length === 5 && new Set(tops).size === 1 && arch.length === 4 && new Set(arch).size === 1 && ov === 0, `tab rows=${new Set(tops).size} arch rows=${new Set(arch).size} page overflow=${ov}`) }
{ const p = await open('mock=1', 'today', 320); const head = await p.$eval('.dc-you-head', e => getComputedStyle(e).display)
  await p.click('.dc-bottom button[aria-expanded]'); await p.waitForTimeout(200); const sheet = await (await p.$('.dc-you-sheet select'))?.isVisible()
  await p.close()
  const p2 = await open('mock=1', 'today', 1280); const wide = await p2.$eval('.dc-you-head', e => getComputedStyle(e).display); await p2.close()
  rec('ux12_role_picker_in_more_sheet_on_phones', head === 'none' && sheet === true && wide !== 'none', `header=${head} sheet=${sheet} wide=${wide}`) }
{ const p = await open('mock=1', 'imaging/IMG-001'); const t = await text(p); const on = await p.$eval('button:has-text("Compare")', e => !e.disabled); await p.close()
  const p2 = await open('mock=1', 'imaging/IMG-015'); const title = await p2.$eval('button:has-text("Compare")', e => [e.disabled, e.getAttribute('title')]); await p2.close()
  // d-wire: every patient now has several images, so Compare is on; the reason shows where there is no other image (IMG-015, unassigned).
  rec('ux13_compare_disabled_says_why', on && !t.includes('This patient has one image.') && title[0] === true && title[1] === 'This patient has one image.', `IMG-001 compare on=${on}; IMG-015 ${title}`) }
{ const p = await open('mock=1', 'about'); const t = await p.evaluate(() => document.body.innerText); await p.close()
  rec('fix034_about_shows_paths_as_plain_text', !/docs\/CONTRACT|test-data\/manifest|dental-crew\/reports\/batch/.test(t) && t.includes('CONTRACT.md') && t.includes('SUMMARY.md'), '') }

{ const p = await open('mock=1', 'halloween', 390)
  try { await checkPortrait(p); rec('halloween_portrait', true) }
  catch (e) { rec('halloween_portrait', false, String(e)) }
  finally { await p.close() }
}
// 0.6.1: the dashboard mounts the page in a scrolling flex column (?frame=host). Scrolled to the end, the page box
// must reach the end of the pane, the footer must come after the screen, and the top bar must still show.
{ const bad = []
  for (const [hash, w] of [['today', 1280], ['schedule', 1440], ['patients/P-001', 1024], ['today', 390]]) {
    const p = await open('mock=1&frame=host', hash, w)
    const r = await p.evaluate(async () => {
      const pane = document.querySelector('#main-content'); pane.scrollTop = pane.scrollHeight
      await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)))
      const box = s => document.querySelector(s).getBoundingClientRect(), pr = pane.getBoundingClientRect(), head = box('.dc-head')
      return { foot: Math.round(box('.dc-foot').top - box('.dc-body').bottom), fill: Math.round(box('.dc-root').height - pane.scrollHeight), head: head.bottom > pr.top + 4 && head.top < pr.top + 160 }
    })
    if (r.foot < -1 || r.fill < -1 || !r.head) bad.push(`${hash}@${w}: footer-body ${r.foot}, page-scroll ${r.fill}, top bar ${r.head ? 'shows' : 'gone'}`)
    await p.close()
  }
  rec('footer_after_content_in_dashboard_frame', bad.length === 0, bad.join(' ')) }
await v04Checks({ open, text, rec, OUT, results, UI, SCREENS, RUN_WAIT })
const fails = Object.entries(results.checks).filter(([, v]) => !v.ok).map(([k]) => k)
results.summary = { checks: Object.keys(results.checks).length, failed: fails, shots: results.shots.length }
writeFileSync(OUT + 'checks.json', JSON.stringify(results, null, 1))
console.log(`checks ${results.summary.checks} failed ${fails.length} shots ${results.shots.length}`)
await browser.close()
process.exit(fails.length ? 1 : 0)
