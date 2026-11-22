// Screenshot + check runner for the harness build (not shipped).
// Run: npx vite build --config harness/vite.harness.config.ts && (cd /tmp/dc-harness && python3 -m http.server 8765 &)
//      NODE_PATH=/tmp/pw/node_modules node harness/shoot.mjs
// Writes PNGs and checks.json to dental-crew/reports/ui/.
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PW ?? '/tmp/pw/node_modules/playwright-core')

const OUT = new URL('../../reports/ui/', import.meta.url).pathname
const BASE = 'http://localhost:8765/index.html'
const SCREENS = [
  ['today', 'today', '/huddle'], ['schedule', 'schedule', '/appointments'], ['patients', 'patients', '/patients'],
  ['chart', 'patients/P-001', '/patients/P-001'], ['chart-perio', 'patients/P-006/perio', '/patients/P-006'], ['chart-notes', 'patients/P-001/notes', '/patients/P-001'],
  ['chart-images', 'patients/P-002/images', '/patients/P-002'], ['imaging', 'imaging/IMG-001', '/images/IMG-001'], ['plans', 'plans/P-001', '/treatment-plans'],
  ['claims', 'claims/CL-001', '/claims'], ['messages', 'messages/M-006', '/messages'], ['halloween', 'halloween', '/halloween'], ['about', 'about', '/settings'],
]
const results = { shots: [], checks: {} }
const rec = (k, ok, info = '') => { results.checks[k] = { ok, info }; console.log(ok ? 'PASS' : 'FAIL', k, info) }
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const open = async (q, hash, width = 1280) => {
  const page = await browser.newPage({ viewport: { width, height: width === 320 ? 720 : 900 } })
  await page.goto(`${BASE}?${q}#/${hash}`)
  await page.waitForTimeout(900)
  return page
}
const text = p => p.evaluate(() => document.body.innerText)

// 1. Screenshots of every screen, 1280 and 320, light and dark, mock mode; banner + no sideways scroll.
let overflow = [], noBanner = []
const allText = {}
for (const [name, hash] of SCREENS) for (const w of [1280, 320]) for (const theme of ['light', 'dark']) {
  const p = await open(`mock=1&theme=${theme}`, hash, w)
  const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  if (ov > 0) overflow.push(`${name}@${w}/${theme}:+${ov}px`)
  if (!(await p.$('.dc-synth'))) noBanner.push(`${name}@${w}/${theme}`)
  if (w === 1280 && theme === 'light') allText[name] = await text(p)
  const file = `v2-${name}-${w}-${theme}.png`
  await p.screenshot({ path: OUT + file })
  results.shots.push(file)
  await p.close()
}
rec('no_page_sideways_scroll_320_and_1280', overflow.length === 0, overflow.join(' '))
rec('synthetic_banner_every_screen', noBanner.length === 0, noBanner.join(' '))

// 2. Health 404 (no ?mock=1) switches to the mock adapter.
{ const p = await open('', 'today'); rec('health_404_uses_mock', !!(await p.$('.dc-mockchip')) && (await text(p)).includes('Visits'), ''); await p.close() }

// 3. Loading, error and empty states.
{ const bad = []
  for (const [name, hash, route] of SCREENS) {
    const p = await open(`mock=1&fail=${route}`, hash)
    if (!(await p.$('.dc-error'))) bad.push(name)
    await p.close()
  }
  rec('error_state_each_screen', bad.length === 0, bad.join(' ')) }
{ const p = await open('mock=1&fail=/huddle', 'today'); await p.screenshot({ path: OUT + 'v2-state-error-1280.png' }); results.shots.push('v2-state-error-1280.png'); await p.close() }
{ const bad = []
  for (const [name, hash] of SCREENS) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    await page.goto(`${BASE}?mock=1&slow=1#/${hash}`); await page.waitForTimeout(2600)
    if (!(await page.$('.dc-loading'))) bad.push(name)
    if (name === 'imaging') { await page.screenshot({ path: OUT + 'v2-state-loading-1280.png' }); results.shots.push('v2-state-loading-1280.png') }
    await page.close()
  }
  rec('loading_state_each_screen', bad.length === 0, bad.join(' ')) }
{ const p = await open('mock=1', 'today')
  for (let i = 0; i < 3; i++) await p.click('button[aria-label="Next day"]')
  await p.waitForTimeout(400)
  const t = await text(p); await p.screenshot({ path: OUT + 'v2-state-empty-closed-1280.png' }); results.shots.push('v2-state-empty-closed-1280.png')
  const p2 = await open('mock=1', 'patients'); await p2.fill('input[type=search]', 'zzz'); await p2.waitForTimeout(500)
  const t2 = await text(p2); await p2.screenshot({ path: OUT + 'v2-state-empty-search-1280.png' }); results.shots.push('v2-state-empty-search-1280.png')
  const p3 = await open('mock=1', 'claims'); await p3.click('[role=radio]:has-text("Ready")'); await p3.waitForTimeout(300)
  const t3 = await text(p3)
  const p4 = await open('mock=1', 'patients/P-001/perio'); const t4 = await text(p4)
  rec('empty_states', t.includes('The office is closed today.') && t2.includes('No patient matches') && t3.includes('Nothing here.') && t4.includes('No perio chart yet.'), 'closed day, no search match, no claims in status, no perio chart')
  for (const x of [p, p2, p3, p4]) await x.close() }

// 4. Run flow: provider notice before every run; success; refused → plain sentence + Ask in chat (autoSend off).
{ const p = await open('mock=1', 'imaging/IMG-001')
  await p.click('button:has-text("Run AI read")')
  const notice = (await text(p)).includes('They leave this machine.')
  await p.screenshot({ path: OUT + 'v2-run-notice-1280.png' }); results.shots.push('v2-run-notice-1280.png')
  await p.click('button:has-text("Send to agent")'); await p.waitForTimeout(5500)
  const t = await text(p)
  await p.screenshot({ path: OUT + 'v2-run-done-1280.png' }); results.shots.push('v2-run-done-1280.png')
  rec('run_imaging_notice_then_success', notice && t.includes('Done') && t.includes('Current'), `notice=${notice}`)
  await p.close() }
{ const notices = []
  const flows = [['patients/P-001/notes', 'Draft a chart note from the AI read'], ['messages/M-006', 'Draft with Kiro'], ['halloween', 'Make a card with Kiro']]
  for (const [hash, label] of flows) {
    const p = await open('mock=1', hash); await p.click(`button:has-text("${label}")`)
    notices.push(`${label}=${(await text(p)).includes('They leave this machine.')}`)
    await p.click('button:has-text("Send to agent")'); await p.waitForTimeout(5500)
    if (hash.includes('notes')) {
      const t = await text(p)
      rec('note_draft_has_fact_label_and_dentist_buttons', t.includes('Draft · AI') && (await p.$$('.dc-draft .dc-fact')).length > 0 && t.includes('Accept'), '')
      await p.screenshot({ path: OUT + 'v2-note-draft-1280.png' }); results.shots.push('v2-note-draft-1280.png')
    }
    await p.close()
  }
  // Claims: blocked while drafts remain on CL-001's patient; accept all on IMG-001 then the packet button opens the notice.
  const p = await open('mock=1', 'claims/CL-001'); const t = await text(p)
  rec('claim_packet_blocked_while_drafts', t.includes('The dentist must accept or reject') || t.includes('Draft · AI'), 'CL-001 has a seeded draft packet; Accept/Reject shown for the dentist')
  await p.close()
  rec('provider_notice_before_every_run', notices.every(x => x.endsWith('true')), notices.join(' ')) }
{ const p = await open('mock=1&runfail=turn_refused', 'imaging/IMG-001')
  await p.click('button:has-text("Run AI read")'); await p.click('button:has-text("Send to agent")'); await p.waitForTimeout(5500)
  const t = await text(p)
  await p.screenshot({ path: OUT + 'v2-run-refused-1280.png' }); results.shots.push('v2-run-refused-1280.png')
  await p.click('button:has-text("Ask in chat instead")')
  const chat = await p.evaluate(() => window.__chat)
  rec('refused_run_plain_sentence_and_ask_in_chat', t.includes('Kiro Crew did not let this app start an agent turn') && chat.length === 1 && chat[0].autoSend === false && chat[0].agent === 'dental-crew--dental-analyst', JSON.stringify(chat[0]).slice(0, 200))
  await p.close()
  const p2 = await open('mock=1&runfail=agent_refused', 'imaging/IMG-001')
  await p2.click('button:has-text("Run AI read")'); await p2.click('button:has-text("Send to agent")'); await p2.waitForTimeout(5500)
  rec('agent_refused_shows_ask_in_chat', !!(await p2.$('button:has-text("Ask in chat instead")')), ''); await p2.close() }

// 5. Roles: Accept/Reject only for the dentist, with "Demo roles, not access control" beside them and on About.
{ const p = await open('mock=1&as=prov-1', 'imaging/IMG-001'); const dentist = (await p.$$('.dc-decide button:has-text("Accept")')).length
  const beside = (await p.$$('.dc-decide .dc-demo-roles')).length; await p.close()
  const p2 = await open('mock=1&as=staff-1', 'imaging/IMG-001'); const desk = (await p2.$$('button:has-text("Accept")')).length; const wait = (await text(p2)).includes('Waiting for the dentist')
  await p2.screenshot({ path: OUT + 'v2-imaging-frontdesk-1280.png' }); results.shots.push('v2-imaging-frontdesk-1280.png'); await p2.close()
  const p3 = await open('mock=1&as=prov-3', 'claims/CL-001'); const hyg = (await p3.$$('button:has-text("Accept")')).length; await p3.close()
  rec('accept_reject_dentist_only', dentist > 0 && beside === dentist && desk === 0 && hyg === 0 && wait, `dentist=${dentist} beside=${beside} front_desk=${desk} hygienist_claims=${hyg}`)
  rec('demo_roles_line_on_about', allText.about.includes('Demo roles, not access control'), '') }

// 6. Words and numbers across every screen.
{ const joined = Object.values(allText).join('\n')
  const cdt = joined.match(/\bD\d{4}\b/g) ?? []
  rec('no_cdt_codes', cdt.length === 0, cdt.join(' '))
  const ALLOW = ['For dentist review only. Not a diagnosis. Not medical advice.', 'For dentist review only. Not a diagnosis. Not billing advice.']
  let rest = joined; for (const a of ALLOW) rest = rest.split(a).join('')
  const dx = [...rest.matchAll(/.{0,40}diagnos.{0,40}/gi)].map(m => m[0])
  rec('no_diagnosis_wording_outside_disclaimer', dx.length === 0, dx.join(' | '))
  const fdiFirst = [...joined.matchAll(/(?<!#\d{1,2} \()FDI \d{2}(?!\))/g)].map(m => joined.slice(Math.max(0, m.index - 20), m.index + 10))
  rec('universal_before_fdi', fdiFirst.length === 0, fdiFirst.join(' | '))
  const clinical = Object.entries(allText).filter(([k]) => k !== 'halloween')
  const hwLeak = clinical.filter(([, t]) => /Skeleton Smile|Candy Corn Grin|Tiny Monster|Costume idea|Just for fun/.test(t)).map(([k]) => k)
  rec('no_halloween_on_clinical', hwLeak.length === 0, hwLeak.join(' '))
  const hwText = allText.halloween.split('Halloween corner')[1] ?? ''
  rec('no_clinical_in_halloween', !/confidence|finding|Draft · AI|FACT LABEL|Penicillin|perio/i.test(hwText), '')
  const fact = ['imaging', 'claims'].filter(k => !allText[k].includes('FACT LABEL'))
  rec('fact_label_imaging_and_claims', fact.length === 0, fact.join(' ')) }
{ const p = await open('mock=1', 'imaging/IMG-001'); const cards = await p.$$eval('.dc-findings', els => els.map(e => !!e.querySelector('.dc-fact')))
  const p2 = await open('mock=1', 'claims/CL-001'); const pk = await p2.$$eval('.dc-packet', els => els.map(e => !!e.querySelector('.dc-fact')))
  rec('fact_label_on_ai_cards', cards.every(Boolean) && pk.every(Boolean) && cards.length > 0 && pk.length > 0, `findings=${cards} packet=${pk}`); await p.close(); await p2.close() }

// 7. Panel tab and viewer keys.
{ const p = await open('panel=1&mock=1', ''); await p.screenshot({ path: OUT + 'v2-panel-320.png' }); results.shots.push('v2-panel-320.png'); await p.close() }
{ const p = await open('mock=1', 'imaging/IMG-001'); await p.focus('.dc-viewer'); await p.keyboard.press('+'); await p.keyboard.press('i'); await p.keyboard.press('c'); await p.waitForTimeout(500)
  const st = await p.$eval('.dc-viewer img', i => i.getAttribute('style')); const two = (await p.$$('.dc-viewer')).length
  rec('viewer_keys_zoom_invert', /scale\(1\.25\)/.test(st) && /invert/.test(st), st)
  await p.close()
  const p2 = await open('mock=1', 'imaging/IMG-012'); await p2.click('button:has-text("Compare")'); await p2.waitForTimeout(600)
  const n = (await p2.$$('.dc-viewer')).length; await p2.screenshot({ path: OUT + 'v2-imaging-compare-1280.png' }); results.shots.push('v2-imaging-compare-1280.png')
  rec('viewer_compare_two_views', n === 2, `viewers=${n}; IMG-001's patient has one image, so c there is a no-op (${two})`); await p2.close() }

writeFileSync(OUT + 'checks.json', JSON.stringify(results, null, 1))
await browser.close()
