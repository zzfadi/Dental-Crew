// Mock adapter (docs/API.md §8): the same routes, answered from the bundled fixture in memory.
// Writes change memory only. Flags: &fail=<route>, &slow=1, &runfail=<error code>,
// &degraded=1 (health ok:false), &pollfail=1 (first run poll fails), &unset=1 (folder unset: health test_data_root_ok false, image files and POST /runs answer 409 test_data_root_unset).
import fixtureJson from '../../fixtures/practice.json'
import manifestJson from '../../../test-data/manifest.json'
import { ApiError, flag, type Method, type Transport } from './api'
import type * as T from './types'
import { viewLabel } from './shared'
const MAN = manifestJson as { path: string; type: string; license: string; author?: string; source_url: string; labels: string }[]

// shortcut: mock images are 480 px copies in src/mock-images (about 350 KB), not the 6.4 MB test-data; rebuild them with sips if test-data changes.
const imgUrls = import.meta.glob('./mock-images/*.jpg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const batch = import.meta.glob('../../reports/batch/*.json', { eager: true, import: 'default' }) as Record<string, T.AnalysisResult>
const hwMd = import.meta.glob('../../reports/halloween/*.md', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>
const hwSvg = import.meta.glob('../../reports/halloween/*.svg', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>
const claimMd = import.meta.glob('../../reports/claims/*.md', { eager: true, query: '?raw', import: 'default' }) as Record<string, string>

type Fx = typeof fixtureJson & Record<string, unknown>
const FACT = 'Demo only. Not FDA-cleared. Not for clinical decisions.'
const NOTICE = 'Images and notes you send go to the model provider your Crew agent uses. They leave this machine.'
const base = (p: string) => p.split('/').pop() ?? p
const byBase = (glob: Record<string, string>, p: string) => Object.entries(glob).find(([k]) => base(k) === base(p))?.[1] ?? null
const hex = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('')
const now = () => new Date().toISOString()

interface Store {
  fx: Fx; patients: Map<string, T.Patient>; images: Map<string, T.Img & { patient_id: string | null }>
  analyses: Map<string, T.Analysis>; findings: Map<string, T.Finding>; appointments: Map<string, T.Appointment>
  claims: Map<string, T.Claim & { packet: T.Packet | null }>; messages: Map<string, T.Message>
  halloween: Map<string, T.HalloweenItem>; runs: Map<string, T.Run & { t0: number; target: Record<string, string | null> }>
  context: { patient_id: string | null; image_id: string | null; screen: string | null; updated_at: string }
  settings: T.Settings
}

function parseHw(md: string): Pick<T.HalloweenItem, 'title' | 'caption' | 'poem' | 'costume'> {
  const field = (label: string) => md.match(new RegExp(`\\*\\*${label}:\\*\\*\\s*([\\s\\S]*?)(?=\\n\\*\\*[^*]+?:\\*\\*|\\nJust for fun|$)`))?.[1].replace(/"/g, '').trim() ?? null
  return { title: md.match(/^#\s+(.+)$/m)?.[1].trim() ?? null, caption: field('Caption'), poem: field('Poem'), costume: field('Costume idea') }
}

function seed(): Store {
  const fx = structuredClone(fixtureJson) as Fx
  const s: Store = {
    fx, patients: new Map(), images: new Map(), analyses: new Map(), findings: new Map(), appointments: new Map(),
    claims: new Map(), messages: new Map(), halloween: new Map(), runs: new Map(),
    context: { patient_id: null, image_id: null, screen: null, updated_at: now() },
    settings: { test_data_root: '', provider_notice_text: NOTICE },
  }
  for (const p of fx.patients as unknown as T.Patient[]) {
    p.notes = p.notes.map(n => ({ ...n, state: n.state ?? 'final', source: n.source ?? 'human' }))
    s.patients.set(p.id, p)
    for (const i of p.images) s.images.set(i.id, { ...i, patient_id: p.id })
  }
  for (const i of fx.unassigned_images as unknown as T.Img[]) s.images.set(i.id, { ...i, patient_id: null })
  let n = 1
  for (const img of s.images.values()) {
    const r = img.result_path ? byBase(batch as unknown as Record<string, string>, img.result_path) as unknown as T.AnalysisResult | null : null
    if (r) addAnalysis(s, img, r, 'batch_seed', null, () => `F-${String(n++).padStart(8, '0')}`)
  }
  // Seed rule 4: ai_accepted conditions accept the same patient's findings on that tooth.
  for (const p of s.patients.values()) for (const c of p.conditions) if (c.source === 'ai_accepted') {
    for (const f of s.findings.values()) if (f.patient_id === p.id && f.tooth === c.tooth && f.state === 'draft') {
      Object.assign(f, { state: 'accepted', decided_by: p.primary_provider_id, decided_at: '2026-11-22T12:00:00-08:00', seeded: true })
    }
  }
  // Seed rule 6, same as backend/store.py: the rest start accepted by the demo dentist, except kept images.
  const rv = (fx as { seed_review?: { decided_by: string; decided_at: string; keep_draft_image_ids: string[] } }).seed_review
  if (rv) for (const f of s.findings.values()) if (f.state === 'draft' && !rv.keep_draft_image_ids.includes(f.image_id)) Object.assign(f, { state: 'accepted', decided_by: rv.decided_by, decided_at: rv.decided_at, seeded: true })
  for (const a of fx.appointments as unknown as T.Appointment[]) s.appointments.set(a.id, a)
  for (const c of fx.claims as unknown as T.Claim[]) {
    const md = c.packet_path ? byBase(claimMd, c.packet_path) : null
    s.claims.set(c.id, { ...c, packet: md ? { state: 'draft', markdown: md, run_id: null, created_at: '2026-11-20T12:00:00-08:00', accepted_by: null, accepted_at: null } : null })
  }
  for (const m of fx.messages as unknown as T.Message[]) s.messages.set(m.id, m)
  for (const h of fx.halloween as unknown as T.HalloweenItem[]) {
    const md = h.content_path ? byBase(hwMd, h.content_path) : null
    s.halloween.set(h.id, { ...h, ...(md ? parseHw(md) : { title: null, caption: null, poem: null, costume: null }), svg: h.svg_path ? byBase(hwSvg, h.svg_path) : null })
  }
  return s
}

function addAnalysis(s: Store, img: T.Img & { patient_id: string | null }, r: T.AnalysisResult, source: string, run_id: string | null, fid: () => string): T.Analysis {
  const a: T.Analysis = { id: `AN-${hex(8)}`, image_id: img.id, patient_id: img.patient_id, source, run_id, created_at: source === 'batch_seed' ? '2026-11-22T12:00:00-08:00' : now(), result: r, finding_ids: [], review: 'pending' }
  r.findings.forEach((f, index) => {
    const id = fid()
    s.findings.set(id, { ...f, tooth_universal: f.tooth_universal ?? null, id, analysis_id: a.id, image_id: img.id, patient_id: img.patient_id, index, state: 'draft', decided_by: null, decided_at: null, reject_reason: null, seeded: false })
    a.finding_ids.push(id)
  })
  s.analyses.set(a.id, a)
  return a
}

const S = { cur: null as Store | null }
const st = () => (S.cur ??= seed())
const err = (status: number, code: string, error: string, details?: unknown) => new ApiError(status, error, code, details)
const need = <V>(v: V | undefined, kind: string): V => { if (v === undefined) throw err(404, 'not_found', `We could not find that ${kind}.`, { kind }); return v }
const people = () => [...(st().fx.providers as T.Person[]), ...(st().fx.staff as T.Person[])]
const role = (uid: unknown) => { const p = people().find(x => x.id === uid); if (!p) throw err(400, 'unknown_user', 'Pick who you are first.'); return p.role }
const must = (uid: unknown, roles: string[]) => { if (!roles.includes(role(uid))) throw err(403, 'role_not_allowed', 'Your role cannot do this in the demo.') }
const pname = (id: string) => { const p = st().patients.get(id); return p ? `${p.first_name} ${p.last_name}` : id }
const analysesOf = (imgId: string) => [...st().analyses.values()].filter(a => a.image_id === imgId).sort((a, b) => b.created_at.localeCompare(a.created_at))
const fOf = (a: T.Analysis) => a.finding_ids.map(id => st().findings.get(id)!)
const review = (a: T.Analysis) => ({ ...a, review: fOf(a).some(f => f.state === 'draft') ? 'pending' : 'done' })
// Same rule as the backend (App.claim_analyses): the claim's analysis, else the current analysis of each patient image.
const claimFindings = (c: { patient_id: string; analysis_id?: string | null }) => {
  const s = st()
  const as = c.analysis_id ? [s.analyses.get(c.analysis_id)].filter((a): a is T.Analysis => !!a)
    : [...s.images.values()].filter(i => i.patient_id === c.patient_id).map(i => analysesOf(i.id)[0]).filter((a): a is T.Analysis => !!a)
  return as.flatMap(fOf)
}
let pollFailed = false
// &unset=1: the test-data folder starts unset, as right after install; a good PUT /settings clears it.
let mockUnset = flag('unset') === '1'
const UNSET_ERR = () => err(409, 'test_data_root_unset', 'The test-data folder is not set. Set it in About, under Settings, then try again.')
const draftsFor = (pid: string) => [...st().findings.values()].filter(f => f.patient_id === pid && f.state === 'draft').length
const dayOf = (iso: string) => iso.slice(0, 10)

function huddle(date: string): T.Huddle {
  const s = st()
  const d = new Date(`${date}T12:00:00`)
  const closed = (s.fx.practice.closed_dates as string[]).includes(date) || d.getDay() === 0 || d.getDay() === 6
  const appts = [...s.appointments.values()].filter(a => dayOf(a.start) === date && a.status !== 'cancelled').sort((a, b) => a.start.localeCompare(b.start) || a.chair_id.localeCompare(b.chair_id))
  const rows = appts.map(a => {
    const p = s.patients.get(a.patient_id)!
    const flags: string[] = []
    if (a.status === 'unconfirmed' || a.status === 'scheduled') flags.push('unconfirmed')
    if (p.images.some(i => i.taken_on === date)) flags.push('new_image')
    if (draftsFor(p.id) > 0) flags.push('ai_draft')
    if ((s.fx.treatment_plans as unknown as T.Plan[]).some(tp => tp.patient_id === p.id && tp.phases.some(ph => ph.items.some(i => i.status === 'planned' || i.status === 'scheduled')))) flags.push('plan_today')
    if (p.recall_due && p.recall_due <= date) flags.push('recall_due')
    return { appointment: a, patient: { id: p.id, name: pname(p.id), age: p.age }, alerts: p.medical_alerts, flags }
  })
  const seen = [...new Set(appts.map(a => a.patient_id))]
  const needs: T.Huddle['needs_you'] = []
  for (const pid of seen) {
    const byImg = new Map<string, number>()
    for (const f of s.findings.values()) if (f.patient_id === pid && f.state === 'draft') byImg.set(f.image_id, (byImg.get(f.image_id) ?? 0) + 1)
    for (const [image_id, count] of byImg) { const im = s.images.get(image_id); needs.push({ kind: 'ai_draft', patient_id: pid, image_id, count, patient_name: pname(pid), image_type: im?.type ?? null, taken_on: im?.taken_on ?? null }) }
  }
  for (const c of s.claims.values()) if (c.packet?.state === 'draft') needs.push({ kind: 'claim_draft', claim_id: c.id, patient_id: c.patient_id })
  for (const m of s.messages.values()) if (m.status === 'draft') needs.push({ kind: 'message_draft', message_id: m.id, patient_id: m.patient_id })
  return {
    date, closed,
    stats: {
      appointments: rows.length, unconfirmed: rows.filter(r => r.flags.includes('unconfirmed')).length,
      alerts: rows.reduce((n, r) => n + r.alerts.length, 0), ai_drafts: seen.reduce((n, pid) => n + draftsFor(pid), 0),
      claims_to_review: [...s.claims.values()].filter(c => c.packet?.state === 'draft').length,
      recalls_due: [...s.messages.values()].filter(m => m.kind === 'recall' && m.status === 'to_send' && m.due <= date).length,
    },
    appointments: closed ? [] : rows, needs_you: needs,
  }
}

// Mock run: queued (0-1 s) → running (1-3 s) → succeeded, or failed with &runfail=<code>.
const RUN_OUT: Record<T.Action, string> = { analyze_image: 'analysis', draft_claim_packet: 'claim_packet', draft_note: 'note', draft_post_op: 'message', halloween: 'halloween' }
function tick(r: T.Run & { t0: number; target: Record<string, string | null> }) {
  if (['succeeded', 'failed', 'cancelled'].includes(r.state)) return r
  const ms = Date.now() - r.t0
  if (ms < 1000) r.state = 'queued'
  else if (ms < 3000) r.state = 'running'
  else {
    const fail = flag('runfail')
    if (fail) {
      const msg: Record<string, string> = { turn_refused: 'Kiro Crew did not allow this agent turn.', agent_refused: 'The dental agent could not start for this app.', timeout: 'The agent took too long.' }
      Object.assign(r, { state: 'failed', error: { code: fail, message: msg[fail] ?? 'The run did not finish.' } })
    } else Object.assign(r, { state: 'succeeded', output: { kind: RUN_OUT[r.action], id: finish(r) } })
  }
  return r
}
function finish(r: T.Run & { target: Record<string, string | null> }): string {
  const s = st()
  if (r.action === 'analyze_image') {
    const img = s.images.get(r.image_id!)!
    const prev = analysesOf(img.id)[0]
    return addAnalysis(s, img, structuredClone(prev?.result ?? { image_path: img.path, image_type: img.type, findings: [], notes_considered: [], follow_ups: [], disclaimer: 'For dentist review only. Not a diagnosis. Not medical advice.' }), 'run', r.id, () => `F-${hex(8)}`).id
  }
  if (r.action === 'draft_note') {
    const p = s.patients.get(r.patient_id)!
    const a = analysesOf(r.image_id!)[0]
    const lines = fOf(a).filter(f => f.state !== 'rejected').map(f => `- ${f.tooth ? `#${f.tooth_universal} (FDI ${f.tooth})` : 'General'}: ${f.finding} (${f.confidence} confidence)`)
    const note: T.Note = { id: `N-${hex(8)}`, date: s.fx.today, author_id: null, kind: 'clinical', title: 'Chart note from the AI read', text: `${lines.join('\n')}\n\nFor dentist review only. Not a diagnosis. Not medical advice.`, state: 'draft', source: 'agent' }
    p.notes.unshift(note)
    return note.id
  }
  if (r.action === 'draft_claim_packet') {
    const c = s.claims.get(r.target.claim_id!)!
    c.packet = { state: 'draft', markdown: Object.values(claimMd)[0] ?? '', run_id: r.id, created_at: now(), accepted_by: null, accepted_at: null }
    return c.id
  }
  if (r.action === 'draft_post_op') {
    const m = s.messages.get(r.target.message_id!)!
    Object.assign(m, { body: 'Hi! Thanks for coming in today. Some soreness for a day or two is normal. Soft foods help. Call us at 555-0100 if anything worries you. Pumpkin Patch Family Dental (SYNTHETIC)', draft_from: 'agent', state: 'draft' })
    return m.id
  }
  const sample = [...s.halloween.values()][0]
  const h: T.HalloweenItem = { ...sample, id: `H-${hex(8)}`, patient_id: r.patient_id, status: 'draft', content_path: null, svg_path: null }
  s.halloween.set(h.id, h)
  return h.id
}

type B = Record<string, unknown>
type H = (m: RegExpMatchArray, b: B, query: URLSearchParams) => unknown
const routes: [Method, RegExp, H][] = [
  ['GET', /^\/health$/, () => ({ ok: flag('degraded') !== '1', degraded: flag('degraded') === '1' ? 'The data folder is not the app\'s own data folder (mock).' : null, store_version: 1, mock: true, test_data_root_set: !mockUnset, test_data_root_ok: !mockUnset, runs_active: 0, mcp_inbox_ok: true })],
  ['GET', /^\/credits$/, () => {
    if (mockUnset) throw UNSET_ERR()
    const g = new Map<string, { author: string | null; license: string; license_url: string | null; source_url: string | null; images: number }>()
    for (const e of MAN) if (e.type === 'xray' || e.type === 'photo') { const k = `${e.author}|${e.license}`; const x = g.get(k) ?? { author: e.author ?? null, license: e.license, license_url: null, source_url: e.source_url, images: 0 }; x.images++; g.set(k, x) }
    return { credits: [...g.values()].sort((a, b) => b.images - a.images), note: 'Images resized, metadata removed.' }
  }],
  ['GET', /^\/practice$/, () => { const f = st().fx; return { synthetic: true, notice: f.notice, practice: f.practice, today: f.today, week: f.week, providers: f.providers, staff: f.staff, chairs: f.chairs } }],
  ['GET', /^\/settings$/, () => st().settings],
  ['PUT', /^\/settings$/, (_m, b) => {
    must(b.user_id, ['office_manager', 'dentist'])
    if (typeof b.test_data_root === 'string' && b.test_data_root && !b.test_data_root.startsWith('/')) throw err(400, 'not_absolute', 'Use a full path that starts with /.')
    if (typeof b.test_data_root === 'string' && b.test_data_root && !/\/test-data\/?$/.test(b.test_data_root)) throw err(400, 'not_test_data', 'Pick the folder named test-data from this repo. Other folders are not allowed.')
    if (b.test_data_root) mockUnset = false
    Object.assign(st().settings, b.test_data_root !== undefined ? { test_data_root: String(b.test_data_root).replace(/\/$/, '') } : {})
    return st().settings
  }],
  ['GET', /^\/context$/, () => st().context],
  ['PUT', /^\/context$/, (_m, b) => Object.assign(st().context, { patient_id: b.patient_id ?? null, image_id: b.image_id ?? null, screen: b.screen ?? null, updated_at: now() })],
  ['GET', /^\/huddle$/, (_m, _b, q) => ({ synthetic: true, ...huddle(q.get('date') || st().fx.today) })],
  ['GET', /^\/counts$/, () => ({ findings_draft: [...st().findings.values()].filter(f => f.state === 'draft').length, claims_draft: [...st().claims.values()].filter(c => c.packet?.state === 'draft').length, messages_draft: [...st().messages.values()].filter(m => m.status === 'draft').length, runs_active: 0 })],
  ['GET', /^\/patients$/, (_m, _b, q) => {
    const s = st(), qq = (q.get('q') ?? '').toLowerCase()
    const rows = [...s.patients.values()].filter(p => !qq || [p.first_name, p.last_name, p.preferred_name ?? '', p.id].some(x => x.toLowerCase().includes(qq)))
      .filter(p => !q.get('provider_id') || p.primary_provider_id === q.get('provider_id'))
      .filter(p => q.get('has_alert') !== 'true' || p.medical_alerts.length > 0)
      .sort((a, b) => a.last_name.localeCompare(b.last_name))
      .map(p => {
        const next = [...s.appointments.values()].filter(a => a.patient_id === p.id && a.start >= `${s.fx.today}` && !['cancelled', 'done', 'no_show'].includes(a.status)).sort((a, b) => a.start.localeCompare(b.start))[0]
        return { id: p.id, name: pname(p.id), preferred_name: p.preferred_name, age: p.age, primary_provider_id: p.primary_provider_id, alerts: p.medical_alerts.length, next_appointment: next ? { id: next.id, start: next.start } : null, recall_due: p.recall_due, images: p.images.length, findings_draft: draftsFor(p.id), synthetic: true }
      })
    return { synthetic: true, patients: rows }
  }],
  ['GET', /^\/patients\/([^/]+)$/, m => {
    const s = st(), p = need(s.patients.get(m[1]), 'patient')
    return {
      synthetic: true, patient: p,
      treatment_plans: (s.fx.treatment_plans as unknown as T.Plan[]).filter(t => t.patient_id === p.id),
      appointments: [...s.appointments.values()].filter(a => a.patient_id === p.id),
      claims: [...s.claims.values()].filter(c => c.patient_id === p.id).map(c => ({ id: c.id, status: c.status, carrier: c.carrier, updated_on: c.updated_on })),
      files: MAN.filter(e => (e.type === 'note' || e.type === 'result') && new RegExp(`(?:^|; )patient: ${p.id}(?![\\s\\S])`).test(e.labels)).map(e => ({ path: `test-data/${e.path}`, type: e.type, labels: e.labels })),
      images: p.images.map(i => ({ image: i, current_analysis_id: analysesOf(i.id)[0]?.id ?? null, findings_draft: [...s.findings.values()].filter(f => f.image_id === i.id && f.state === 'draft').length })),
    }
  }],
  ['POST', /^\/patients\/([^/]+)\/notes$/, (m, b) => {
    const p = need(st().patients.get(m[1]), 'patient'), r = role(b.user_id)
    if (!b.title) throw err(400, 'missing_field', 'Add a title.', { field: 'title' })
    if (!b.text) throw err(400, 'missing_field', 'Add some text.', { field: 'text' })
    if ((r === 'front_desk' || r === 'office_manager') && b.kind !== 'admin') throw err(403, 'role_not_allowed', 'Front office notes must be admin notes.')
    const note: T.Note = { id: `N-${hex(8)}`, date: st().fx.today, author_id: String(b.user_id), kind: String(b.kind ?? 'clinical'), title: String(b.title), text: String(b.text), state: 'final', source: 'human' }
    p.notes.unshift(note)
    return { note }
  }],
  ['GET', /^\/appointments$/, (_m, _b, q) => {
    const s = st(), from = q.get('from') || s.fx.week.start, to = q.get('to') || s.fx.week.end
    return { synthetic: true, appointments: [...s.appointments.values()].filter(a => dayOf(a.start) >= from && dayOf(a.start) <= to).sort((a, b) => a.start.localeCompare(b.start)).map(a => ({ ...a, patient_name: pname(a.patient_id), alerts: s.patients.get(a.patient_id)?.medical_alerts.length ?? 0 })) }
  }],
  ['PATCH', /^\/appointments\/([^/]+)$/, (m, b) => {
    role(b.user_id)
    const a = need(st().appointments.get(m[1]), 'appointment')
    const moves: Record<string, string[]> = { scheduled: ['confirmed', 'cancelled'], unconfirmed: ['confirmed', 'cancelled'], confirmed: ['checked_in', 'cancelled', 'no_show'], checked_in: ['in_chair'], in_chair: ['done'] }
    if (!(moves[a.status] ?? []).includes(String(b.status))) throw err(409, 'conflict', 'That change is not allowed from this status.', { state: a.status })
    a.status = String(b.status)
    return { appointment: a }
  }],
  ['GET', /^\/treatment-plans$/, (_m, _b, q) => {
    if (!q.get('patient_id')) throw err(400, 'missing_field', 'Pick a patient.', { field: 'patient_id' })
    return { synthetic: true, treatment_plans: (st().fx.treatment_plans as unknown as T.Plan[]).filter(t => t.patient_id === q.get('patient_id')), estimate_note: 'Synthetic numbers. Not a fee schedule. Not billing advice.' }
  }],
  ['GET', /^\/images\/([^/]+)$/, m => {
    const s = st(), img = need(s.images.get(m[1]), 'image')
    const man = (manifestJson as { path: string; license: string; author?: string; source_url: string }[]).find(e => `test-data/${e.path}` === img.path)
    const a = analysesOf(img.id)[0]
    const pair = (s.fx.pairs as { image_path: string; note_paths: string[] }[]).find(p => p.image_path === img.path)
    return { image: img, patient_id: img.patient_id, license: man?.license ?? null, author: man?.author ?? null, source_url: man?.source_url ?? null, view_label: viewLabel(img), current_analysis: a ? review(a) : null, findings: a ? fOf(a) : [], pair_note_paths: pair?.note_paths ?? [] }
  }],
  ['GET', /^\/images\/([^/]+)\/file$/, m => {
    if (mockUnset) throw UNSET_ERR()
    const img = need(st().images.get(m[1]), 'image')
    const url = byBase(imgUrls, img.path)
    if (!url) throw err(404, 'file_missing', 'We could not find this image file.')
    return { mime: 'image/jpeg', bytes: null, data_url: url }
  }],
  ['GET', /^\/images\/([^/]+)\/analyses$/, m => ({ analyses: analysesOf(need(st().images.get(m[1]), 'image').id).map(a => ({ analysis: review(a), findings: fOf(a) })) })],
  ['POST', /^\/findings\/([^/]+)\/(accept|reject)$/, (m, b) => {
    must(b.user_id, ['dentist'])
    const f = need(st().findings.get(m[1]), 'finding')
    const prev = f.state !== 'draft' ? { state: f.state, by: f.decided_by, at: f.decided_at, reason: f.reject_reason } : null
    Object.assign(f, { state: m[2] === 'accept' ? 'accepted' : 'rejected', seeded: false, decided_by: b.user_id, decided_at: now(), reject_reason: m[2] === 'reject' ? (b.reason ?? null) : null })
    if (prev) (f as T.Finding & { history?: unknown[] }).history = [...((f as T.Finding & { history?: unknown[] }).history ?? []), prev]
    return { finding: f }
  }],
  ['POST', /^\/runs$/, (_m, b) => {
    if (b.provider_notice_ack !== true) throw err(400, 'notice_not_acknowledged', 'Please read and accept the provider notice first.')
    if (mockUnset) throw UNSET_ERR()
    const action = b.action as T.Action, r = role(b.user_id)
    if (['analyze_image', 'draft_note', 'halloween'].includes(action) && !['dentist', 'hygienist'].includes(r)) throw err(403, 'role_not_allowed', 'Only the dentist or hygienist can start this.')
    const s = st()
    if (action === 'halloween' && !s.patients.get(String(b.patient_id))?.consent.halloween) throw err(403, 'consent_required', 'Only with the patient\'s OK.')
    if (action === 'draft_claim_packet') {
      const c = need(s.claims.get(String(b.claim_id)), 'claim')
      const n = claimFindings(c).filter(f => f.state === 'draft').length
      if (n) throw err(409, 'findings_pending', `The dentist must accept or reject ${n} findings first.`, { count: n })
    }
    const run = { id: `R-${hex(12)}`, action, state: 'queued' as const, patient_id: String(b.patient_id), image_id: (b.image_id as string) ?? null, created_at: now(), output: null, error: null, t0: Date.now(), target: { claim_id: (b.claim_id as string) ?? null, message_id: (b.message_id as string) ?? null, compare_image_id: (b.compare_image_id as string) ?? null } }
    s.runs.set(run.id, run)
    return { run }
  }],
  ['GET', /^\/runs\/([^/]+)$/, m => {
    if (flag('pollfail') === '1' && !pollFailed) { pollFailed = true; throw err(503, 'mock_poll_failure', 'Could not reach the backend.') }
    return { run: tick(need(st().runs.get(m[1]), 'run')) }
  }],
  ['POST', /^\/runs\/([^/]+)\/cancel$/, m => {
    const r = tick(need(st().runs.get(m[1]), 'run'))
    if (['succeeded', 'failed', 'cancelled'].includes(r.state)) throw err(409, 'conflict', 'This run already finished.', { state: r.state })
    r.state = 'cancelled'
    return { run: r }
  }],
  ['POST', /^\/notes\/([^/]+)\/(accept|reject)$/, (m, b) => {
    must(b.user_id, ['dentist', 'hygienist'])
    const note = [...st().patients.values()].flatMap(p => p.notes).find(n => n.id === m[1])
    if (!note) throw err(404, 'not_found', 'We could not find that note.')
    if (note.state !== 'draft') throw err(409, 'conflict', 'This note is not a draft.')
    Object.assign(note, m[2] === 'accept' ? { state: 'final', accepted_by: b.user_id, accepted_at: now(), ...(b.text ? { text: b.text, edited: true } : {}) } : { state: 'rejected' })
    return { note }
  }],
  ['GET', /^\/claims$/, () => ({ synthetic: true, claims: [...st().claims.values()].map(({ packet, ...c }) => ({ ...c, patient_name: pname(c.patient_id), packet_state: packet?.state ?? null })) })],
  ['GET', /^\/claims\/([^/]+)$/, m => {
    const s = st(), c = need(s.claims.get(m[1]), 'claim')
    const items = (s.fx.treatment_plans as unknown as T.Plan[]).flatMap(t => t.phases.flatMap(p => p.items)).filter(i => c.plan_item_ids.includes(i.id))
    const fs = claimFindings(c)
    const { packet, ...claim } = c
    return { claim, packet, plan_items: items, accepted_findings: fs.filter(f => f.state === 'accepted'), drafts_pending: fs.filter(f => f.state === 'draft').length, fact_label: FACT }
  }],
  ['POST', /^\/claims$/, (_m, b) => {
    role(b.user_id)
    const items = (st().fx.treatment_plans as unknown as T.Plan[]).filter(t => t.patient_id === b.patient_id).flatMap(t => t.phases.flatMap(p => p.items))
    for (const id of (b.plan_item_ids as string[]) ?? []) {
      const it = items.find(i => i.id === id)
      if (!it) throw err(400, 'item_not_patient', 'That plan item is not this patient\'s.')
      if (!['planned', 'scheduled'].includes(it.status)) throw err(400, 'item_not_planned', 'Only planned work can go on a claim.')
    }
    const c = { id: `CL-${hex(8)}`, patient_id: String(b.patient_id), plan_item_ids: (b.plan_item_ids as string[]) ?? [], carrier: st().patients.get(String(b.patient_id))?.insurance?.carrier ?? 'Unknown (SYNTHETIC)', status: 'draft', updated_on: st().fx.today, packet: null }
    st().claims.set(c.id, c)
    return { claim: c }
  }],
  ['POST', /^\/claims\/([^/]+)\/(accept|reject)$/, (m, b) => {
    must(b.user_id, ['dentist'])
    const c = need(st().claims.get(m[1]), 'claim')
    if (c.packet?.state !== 'draft') throw err(409, 'conflict', 'There is no draft packet to decide.')
    if (m[2] === 'accept') { Object.assign(c.packet, { state: 'accepted', accepted_by: b.user_id, accepted_at: now() }); c.status = 'ready' } else c.packet.state = 'rejected'
    return { claim: c }
  }],
  ['PATCH', /^\/claims\/([^/]+)$/, (m, b) => {
    role(b.user_id)
    const c = need(st().claims.get(m[1]), 'claim')
    const moves: Record<string, string[]> = { ready: ['sent'], sent: ['paid', 'denied', 'needs_info'], needs_info: ['sent'] }
    if (c.status === 'draft') throw err(409, 'not_accepted', 'The dentist must accept the packet first.')
    if (!(moves[c.status] ?? []).includes(String(b.status))) throw err(409, 'conflict', 'That change is not allowed.', { state: c.status })
    c.status = String(b.status)
    return { claim: c }
  }],
  ['GET', /^\/messages$/, () => ({ synthetic: true, messages: [...st().messages.values()].sort((a, b) => a.due.localeCompare(b.due)).map(m => ({ ...m, patient_name: pname(m.patient_id) })) })],
  ['PATCH', /^\/messages\/([^/]+)$/, (m, b) => {
    role(b.user_id)
    const msg = need(st().messages.get(m[1]), 'message')
    if (typeof b.body === 'string') { if (b.body.length > 1000) throw err(400, 'too_long', 'Keep it under 1,000 characters.'); msg.body = b.body }
    if (b.status) { if (!(msg.status === 'to_send' && b.status === 'sent')) throw err(409, 'conflict', 'That change is not allowed.', { state: msg.status }); msg.status = 'sent' }
    return { message: msg }
  }],
  ['POST', /^\/messages\/([^/]+)\/(accept|reject)$/, (m, b) => {
    const msg = need(st().messages.get(m[1]), 'message')
    if (m[2] === 'accept') { must(b.user_id, ['dentist', 'hygienist']); Object.assign(msg, { status: 'to_send', body: (b.body as string) || msg.body, state: undefined }) } else Object.assign(msg, { body: '', status: 'draft', draft_from: null, state: undefined })
    return { message: msg }
  }],
  ['GET', /^\/halloween$/, () => ({ items: [...st().halloween.values()], consent_patients: [...st().patients.values()].filter(p => p.consent.halloween).map(p => p.id) })],
  ['POST', /^\/halloween\/([^/]+)\/(accept|reject)$/, (m, b) => { must(b.user_id, ['dentist', 'hygienist']); const h = need(st().halloween.get(m[1]), 'card'); h.status = m[2] === 'accept' ? 'kept' : 'discarded'; return { item: h } }],
  ['POST', /^\/admin\/reseed$/, (_m, b) => {
    must(b.user_id, ['office_manager'])
    if (b.confirm !== 'RESEED') throw err(400, 'confirm_required', 'Type RESEED to confirm.')
    const keep = st().settings; S.cur = seed(); S.cur.settings = keep
    return { ok: true, backup: 'memory (mock)' }
  }],
]

export const mockTransport: Transport = async (method, path, body) => {
  const [p, qs] = path.split('?')
  if (flag('slow') === '1') await new Promise(r => setTimeout(r, 2000))
  else await new Promise(r => setTimeout(r, 60))
  const fail = flag('fail')
  if (fail && (fail === p || fail === path)) throw err(500, 'mock_forced_failure', 'Forced failure for review.')
  for (const [m, re, h] of routes) {
    const mm = p.match(re)
    if (m === method && mm) return structuredClone(h(mm, (body ?? {}) as B, new URLSearchParams(qs ?? '')))
  }
  throw err(404, 'not_found', 'This page does not exist in the mock.')
}
