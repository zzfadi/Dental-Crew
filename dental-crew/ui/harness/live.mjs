// R3h live check (not shipped): the real backend via harness/live_server.py, folder unset then set.
// Run: npx vite build --config harness/vite.harness.config.ts
//      (cd .. && <gateway python3> ui/harness/live_server.py 8766 &)
//      NODE_PATH=/tmp/pw/node_modules node harness/live.mjs
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PW ?? '/tmp/pw/node_modules/playwright-core')
const OUT = new URL('../../reports/ui/', import.meta.url).pathname
const BASE = `http://127.0.0.1:${process.env.LIVE_PORT ?? 8766}/index.html?live=1`
const ROOT = process.env.ROOT ?? new URL('../../../test-data', import.meta.url).pathname.replace(/\/$/, '') // this tree's test-data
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
  rec('unset_every_image_spot_and_ai_button_says_so', spot && run && note && broken === 0 && thumbs === 4 && hw === 2, `viewer_note=${spot} run_disabled=${run} run_note=${note} broken_imgs=${broken} thumb_notes=${thumbs} halloween_notes=${hw}`) }
{ const p = await open('about'); await p.fill('.dc-field input', ROOT); await p.click('button:has-text("Check")'); await p.waitForTimeout(800)
  const t = await p.evaluate(() => document.body.innerText); await p.close()
  rec('about_settings_saves_test_data_root', t.includes('Saved.') && !t.includes('Not set yet'), '') }
for (const [id, kind] of [['IMG-001', 'panoramic'], ['IMG-014', 'periapical'], ['IMG-003', 'photo']]) {
  const p = await open(`imaging/${id}`); await p.waitForTimeout(800)
  const w = await drawn(p); const run = await p.$eval('button:has-text("Run AI read")', b => b.disabled)
  await p.focus('.dc-viewer'); await p.keyboard.press('+'); await p.keyboard.press('+'); const z = await p.$eval('.dc-viewer img', i => i.style.transform)
  await shot(p, `r3h-${kind}-zoom-1280.png`)
  await p.keyboard.press('0'); await p.waitForTimeout(400); const fit = await p.$eval('.dc-viewer img', i => i.style.transform)
  const box = await p.$eval('.dc-viewer img', i => { const a = i.getBoundingClientRect(), b = i.parentElement.getBoundingClientRect(); return a.width <= b.width + 1 && a.height <= b.height + 1 && getComputedStyle(i).objectFit === 'scale-down' })
  await shot(p, `r3h-${kind}-fit-1280.png`); await p.close()
  rec(`live_${kind}_served_drawn_fit_zoom`, w.length === 1 && w[0] > 0 && !run && /scale\(1\.5625\)/.test(z) && /scale\(1\)/.test(fit) && box, `${id} naturalWidth=${w} zoom="${z}" fit_in_box=${box} run_enabled=${!run}`)
}
{ const p = await open('imaging/IMG-002'); await p.click('button:has-text("Compare")'); await p.waitForTimeout(1500)
  const w = await drawn(p); await p.focus('.dc-viewer'); await p.keyboard.press('+'); const z = await p.$$eval('.dc-viewer img', is => is.map(i => i.style.transform))
  await shot(p, 'r3h-compare-1280.png'); await p.close()
  rec('live_compare_two_drawn_linked_zoom', w.length === 2 && w.every(x => x > 0) && z[0] === z[1], `naturalWidth=${w} transforms equal=${z[0] === z[1]}`) }
// d-wire 0.3.0: new images on patients, view label, credit under each image, no upscale, About Credits, patient files.
{ const p = await open('patients/P-006/notes'); const t = await p.evaluate(() => document.body.innerText)
  const ids = await p.evaluate(async () => (await (await fetch('/api/apps/dental-crew/patients/P-006')).json()).images.map(i => [i.image.id, i.image.path]))
  await shot(p, 'dwire-chart-files-1280.png'); await p.close()
  rec('dwire_patient_files_named_on_chart', t.includes('Synthetic files on record') && ['synthetic_medical_history_002.md', 'synthetic_hba1c_002.json', 'synthetic_perio_chart_002.json', 'synthetic_soap_note_006.md'].every(f => t.includes(f)), `P-006 images=${ids.length}`)
  const intra = ids.find(([, path]) => path.includes('/intraoral/'))[0], photo = ids.find(([, path]) => path.includes('caries_photo'))
  const p2 = await open(`imaging/${intra}`); await p2.waitForTimeout(800); const t2 = await p2.evaluate(() => document.body.innerText)
  const cred = await p2.$eval('.dc-img-main .dc-credit', e => [e.innerText, e.querySelector('a')?.href])
  await shot(p2, 'dwire-intraoral-credit-1280.png'); await p2.close()
  rec('dwire_intraoral_label_and_credit', t2.includes('Intraoral X-ray (view not given)') && !/bitewing/i.test(t2) && cred[0].includes('Rashid, Umer') && cred[0].includes('resized, metadata removed') && cred[1] === 'https://creativecommons.org/licenses/by/4.0/', cred.join(' | '))
  if (photo) { const p3 = await open(`imaging/${photo[0]}`); await p3.waitForTimeout(800)
    const r = await p3.$eval('.dc-viewer img', i => { const b = i.getBoundingClientRect(); return { nw: i.naturalWidth, nh: i.naturalHeight, bw: Math.round(b.width), bh: Math.round(b.height), fit: getComputedStyle(i).objectFit } })
    await shot(p3, 'dwire-small-photo-native-1280.png'); await p3.close()
    rec('dwire_small_image_native_not_upscaled', r.fit === 'scale-down' && r.nw <= r.bw && r.nh <= r.bh, JSON.stringify(r)) } }
{ const p = await open('patients/P-002/images'); const labels = await p.$$eval('.dc-thumb', ts => ts.map(t => t.innerText.split('\n').join(' ')))
  await shot(p, 'dwire-child-thumbs-1280.png'); await p.close()
  const p2 = await open('patients/P-006/images'); const cut = await p2.evaluate(() => [...document.querySelectorAll('.dc-thumb img')].length); const credits = (await p2.$$('.dc-thumb .dc-credit')).length; await p2.close()
  rec('dwire_child_gets_age_films_thumbs_credited', labels.length === 4 && labels.every(l => l.includes('X-ray') || l.includes('photo')) && credits === cut && cut > 0, `P-002 thumbs=${labels.length}; P-006 thumbs with credit ${credits}/${cut}`) }
{ const p = await open('about'); const t = await p.$eval('.dc-credits', e => e.innerText).catch(() => '')
  await (await p.$('.dc-credits'))?.scrollIntoViewIfNeeded(); await shot(p, 'dwire-about-credits-1280.png'); await p.close()
  rec('dwire_about_credits_from_manifest', t.includes('Credits') && t.includes('Er, Sezgin') && t.includes('Zhang X') && t.includes('resized, metadata removed'), t.split('\n').length + ' lines') }

writeFileSync(OUT + 'r3h-live-checks.json', JSON.stringify(res, null, 1))
await browser.close()
