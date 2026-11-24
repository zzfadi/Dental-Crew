// R3h live check (not shipped): the real backend via harness/live_server.py, folder unset then set.
// Run: npx vite build --config harness/vite.harness.config.ts
//      (cd .. && <gateway python3> ui/harness/live_server.py 8766 &)
//      NODE_PATH=/tmp/pw/node_modules node harness/live.mjs
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PW ?? '/tmp/pw/node_modules/playwright-core')
const OUT = new URL('../../reports/ui/', import.meta.url).pathname
const BASE = 'http://127.0.0.1:8766/index.html?live=1'
const ROOT = '/Users/fadialzuabi/Developer/kiroween2026/test-data'
const res = {}
const rec = (k, ok, info = '') => { res[k] = { ok, info }; console.log(ok ? 'PASS' : 'FAIL', k, info) }
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const open = async (hash, w = 1280) => { const p = await browser.newPage({ viewport: { width: w, height: 900 } }); await p.goto(`${BASE}#/${hash}`); await p.waitForTimeout(1500); return p }
const shot = async (p, f) => { await p.screenshot({ path: OUT + f }) }
const drawn = p => p.$$eval('.dc-viewer img', is => is.map(i => i.complete && i.naturalWidth > 0 ? i.naturalWidth : 0))

{ const p = await open('imaging/IMG-001')
  const spot = !!(await p.$('.dc-viewer-unset .dc-unset-note')); const run = await p.$eval('button:has-text("Run AI read")', b => b.disabled); const note = !!(await p.$('.dc-runbtn .dc-unset-note'))
  const broken = (await p.$$('.dc-viewer img')).length
  await shot(p, 'r3h-unset-imaging-1280.png'); await p.close()
  const p2 = await open('patients/P-002/images'); const thumbs = (await p2.$$('.dc-thumb .dc-unset-note')).length; await shot(p2, 'r3h-unset-thumbs-1280.png'); await p2.close()
  const p3 = await open('halloween'); const hw = (await p3.$$('.dc-runbtn .dc-unset-note')).length; await p3.close()
  rec('unset_every_image_spot_and_ai_button_says_so', spot && run && note && broken === 0 && thumbs === 2 && hw === 2, `viewer_note=${spot} run_disabled=${run} run_note=${note} broken_imgs=${broken} thumb_notes=${thumbs} halloween_notes=${hw}`) }
{ const p = await open('about'); await p.fill('.dc-field input', ROOT); await p.click('button:has-text("Check")'); await p.waitForTimeout(800)
  const t = await p.evaluate(() => document.body.innerText); await p.close()
  rec('about_settings_saves_test_data_root', t.includes('Saved.') && !t.includes('Not set yet'), '') }
for (const [id, kind] of [['IMG-001', 'panoramic'], ['IMG-014', 'periapical'], ['IMG-003', 'photo']]) {
  const p = await open(`imaging/${id}`); await p.waitForTimeout(800)
  const w = await drawn(p); const run = await p.$eval('button:has-text("Run AI read")', b => b.disabled)
  await p.focus('.dc-viewer'); await p.keyboard.press('+'); await p.keyboard.press('+'); const z = await p.$eval('.dc-viewer img', i => i.style.transform)
  await shot(p, `r3h-${kind}-zoom-1280.png`)
  await p.keyboard.press('0'); await p.waitForTimeout(400); const fit = await p.$eval('.dc-viewer img', i => i.style.transform)
  const box = await p.$eval('.dc-viewer img', i => { const a = i.getBoundingClientRect(), b = i.parentElement.getBoundingClientRect(); return a.width <= b.width + 1 && a.height <= b.height + 1 && getComputedStyle(i).objectFit === 'contain' })
  await shot(p, `r3h-${kind}-fit-1280.png`); await p.close()
  rec(`live_${kind}_served_drawn_fit_zoom`, w.length === 1 && w[0] > 0 && !run && /scale\(1\.5625\)/.test(z) && /scale\(1\)/.test(fit) && box, `${id} naturalWidth=${w} zoom="${z}" fit_in_box=${box} run_enabled=${!run}`)
}
{ const p = await open('imaging/IMG-002'); await p.click('button:has-text("Compare")'); await p.waitForTimeout(1500)
  const w = await drawn(p); await p.focus('.dc-viewer'); await p.keyboard.press('+'); const z = await p.$$eval('.dc-viewer img', is => is.map(i => i.style.transform))
  await shot(p, 'r3h-compare-1280.png'); await p.close()
  rec('live_compare_two_drawn_linked_zoom', w.length === 2 && w.every(x => x > 0) && z[0] === z[1], `naturalWidth=${w} transforms equal=${z[0] === z[1]}`) }
writeFileSync(OUT + 'r3h-live-checks.json', JSON.stringify(res, null, 1))
await browser.close()
