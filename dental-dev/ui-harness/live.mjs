// 0.4 live check (not shipped): the page against the real backend code via live_server.py
// (fake ctx with the host JobSDK, fake turn runner, no AI, no gateway). Folder unset, then set through
// the stand-in gateway config route; runs v2, GET /runs, ask, debug routes, a run kept across screens.
// Run: HARNESS_OUT=/tmp/v04-live-harness npx vite build --config vite.harness.config.ts   (from dental-crew/ui)
//      (cd ../../dental-crew && HARNESS_OUT=/tmp/v04-live-harness <gateway python3.12> -s ../dental-dev/ui-harness/live_server.py 8766 &)
//      node dental-dev/ui-harness/live.mjs        (PW, CHROME, LIVE_PORT, OUT, ROOT override the defaults). Exits 1 on a failed check.
import { createRequire } from 'node:module'
import { mkdirSync, writeFileSync } from 'node:fs'
const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PW ?? '/tmp/pw/node_modules/playwright-core')
const OUT = process.env.OUT ?? '/tmp/v04-reports/live-shots/'
mkdirSync(OUT, { recursive: true })
const ORIGIN = `http://127.0.0.1:${process.env.LIVE_PORT ?? 8766}`
const BASE = `${ORIGIN}/index.html?live=1`
const API = '/api/apps/dental-crew'
const ROOT = process.env.ROOT ?? new URL('../../test-data', import.meta.url).pathname.replace(/\/$/, '') // this tree's test-data
const res = {}
const rec = (k, ok, info = '') => { res[k] = { ok, info }; console.log(ok ? 'PASS' : 'FAIL', k, info) }
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
const open = async (hash, w = 1280) => { const p = await browser.newPage({ viewport: { width: w, height: 900 } }); await p.goto(`${BASE}#/${hash}`); await p.waitForTimeout(1500); return p }
const shot = async (p, f) => { await p.screenshot({ path: OUT + f }) }
const text = p => p.evaluate(() => document.body.innerText)
const drawn = p => p.$$eval('.dc-viewer img', is => is.map(i => i.complete && i.naturalWidth > 0 ? i.naturalWidth : 0))
const call = (p, method, path, body) => p.evaluate(async ([m, u, b]) => {
  const r = await fetch(u, { method: m, headers: b ? { 'Content-Type': 'application/json' } : undefined, body: b ? JSON.stringify(b) : undefined })
  return { status: r.status, body: await r.json() }
}, [method, path.startsWith('/__') ? path : API + path, body])
const startRead = async p => { await p.click('button:has-text("Run AI read")'); await p.click('button:has-text("Send to Kiro")') }
const card = p => p.$eval('.dc-run[data-run]', e => [e.getAttribute('data-run'), e.getAttribute('data-state')]).catch(() => [null, null])
const isLive = s => ['queued', 'running', 'saving'].includes(s)
const until = async (fn, ms = 15000) => { const end = Date.now() + ms; let v; while (Date.now() < end) { v = await fn(); if (v) return v; await new Promise(r => setTimeout(r, 300)) } return v }
const DENTIST = { user_id: 'prov-1', provider_notice_ack: true }

// 0. Empty start: no patients; the owner's load action refuses while the folder is unset, then loads the
//    test practice from test-data/practice/ once the folder is set, and refuses a second time.
{ const p = await open('patients'); const t = await text(p); const pats = await call(p, 'GET', '/patients')
  const unset = await call(p, 'POST', '/debug/load-test-practice', {})
  await call(p, 'PUT', '/config', { test_data_root: ROOT })
  const ok = await call(p, 'POST', '/debug/load-test-practice', {}); const again = await call(p, 'POST', '/debug/load-test-practice', {})
  await call(p, 'PUT', '/config', {})  // back to unset for the checks below
  await shot(p, 'live-empty-patients-1280.png'); await p.close()
  rec('live_empty_start_then_load_test_practice', pats.body.patients.length === 0 && t.includes('No patients yet') && unset.status === 409 && unset.body.code === 'test_data_root_unset'
    && ok.status === 200 && ok.body.patients === 12 && again.status === 409 && again.body.details?.state === 'has_patients', `load=${ok.status} ${ok.body.patients} again=${again.status}`) }

// 1. Folder unset (config {}): every image spot and AI button says so; POST /runs answers 409 test_data_root_unset.
{ const p = await open('imaging/IMG-001')
  const spot = !!(await p.$('.dc-viewer-unset .dc-unset-note')); const run = await p.$eval('button:has-text("Run AI read")', b => b.disabled); const note = !!(await p.$('.dc-runbtn .dc-unset-note'))
  const broken = (await p.$$('.dc-viewer img')).length
  const cfg = await call(p, 'GET', '/config'); const h = await call(p, 'GET', '/health')
  const r = await call(p, 'POST', '/runs', { ...DENTIST, action: 'analyze_image', patient_id: 'P-001', image_id: 'IMG-001' })
  await shot(p, 'live-unset-imaging-1280.png'); await p.close()
  rec('unset_config_empty_health_and_409', JSON.stringify(cfg.body) === '{}' && h.body.test_data_root_set === false && h.body.synthetic === true && h.body.jobs_ok === true && r.status === 409 && r.body.code === 'test_data_root_unset' && typeof r.body.error === 'string',
    `config=${JSON.stringify(cfg.body)} health.jobs_ok=${h.body.jobs_ok} runs=${r.status} ${r.body.code}`)
  rec('unset_every_image_spot_and_ai_button_says_so', spot && run && note && broken === 0, `viewer_note=${spot} run_disabled=${run} run_note=${note} broken_imgs=${broken}`) }

// 2. Settings: a bad folder saves (the gateway does not check) but fails the backend check; then the real folder passes.
{ const p = await open('about'); await (await p.$(':is(h2,h3):has-text("Settings")')).scrollIntoViewIfNeeded()
  await p.fill('.dc-root-input', '/etc'); await p.click('button:has-text("Save")'); await p.waitForTimeout(900); const t1 = await text(p)
  await p.fill('.dc-root-input', ROOT); await p.click('button:has-text("Save")'); await p.waitForTimeout(900); const t2 = await text(p)
  const cfg = await call(p, 'GET', '/config'); const h = await call(p, 'GET', '/health')
  await shot(p, 'live-about-settings-saved-1280.png'); await p.close()
  rec('settings_via_config_route_rechecked_by_backend', t1.includes('did not pass the check') && t2.includes('Saved. The folder passed the check.') && cfg.body.test_data_root === ROOT && h.body.test_data_root_ok === true,
    `config=${JSON.stringify(cfg.body)} ok=${h.body.test_data_root_ok}`) }

// 3. Images: served from the real test-data folder, drawn, fit and zoom.
for (const [id, kind] of [['IMG-001', 'panoramic'], ['IMG-014', 'periapical'], ['IMG-003', 'photo']]) {
  const p = await open(`imaging/${id}`); await p.waitForTimeout(800)
  const w = await drawn(p); const run = await p.$eval('button:has-text("Run AI read")', b => b.disabled)
  await p.focus('.dc-viewer'); await p.keyboard.press('+'); await p.keyboard.press('+'); const z = await p.$eval('.dc-viewer img', i => i.style.transform)
  await p.keyboard.press('0'); await p.waitForTimeout(400); const fit = await p.$eval('.dc-viewer img', i => i.style.transform)
  await shot(p, `live-${kind}-1280.png`); await p.close()
  rec(`live_${kind}_served_drawn_fit_zoom`, w.length === 1 && w[0] > 0 && !run && /scale\(1\.5625\)/.test(z) && /scale\(1\)/.test(fit), `${id} naturalWidth=${w} zoom="${z}" run_enabled=${!run}`)
}
{ const p = await open('about'); const t = await p.$eval('.dc-credits', e => e.innerText).catch(() => ''); await p.close()
  rec('credits_from_manifest', /credits/i.test(t) && t.includes('resized, metadata removed'), t.split('\n').length + ' lines') }
{ const p = await open('patients/P-006/notes'); const t = await text(p); await p.close()
  rec('patient_files_named_on_chart', t.includes('Synthetic files on record') && t.includes('synthetic_perio_chart_002.json'), '') }

// 4. Refetch: window focus and a route change each call GET /runs on the real backend.
{ const p = await open('today'); let n = 0
  p.on('request', r => { if (r.method() === 'GET' && new URL(r.url()).pathname === API + '/runs') n++ })
  await p.waitForTimeout(500); const c0 = n
  await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await p.waitForTimeout(600); const c1 = n
  await p.evaluate(() => { window.location.hash = '#/patients' }); await p.waitForTimeout(800); const c2 = n; await p.close()
  rec('live_refetch_on_focus_and_route_change', c1 === c0 + 1 && c2 >= c1 + 1, `before=${c0} after_focus=${c1} after_route=${c2}`) }

// 5. A run started on Imaging is still shown after a screen change and back, then finishes (real job + engine).
let readId = null
{ const p = await open('imaging/IMG-014'); await startRead(p); await p.waitForTimeout(1200)
  const [id, s0] = await card(p); readId = id
  const dup = await call(p, 'POST', '/runs', { ...DENTIST, action: 'analyze_image', patient_id: 'P-011', image_id: 'IMG-014' })
  await p.evaluate(() => { window.location.hash = '#/today' }); await p.waitForTimeout(1200)
  const away = (await p.$$('.dc-run[data-run]')).length
  await p.evaluate(() => { window.location.hash = '#/imaging/IMG-014' }); await p.waitForTimeout(900)
  const [backId, backState] = await card(p)
  await shot(p, 'live-run-back-1280.png')
  const end = await until(async () => { const [, s] = await card(p); return s === 'succeeded' ? s : null })
  const t = await text(p)
  const one = await call(p, 'GET', `/runs/${id}`); const list = await call(p, 'GET', '/runs?limit=50')
  await shot(p, 'live-run-done-1280.png'); await p.close()
  const r = one.body.run
  rec('live_409_run_in_progress_details_run_id', dup.status === 409 && dup.body.code === 'run_in_progress' && dup.body.details?.run_id === id, `${dup.status} ${dup.body.code} details.run_id=${dup.body.details?.run_id}`)
  rec('live_run_kept_across_screen_change', !!id && isLive(s0) && backId === id && isLive(backState), `id=${id} start=${s0} cards_on_today=${away} back=${backId}/${backState}`)
  rec('live_run_finishes_after_coming_back', end === 'succeeded' && t.includes('Done'), `end=${end}`)
  rec('live_run_record_v2', r.v === 2 && r.state === 'succeeded' && r.runner === 'agent:dental-image-reader' && r.model === 'claude-sonnet-5.5' && !!r.job_id && r.output?.kind === 'analysis' && list.body.runs[0].id === id,
    `v=${r.v} runner=${r.runner} job_id=${!!r.job_id} output=${JSON.stringify(r.output)}`)
  const img = await (async () => { const q = await open('imaging/IMG-014'); const b = await call(q, 'GET', '/images/IMG-014'); await q.close(); return b.body })()
  rec('live_run_saved_as_draft_findings', img.current_analysis?.source === 'run' && img.findings.length > 0 && img.findings.every(f => f.state === 'draft'), `findings=${img.findings.length}`) }

// 6. Post-op draft (one-shot on the real engine) shows on Messages after a screen change.
{ const p = await open('messages/M-006'); await p.click('button:has-text("Draft with Kiro")'); await p.click('button:has-text("Send to Kiro")'); await p.waitForTimeout(800)
  const [id] = await card(p)
  await p.evaluate(() => { window.location.hash = '#/schedule' }); await p.waitForTimeout(800)
  await p.evaluate(() => { window.location.hash = '#/messages/M-006' }); await p.waitForTimeout(600)
  // the run card gives way to the draft text once the message has a body
  const shown = await until(async () => (await p.$$eval('textarea', ts => ts.map(t => t.value).join('\n'))).includes('Rest today. Call the office if worried.'))
  const m = await call(p, 'GET', '/runs/' + id); await shot(p, 'live-post-op-draft-1280.png'); await p.close()
  rec('live_post_op_lite_draft', !!id && shown && m.body.run.state === 'succeeded' && m.body.run.runner === 'agent:dental-quick-writer' && m.body.run.output?.kind === 'message', `run=${id} draft_shown=${shown}`) }

// 7. Ask Kiro: an in-page ask run; then a failed run (reply with no json block) shows its plain message.
{ const p = await open('patients/P-001')
  await p.click('.dc-ask-head'); await p.fill('.dc-asst input', 'Summarize this chart in plain words'); await p.click('.dc-asst button:has-text("Ask Kiro")')
  const a = await until(async () => { const t = await p.$eval('.dc-asst', e => e.innerText).catch(() => ''); return t.includes('Harness answer') ? t : null })
  await shot(p, 'live-ask-answer-1280.png')
  await p.fill('.dc-asst input', 'harness fail now'); await p.click('.dc-asst button:has-text("Ask Kiro")')
  const f = await until(async () => { const s = await p.$eval('.dc-answer', e => e.getAttribute('data-state')).catch(() => null); return s === 'failed' ? s : null })
  const tf = await p.$eval('.dc-asst', e => e.innerText).catch(() => ''); const chat = await p.evaluate(() => window.__chat)
  await shot(p, 'live-ask-failed-1280.png'); await p.close()
  rec('live_ask_answer_from_run_output', !!a && a.includes('For dentist review only') && chat.length === 0, `chats=${chat.length}`)
  rec('live_failed_run_plain_message', f === 'failed' && tf.includes('no_output'), tf.split('\n').slice(-3).join(' | ')) }

// 8. Debug view: owner sees runs with job status; prompt and reply; non-owner gets the plain 403.
{ const p = await open('debug'); await p.waitForTimeout(800)
  const rows = await p.$$eval('.dc-debug-table tbody tr', trs => trs.map(t => t.innerText))
  const d = await call(p, 'GET', '/debug/runs')
  await p.click(`.dc-debug-table button:has-text("${readId}")`); await p.waitForTimeout(800)
  const det = await p.$eval('.dc-debug-detail', e => e.innerText).catch(() => '')
  await shot(p, 'live-debug-1280.png')
  await call(p, 'POST', '/__harness/owner', { owner: false })
  const d403 = await call(p, 'GET', '/debug/runs'); const c403 = await call(p, 'PUT', '/config', { test_data_root: '/x' })
  await p.close()
  const q = await open('debug'); const t2 = await text(q); await shot(q, 'live-debug-403-1280.png'); await q.close()
  const s = await open('about'); await s.fill('.dc-root-input', '/x/test-data'); await s.click('button:has-text("Save")'); await s.waitForTimeout(800); const t3 = await text(s)
  await call(s, 'POST', '/__harness/owner', { owner: true }); await s.close()
  const job = d.body.runs.find(r => r.id === readId)?.job_status
  rec('live_debug_rows_job_status', rows.some(r => r.includes(readId)) && job === 'done', `rows=${rows.length} job_status=${job}`)
  rec('live_debug_detail_prompt_and_reply', det.includes('Harness reply, not a model') && det.includes(`Run id: ${readId}`), '')
  rec('live_debug_and_config_403_non_owner', d403.status === 403 && d403.body.code === 'owner_only' && c403.status === 403 && t2.includes('Only the Kiro Crew owner can open the debug view.') && t3.includes('Only the Kiro Crew owner can change settings.'), `${d403.status} ${d403.body.code}`) }

// 9. Cancel on the real job runner.
{ const p = await open('imaging/IMG-001'); await startRead(p); await p.waitForTimeout(1000)
  await p.click('.dc-run button:has-text("Cancel")'); await p.waitForTimeout(800)
  const [id, s] = await card(p); const t = await text(p)
  const r = await until(async () => { const d = await call(p, 'GET', '/debug/runs'); const j = d.body.runs.find(x => x.id === id)?.job_status; return j === 'cancelled' ? j : null }, 6000)
  const again = await call(p, 'POST', `/runs/${id}/cancel`, { user_id: 'prov-1' }); await p.close()
  rec('live_cancel_job_cancelled', s === 'cancelled' && t.includes('Cancelled') && r === 'cancelled' && again.status === 409 && again.body.code === 'conflict', `state=${s} job=${r} second_cancel=${again.status}`) }

// 10. Switch 4: images arrive as raw bytes (api.raw) and show through blob URLs; the booth form upload is raw JPEG parts.
{ const p = await open('imaging/IMG-001'); const types = []
  p.on('response', r => { if (/\/images\/[^/]+\/file$/.test(r.url())) types.push(r.headers()['content-type']) })
  await p.evaluate(() => { window.location.hash = '#/today' }); await p.waitForTimeout(300)
  await p.evaluate(() => { window.location.hash = '#/imaging/IMG-001' }); await p.waitForTimeout(1500)
  const srcs = await p.$$eval('img', xs => xs.map(x => x.getAttribute('src') || '').filter(s => !s.includes('/assets/')))
  const up = await p.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 96; c.height = 96; c.getContext('2d').fillRect(0, 0, 96, 96)
    const face = await new Promise(r => c.toBlob(r, 'image/jpeg', .9))
    const f = new FormData(); for (const [k, v] of Object.entries({ user_id: 'prov-1', look: 'Lantern keeper', consent: 'true', provider_notice_ack: 'true' })) f.append(k, v)
    f.append('face', face, 'face.jpg')
    const r = await fetch('/api/apps/dental-crew/halloween/portraits', { method: 'POST', body: f })
    return { status: r.status, body: await r.json() }
  })
  await shot(p, 'live-images-blob-1280.png'); await p.close()
  rec('live_images_blob_urls_and_raw_upload', srcs.length > 0 && srcs.every(s => s.startsWith('blob:')) && types.length > 0 && types.every(t => t.startsWith('image/'))
    && up.status === 202 && !!up.body.run?.portrait, `imgs=${srcs.length} first=${srcs[0]?.slice(0, 12)} types=${[...new Set(types)]} upload=${up.status}`) }

writeFileSync(OUT + 'live-checks.json', JSON.stringify(res, null, 1))
await browser.close()
const failed = Object.entries(res).filter(([, v]) => !v.ok).map(([k]) => k)
console.log(`${Object.keys(res).length} live checks, ${failed.length} failed${failed.length ? ': ' + failed.join(' ') : ''}`)
process.exit(failed.length ? 1 : 0)
