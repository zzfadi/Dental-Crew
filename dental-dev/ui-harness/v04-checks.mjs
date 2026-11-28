// 0.4 checks (not shipped): run store, Ask Kiro, settings, debug view, error messages, no chats.
// Called from shoot.mjs with its helpers.
import { existsSync, readdirSync, readFileSync } from 'node:fs'

export async function v04Checks({ open, text, rec, OUT, results, UI, SCREENS, RUN_WAIT }) {
  const shot = async (p, f) => { await p.screenshot({ path: OUT + f }); results.shots.push(f) }
  const SH = readFileSync(UI + 'src/shared.tsx', 'utf8')
  const msg = code => (SH.match(new RegExp(`\\n  ${code}: (['"])(.*?)\\1,`)) ?? [])[2]
  const startRead = async (p, hash) => { await p.click('button:has-text("Run AI read")'); await p.click('button:has-text("Send to Kiro")') }

  // Step 6: every run error code shows its short plain message, and no chat button.
  { const CODES = ['timeout', 'no_output', 'invalid_output', 'turn_refused', 'agent_refused', 'agent_error', 'gateway_restart', 'interrupted']
    const got = await Promise.all(CODES.map(async code => {
      const p = await open(`mock=1&runfail=${code}`, 'imaging/IMG-001')
      await startRead(p); await p.waitForTimeout(RUN_WAIT)
      const t = await text(p); const chatBtn = (await p.$$('button:has-text("chat")')).length
      if (code === 'turn_refused') await shot(p, 'v04-run-refused-1280.png')
      await p.close()
      return [code, !!msg(code) && t.includes(msg(code)) && t.includes(code) && chatBtn === 0]
    }))
    const p = await open('mock=1&runslow=1', 'imaging/IMG-001'); await startRead(p); await p.waitForTimeout(800)
    await p.click('.dc-run button:has-text("Cancel")'); await p.waitForTimeout(400); const tc = await text(p); await p.close()
    got.push(['cancelled_by_user', tc.includes('Cancelled') && tc.includes(msg('cancelled_by_user'))])
    rec('run_error_codes_plain_messages', got.every(g => g[1]), got.filter(g => !g[1]).map(g => g[0]).join(' ') || `${got.length} codes`) }

  // Step 6: every HTTP error code from POST /runs shows its short plain message.
  { const CODES = ['bad_request', 'missing_field', 'notice_not_acknowledged', 'too_long', 'image_not_patient', 'item_not_patient', 'bad_type', 'outside_test_data', 'unknown_user',
      'item_not_planned', 'not_in_manifest', 'confirm_required', 'already_attached', 'not_accepted', 'too_large', 'role_not_allowed', 'consent_required', 'owner_only',
      'not_found', 'file_missing', 'conflict', 'no_analysis', 'findings_pending']
    const bad = []
    for (let i = 0; i < CODES.length; i += 6) {
      const part = await Promise.all(CODES.slice(i, i + 6).map(async code => {
        const p = await open(`mock=1&startfail=${code}`, 'imaging/IMG-001')
        await startRead(p); await p.waitForTimeout(400)
        const t = await text(p); await p.close()
        return !!msg(code) && t.includes(msg(code)) && t.includes(code) ? null : code
      }))
      bad.push(...part.filter(Boolean))
    }
    const p = await open('mock=1&startfail=test_data_root_unset', 'imaging/IMG-001'); await startRead(p); await p.waitForTimeout(400)
    if (!(await text(p)).includes('The test-data folder is not set yet')) bad.push('test_data_root_unset')
    await shot(p, 'v04-http-error-1280.png'); await p.close()
    const p2 = await open('mock=1&startfail=run_in_progress', 'imaging/IMG-001'); await startRead(p2); await p2.waitForTimeout(400)
    if (!(await text(p2)).includes(msg('run_in_progress'))) bad.push('run_in_progress'); await p2.close()
    rec('http_error_codes_plain_messages', bad.length === 0, bad.join(' ') || `${CODES.length + 2} codes`) }

  // Contract error body: 409 run_in_progress keeps run_id in details (docs/CONTRACT.md 0.4).
  { const p = await open('mock=1', 'today')
    const r = await p.evaluate(() => [window.__runIdOf('{"error":"A run is going.","code":"run_in_progress","details":{"run_id":"R-0123456789ab"}}'), window.__codeOf('{"error":"A run is going.","code":"run_in_progress","details":{"run_id":"R-0123456789ab"}}'), window.__runIdOf('{"error":"x","code":"run_in_progress","run_id":"R-aaaaaaaaaaaa"}'), window.__runIdOf('{"error":"x","code":"conflict"}')])
    await p.close()
    rec('error_409_run_in_progress_details_run_id', r[0] === 'R-0123456789ab' && r[1] === 'run_in_progress' && r[2] === 'R-aaaaaaaaaaaa' && r[3] === null, JSON.stringify(r)) }

  // The run card no longer talks about save approvals.
  { const p = await open('mock=1', 'imaging/IMG-014'); await startRead(p); await p.waitForTimeout(2000)
    const t = await text(p); await shot(p, 'v04-run-live-1280-light.png'); await p.close()
    rec('run_card_says_run_keeps_going_no_save_prompt', t.includes('The run keeps going') && !t.includes('approve the save') && !t.includes('notification bell'), '') }

  // Step 4: settings read and write the gateway config route; {} reads as unset.
  { const p = await open('mock=1&unset=1', 'about'); await (await p.$(':is(h2,h3):has-text("Settings")')).scrollIntoViewIfNeeded()
    const t0 = await text(p); const v0 = await p.$eval('.dc-root-input', e => e.value)
    await shot(p, 'v04-about-settings-unset-1280-light.png')
    await p.fill('.dc-root-input', '/Users/someone'); await p.click('button:has-text("Save")'); await p.waitForTimeout(400); const t1 = await text(p)
    // 0.6.2: a path that fails the field's own check is reported on the field (validation message, aria-invalid).
    await p.fill('.dc-root-input', 'relative/test-data'); await p.click('button:has-text("Save")'); await p.waitForTimeout(300)
    const t2 = await p.$eval('.dc-root-input', e => `${e.validationMessage} aria-invalid=${e.getAttribute('aria-invalid')} focused=${document.activeElement === e}`)
    await p.fill('.dc-root-input', '/Users/demo/kiroween2026/test-data'); await p.click('button:has-text("Save")'); await p.waitForTimeout(500); const t3 = await text(p)
    const v3 = await p.$eval('.dc-root-input', e => e.value)
    await shot(p, 'v04-about-settings-saved-1280-light.png')
    await p.evaluate(() => { window.location.hash = '#/imaging/IMG-001' }); await p.waitForTimeout(800); const runOn = await p.$eval('button:has-text("Run AI read")', b => !b.disabled); await p.close()
    rec('settings_empty_config_reads_unset', v0 === '' && t0.includes('Not set yet'), `value='${v0}'`)
    rec('settings_put_config_then_health_check', t1.includes('did not pass the check') && t2.includes('starts with /') && t2.includes('aria-invalid=true') && t2.includes('focused=true') && t3.includes('Saved. The folder passed the check.') && !t3.includes('Not set yet') && v3.endsWith('/test-data') && runOn, `run_on_after_save=${runOn}`)
    const p2 = await open('mock=1&notowner=1', 'about'); await p2.fill('.dc-root-input', '/x/test-data'); await p2.click('button:has-text("Save")'); await p2.waitForTimeout(400); const t4 = await text(p2); await p2.close()
    rec('settings_put_403_owner_only_plain', t4.includes('Only the Kiro Crew owner can change settings.'), '')
    const src = readFileSync(UI + 'src/api.ts', 'utf8')
    rec('settings_uses_config_route_not_settings', src.includes("config: () => g<T.AppConfig>('/config')") && src.includes("'PUT', '/config'") && !/'\/settings'|'\/context'/.test(src), 'api.ts') }

  // Step 2: the run store keeps a run across screens and across leaving the page.
  { const p = await open('mock=1&runslow=1', 'imaging/IMG-001')
    await startRead(p); await p.waitForTimeout(1200)
    const id = await p.$eval('.dc-run[data-run]', e => e.getAttribute('data-run'))
    await p.evaluate(() => { window.location.hash = '#/today' }); await p.waitForTimeout(1500)
    await p.evaluate(() => { window.location.hash = '#/imaging/IMG-001' }); await p.waitForTimeout(900)
    const back = await p.$eval('.dc-run[data-run]', e => [e.getAttribute('data-run'), e.getAttribute('data-state')]).catch(() => [null, null])
    await shot(p, 'v04-run-store-back-1280-light.png')
    await p.evaluate(() => window.__unmount()); await p.waitForTimeout(1500); const away = !!(await p.$('#away'))
    await p.evaluate(() => window.__remount()); await p.waitForTimeout(1200)
    const again = await p.$eval('.dc-run[data-run]', e => [e.getAttribute('data-run'), e.getAttribute('data-state')]).catch(() => [null, null])
    let end = null; for (let i = 0; i < 16 && end !== 'succeeded'; i++) { await p.waitForTimeout(1000); end = await p.$eval('.dc-run[data-run]', e => e.getAttribute('data-state')).catch(() => null) }
    const t = await text(p); await shot(p, 'v04-run-store-done-1280-light.png'); await p.close()
    const live = s => ['queued', 'running', 'saving'].includes(s)
    rec('run_store_survives_screen_change', !!id && back[0] === id && live(back[1]), `id=${id} back=${back}`)
    rec('run_store_survives_leaving_page', away && again[0] === id && live(again[1]), `again=${again}`)
    rec('run_store_run_finishes_after_coming_back', end === 'succeeded' && t.includes('Done') && t.includes('Current'), `end=${end}`) }
  // Join: a window focus and a route change each refetch GET /runs (no live run, so the 30 s poll is not the cause).
  { const p = await open('mock=1', 'today'); await p.waitForTimeout(600)
    const n = () => p.evaluate(() => window.__runsGets ?? 0)
    const c0 = await n(); await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await p.waitForTimeout(400)
    const c1 = await n(); await p.evaluate(() => { window.location.hash = '#/patients' }); await p.waitForTimeout(600)
    const c2 = await n(); await p.close()
    rec('run_store_refetch_on_focus_and_route_change', c0 >= 1 && c1 === c0 + 1 && c2 >= c1 + 1, `mount=${c0} after_focus=${c1} after_route=${c2}`) }
  // Switch 6: polling pauses while useAppInfo().active is false or the tab is hidden, refetches once on return,
  // asks only for live runs (GET /runs/{id}) while one is live, and keeps today's timing when active is absent.
  const counts = p => p.evaluate(() => [window.__runsGets ?? 0, window.__runGets ?? 0])
  const setHidden = (p, h) => p.evaluate(v => { Object.defineProperty(document, 'visibilityState', { value: v ? 'hidden' : 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')) }, h)
  for (const [kind, off, on] of [['inactive', p => p.evaluate(() => window.__setActive(false)), p => p.evaluate(() => window.__setActive(true))],
                                 ['hidden', p => setHidden(p, true), p => setHidden(p, false)]]) {
    const p = await open('mock=1&runslow=1', 'imaging/IMG-001'); await startRead(p); await p.waitForTimeout(500)
    const [l0, r0] = await counts(p); await p.waitForTimeout(3500); const [l1, r1] = await counts(p)
    await off(p); await p.waitForTimeout(100); const [l2, r2] = await counts(p); await p.waitForTimeout(4000); const [l3, r3] = await counts(p)
    await on(p); await p.waitForTimeout(400); const [l4] = await counts(p); await p.waitForTimeout(3300); const [, r5] = await counts(p); await p.close()
    if (kind === 'inactive') rec('run_store_live_polls_only_live_runs', r1 > r0 && l1 === l0, `run_gets=${r1 - r0} list_gets=${l1 - l0} in 3.5 s`)
    rec(`run_store_pauses_when_${kind}`, l3 === l2 && r3 === r2, `list_gets=${l3 - l2} run_gets=${r3 - r2} in 4 s ${kind}`)
    rec(`run_store_refetches_once_when_${kind === 'inactive' ? 'active' : 'visible'}_again`, l4 === l3 + 1 && r5 > r3, `list_gets=${l4 - l3} run_gets_after=${r5 - r3}`) }
  { const p = await open('mock=1&runslow=1&noactive=1', 'imaging/IMG-001'); await startRead(p); await p.waitForTimeout(500)
    const [, r0] = await counts(p); await p.waitForTimeout(3500); const [, r1] = await counts(p); await p.close()
    rec('run_store_polls_without_active_flag', r1 > r0, `run_gets=${r1 - r0} in 3.5 s, host gives no active`) }
  { const p = await open('mock=1', 'imaging/IMG-001')
    await startRead(p); await p.waitForTimeout(500)
    await p.evaluate(() => { window.location.hash = '#/today' }); await p.waitForTimeout(RUN_WAIT)
    const toasts = await p.evaluate(() => window.__toasts); await p.close()
    rec('run_store_polls_on_other_screens', toasts.some(x => x.includes('AI read saved as a draft')), toasts.join(' | ')) }
  { const p = await open('mock=1&runslow=1', 'messages/M-006')
    await p.click('button:has-text("Draft with Kiro")'); await p.click('button:has-text("Send to Kiro")'); await p.waitForTimeout(800)
    const p1 = await p.$eval('.dc-run[data-run]', e => e.getAttribute('data-run')).catch(() => null)
    await p.evaluate(() => { window.location.hash = '#/imaging/IMG-001' }); await p.waitForTimeout(800)
    const other = (await p.$$('.dc-run[data-run]')).length
    await p.evaluate(() => { window.location.hash = '#/messages/M-006' }); await p.waitForTimeout(800)
    const mine = await p.$eval('.dc-run[data-run]', e => e.getAttribute('data-run')).catch(() => null); await p.close()
    rec('run_store_matches_by_action_and_target', !!p1 && other === 0 && mine === p1, `post-op run ${p1}; cards on IMG-001=${other}; back on M-006=${mine}`) }
  // Step 3: Ask Kiro runs in the page (action ask) and shows run.output.text; no chat opens.
  { const p = await open('mock=1', 'patients/P-001')
    await p.click('.dc-ask-head'); await p.waitForTimeout(200)
    const hint = (await p.$eval('.dc-asst', e => e.innerText)).includes('Type a question first.')
    await p.fill('.dc-asst input', 'Summarize this chart in plain words'); await p.click('.dc-asst button:has-text("Ask Kiro")'); await p.waitForTimeout(600)
    const live = await p.$eval('.dc-answer', e => e.getAttribute('data-state')).catch(() => null)
    await p.evaluate(() => { window.location.hash = '#/patients/P-001/notes' }); await p.waitForTimeout(RUN_WAIT)
    const a = await p.$eval('.dc-asst', e => e.innerText); const chat = await p.evaluate(() => window.__chat)
    const fact = !!(await p.$('.dc-asst .dc-fact')); const banner = !!(await p.$('.dc-synth'))
    await shot(p, 'v04-ask-answer-1280-light.png'); await p.close()
    rec('ask_kiro_in_page_answer_from_run_output', hint && ['queued', 'running', 'saving'].includes(live) && a.includes('Patient P-001 (synthetic)') && a.includes('You asked') && a.includes('For dentist review only') && chat.length === 0, `live=${live} chats=${chat.length}`)
    rec('ask_kiro_fda_label_and_banner', fact && banner, '')
    for (const theme of ['light', 'dark']) for (const w of [1280, 390]) {
      const q = await open(`mock=1&theme=${theme}`, 'patients/P-001', w)
      await q.click(w === 390 ? '.dc-bottom-ask' : '.dc-ask-head'); await q.waitForTimeout(200)
      await q.fill('.dc-asst input', 'What changed since the last visit?'); await q.click('.dc-asst button:has-text("Ask Kiro")'); await q.waitForTimeout(RUN_WAIT)
      await shot(q, `v04-ask-${w}-${theme}.png`); await q.close()
    }
    const p2 = await open('mock=1', 'today'); const t2 = await p2.$eval('.dc-asst', e => e.innerText); await p2.close()
    rec('ask_kiro_needs_open_patient', t2.includes('Open a patient chart first.') && !t2.includes('Try asking'), '')
    const p3 = await open('mock=1&startfail=too_long', 'patients/P-001'); await p3.click('.dc-ask-head'); await p3.fill('.dc-asst input', 'x'); await p3.click('.dc-asst button:has-text("Ask Kiro")'); await p3.waitForTimeout(400)
    const t3 = await p3.$eval('.dc-asst', e => e.innerText); await p3.close()
    rec('ask_kiro_http_error_plain', t3.includes('That text is too long.'), '') }

  // Step 5: debug view at #/debug, linked at the bottom of About; read-only; 403 owner_only.
  { const p = await open('mock=1', 'imaging/IMG-001')
    await startRead(p); await p.waitForTimeout(500)
    const id = await p.$eval('.dc-run[data-run]', e => e.getAttribute('data-run'))
    await p.evaluate(() => { window.location.hash = '#/about' }); await p.waitForTimeout(700)
    const last = await p.$eval('.dc-about', e => { const a = e.lastElementChild?.querySelector('a'); return a ? a.getAttribute('href') : null })
    await p.click('a[href="#/debug"]'); await p.waitForTimeout(800)
    const heads = await p.$$eval('.dc-debug-table th', ths => ths.map(t => t.innerText.trim()))
    const row = await p.$$eval('.dc-debug-table tbody tr', trs => trs.map(t => t.innerText))
    const writes = await p.$$eval('.dc-debug button', bs => bs.map(b => b.innerText.trim()).filter(t => !/^(Refresh|Load test practice|R-[0-9a-f]{12})$/.test(t)))
    await p.click(`.dc-debug-table button:has-text("${id}")`); await p.waitForTimeout(500)
    const det = await p.$eval('.dc-debug-detail', e => e.innerText).catch(() => '')
    await shot(p, 'v04-debug-detail-1280-light.png')
    await p.click('button:has-text("Open debug chat")'); const chat = await p.evaluate(() => window.__chat); await p.close()
    rec('debug_linked_at_bottom_of_about', last === '#/debug', `last link=${last}`)
    rec('debug_table_columns_and_row', ['Run', 'Action', 'State', 'Runner', 'Model', 'Created', 'Started', 'Finished', 'Error', 'Job'].every(h => heads.map(x => x.toLowerCase()).includes(h.toLowerCase())) && row.some(r => r.includes(id)), heads.join(','))
    rec('debug_read_only_and_detail', writes.length === 0 && /prompt/i.test(det) && /reply/i.test(det), `other buttons=${writes}`)
    rec('debug_chat_only_open_chat', chat.length === 1 && chat[0].agent === 'dental-debug' && chat[0].autoSend === false && chat[0].message === `Look at run ${id}`, JSON.stringify(chat))
    for (const theme of ['light', 'dark']) for (const w of [1280, 390]) {
      const q = await open(`mock=1&theme=${theme}`, 'imaging/IMG-001', w); await startRead(q); await q.waitForTimeout(300)
      await q.evaluate(() => { window.location.hash = '#/debug' }); await q.waitForTimeout(800)
      await shot(q, `v04-debug-run-${w}-${theme}.png`); await q.close()
    }
    const p2 = await open('mock=1&notowner=1', 'debug'); const t2 = await text(p2); const rows = (await p2.$$('.dc-debug-table')).length
    await shot(p2, 'v04-debug-403-1280-light.png'); await p2.close()
    rec('debug_403_owner_only_plain', t2.includes('Only the Kiro Crew owner can open the debug view.') && rows === 0 && t2.includes('Not FDA-cleared') && t2.includes('SYNTHETIC'), '') }

  // Empty start (0.4): a fresh store shows a friendly empty state on every list screen, no error and no crash;
  // the owner's debug action loads the test practice; the shipped dist holds no test data.
  { const EMPTY = [['today', 'No visits today'], ['schedule', ''], ['patients', 'No patients yet'], ['imaging', 'Pick a patient'], ['plans', 'Pick a patient'],
      ['claims', 'Nothing here'], ['messages', 'No messages here'], ['halloween', 'Print tray'], ['about', 'Settings'], ['debug', 'No runs yet']]
    const bad = []
    for (const [hash, want] of EMPTY) {
      const p = await open('mock=1&empty=1', hash); const errs = []; p.on('pageerror', e => errs.push(e.message)); await p.waitForTimeout(300)
      const t = await text(p); const cards = (await p.$$('.dc-error')).length
      if (hash === 'patients') await shot(p, 'v04-empty-patients-1280-light.png')
      if (errs.length || cards || !t.trim() || (want && !t.includes(want)) || t.includes('Morgan')) bad.push(`${hash}(err=${errs.length} cards=${cards})`)
      await p.close()
    }
    rec('empty_start_friendly_empty_states', bad.length === 0, bad.join(' ') || `${EMPTY.length} screens`)
    const p = await open('mock=1&empty=1', 'debug'); await p.click('button:has-text("Load test practice")'); await p.waitForTimeout(600)
    const toasts = await p.evaluate(() => window.__toasts); await p.evaluate(() => { window.location.hash = '#/patients' }); await p.waitForTimeout(800)
    const rows = (await text(p)).includes('Cora Calculus')
    await p.evaluate(() => { window.location.hash = '#/debug' }); await p.waitForTimeout(500); await p.click('button:has-text("Load test practice")'); await p.waitForTimeout(500)
    const toasts2 = await p.evaluate(() => window.__toasts); await p.close()
    rec('debug_load_test_practice', toasts.some(x => x.startsWith('Test practice loaded: 12 patients')) && rows && toasts2.some(x => x.includes('already holds patients')), toasts2.join(' | '))
    const dist = readFileSync(UI + 'dist/index.mjs', 'utf8')
    const hits = ['Cora Calculus', 'Pip Pumpkinseed', 'Ada Molar', 'Pumpkin Patch Family Dental', 'practice@1'].filter(n => dist.includes(n))
    rec('dist_has_no_test_data', hits.length === 0 && !dist.includes('"result_path"'), hits.join(', ')) }

  // Steps 1 and 8: no chats in the app path, host API calls only, no panel.
  { const files = readdirSync(UI + 'src').filter(f => /\.tsx?$/.test(f) && !f.endsWith('.d.ts'))
    const all = files.map(f => [f, readFileSync(UI + 'src/' + f, 'utf8')])
    const hit = re => all.filter(([, t]) => re.test(t)).map(([f]) => f)
    const dist = readFileSync(UI + 'dist/index.mjs', 'utf8')
    // dist also bundles docs/FACT-LABEL.md (backend-owned) for About; report what it names, but the bar is ui/src.
    const fl = readFileSync(UI + '../../docs/FACT-LABEL.md', 'utf8')
    rec('no_agent_names_in_src', hit(/dental-analyst|reader-/).length === 0, hit(/dental-analyst|reader-/).join(' ') + (/dental-analyst/.test(fl) ? ' (note: docs/FACT-LABEL.md still names dental-analyst)' : ''))
    rec('no_use_app_events', hit(/useAppEvents/).length === 0 && !dist.includes('useAppEvents'), hit(/useAppEvents/).join(' '))
    rec('app_api_get_post_put_patch_del_only', hit(/\.request\s*[(<]/).length === 0, hit(/\.request\s*[(<]/).join(' '))
    rec('chat_only_in_debug_view', JSON.stringify(hit(/useChatLauncher|openChat/)) === '["debug.tsx"]', hit(/useChatLauncher|openChat/).join(' '))
    rec('no_panel_tab', !existsSync(UI + 'src/panel.tsx') && !existsSync(UI + 'dist/panel.mjs'), '')
    const chatBtns = []
    for (const [name, hash] of SCREENS.filter(x => x[0] !== 'debug')) { const p = await open('mock=1', hash); const n = (await p.$$('button:has-text("chat"), a:has-text("chat")')).length; if (n) chatBtns.push(`${name}=${n}`); await p.close() }
    rec('no_chat_button_outside_debug', chatBtns.length === 0, chatBtns.join(' ')) }
}
