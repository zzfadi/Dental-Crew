// Dental Crew 0.5 shared pieces: app context and run store types, labels and formats, state blocks (loading,
// empty, error), the run flow every AI button uses, and the dentist decision pair.
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as RKeyboardEvent, type ReactNode, type RefObject } from 'react'
import { useNavigate } from '@kirocrew/app-sdk'
import { ApiError, runIdOf, toApiError, type Client } from './api'
import { Icon, type IconName } from './icons'
import { Button, TextInput, cx, type Tone } from './ui'
import type * as T from './types'

export const FACT = 'Demo only. Not FDA-cleared. Not for clinical decisions.'
export const DISCLAIMER = 'For dentist review only. Not a diagnosis. Not medical advice.'
export const NOTICE = 'Images and notes you send go to the model provider your Crew agent uses. They leave this machine.'
export const DEMO_ROLES = 'Demo roles, not access control'
export interface Counts { findings_draft: number; claims_draft: number; messages_draft: number; runs_active: number }
export interface Ctx {
  api: Client; mock: boolean; practice: T.Practice; user: T.Person; people: T.Person[]
  go: (hash: string) => void; notify: (m: string, type?: 'info' | 'success' | 'error') => void
  setFocus: (f: { patient_id: string | null; image_id: string | null; findings?: T.Finding[] }) => void
  refreshBadge: () => void
  rootOk: boolean; recheckRoot: () => Promise<T.Health | null>
  health: T.Health | null; reboot: () => void
  focus: { patient_id: string | null; image_id: string | null }
  runs: RunStore
  // Draft counts for the nav (GET /counts, refreshed with the dashboard badge). null until the first answer.
  counts: Counts | null
  // Opens the Ask Kiro drawer (header button, phone bar, or a screen's own "Ask Kiro" link).
  openAsk: () => void
}
// App-level run store (V0.4-SPEC section 2). index.tsx owns it above the screens, so a route change keeps it.
export interface RunStore {
  list: T.Run[]; loaded: boolean; error: ApiError | null
  refresh: () => void; put: (r: T.Run) => void
  dismissed: Set<string>; dismiss: (id: string) => void
}
export const LIVE: T.RunState[] = ['queued', 'running', 'saving']
export const isLive = (r: T.Run) => LIVE.includes(r.state)
export interface RunTarget { patient_id: string; image_id?: string | null; claim_id?: string | null; message_id?: string | null; compare_image_id?: string | null }
// A button's run: same action and patient, plus each target id the button names. The list is newest first.
export function matchRun(r: T.Run, action: T.Action, b: RunTarget): boolean {
  if (r.action !== action || r.patient_id !== b.patient_id) return false
  const t = r.target ?? {}
  if (b.image_id !== undefined && (r.image_id ?? null) !== (b.image_id ?? null)) return false
  if (b.claim_id !== undefined && (t.claim_id ?? null) !== (b.claim_id ?? null)) return false
  if (b.message_id !== undefined && (t.message_id ?? null) !== (b.message_id ?? null)) return false
  if (b.compare_image_id !== undefined && (t.compare_image_id ?? null) !== (b.compare_image_id ?? null)) return false
  return true
}
// shortcut: a finished run stays on its button for 10 minutes or until Close; raise this if people want older results there.
const KEEP_MS = 10 * 60 * 1000
export function shownRun(store: RunStore, action: T.Action, b: RunTarget): T.Run | null {
  const r = store.list.find(x => matchRun(x, action, b))
  if (!r || store.dismissed.has(r.id)) return null
  if (isLive(r)) return r
  const end = Date.parse(r.finished_at ?? r.created_at)
  return Number.isNaN(end) || Date.now() - end < KEEP_MS ? r : null
}
export const AppCtx = createContext<Ctx | null>(null)
export const useApp = () => useContext(AppCtx)!

// Width of a block, kept current. Code that picks a layout reads the room its block has, not the window: the host's
// sidebar takes part of the window. Measured before the first paint, so the first frame is already right.
export function useWidth(ref: RefObject<HTMLElement>): number {
  const [w, setW] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setW(el.getBoundingClientRect().width)
    read()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(read)
    ro.observe(el); return () => ro.disconnect()
  }, [ref])
  return w
}

// Universal first, FDI second: "#19 (FDI 36)". The FDI part is quieter but stays on the same line.
export function toothLabel(t: T.ToothRef): string {
  if (!t.tooth) return 'General'
  return t.tooth_universal ? `#${t.tooth_universal} (FDI ${t.tooth})` : `FDI ${t.tooth}`
}
export const Tooth = ({ t }: { t: T.ToothRef }) => !t.tooth ? <span className="dc-tooth">General</span>
  : t.tooth_universal ? <span className="dc-tooth">#{t.tooth_universal} <small>(FDI {t.tooth})</small></span>
  : <span className="dc-tooth">FDI {t.tooth}</span>

// Dates and times. Practice clock is America/Los_Angeles (the demo practice).
export const TZ = 'America/Los_Angeles'
// A bare date (YYYY-MM-DD) is a calendar day, so it is read and shown in UTC and no zone can move it. A timestamp
// shows in the practice's zone, as fmtTime does, so the day and the time beside it always agree.
const asDate = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00Z` : d)
const zoneOf = (d: string) => (d.length === 10 ? 'UTC' : TZ)
export const fmtDate = (d: string) => asDate(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: zoneOf(d) })
// A plain space before AM/PM (browsers put a narrow one there), so the mono font's word-spacing can close it up.
export const fmtTime = (d: string) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: TZ }).replace(/\s/g, ' ')
export const fmtLong = (d: string) => asDate(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: zoneOf(d) })
export const fmtShort = (d: string) => asDate(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: zoneOf(d) })
// "Fri, Nov 20" for a plain date, "Fri, Nov 20 9:14 AM" for a timestamp.
export const fmtWhen = (d: string | null | undefined) => !d ? '' : d.length === 10 ? fmtDate(d) : `${fmtDate(d)} ${fmtTime(d)}`
export const addDays = (day: string, n: number) => { const x = new Date(`${day}T12:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10) }
export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
export const cleanName = (n: string) => n.replace(' (SYNTHETIC)', '')
export const nameOf = (people: T.Person[], id: string | null | undefined) => { const p = people.find(x => x.id === id); return p ? cleanName(p.name) : (id ?? '') }
export const ROLE_LABEL: Record<T.Person['role'], string> = { dentist: 'Dentist', hygienist: 'Hygienist', front_desk: 'Front desk', office_manager: 'Office manager' }
export const roleLabel = (r: string) => (ROLE_LABEL as Record<string, string>)[r] ?? r.replace(/_/g, ' ')
// Provider color from practice.json (teal, violet, amber); avatars and schedule blocks use it.
export const toneOf = (people: T.Person[], id: string | null | undefined) => people.find(p => p.id === id)?.color

// Status: a shape and a word for every state, never color alone.
const SHAPE: Record<string, string> = {
  healthy: 'ring', watch: 'half', treat: 'diamond', done: 'disc', existing: 'disc', completed: 'disc', planned: 'diamond', draft: 'dash',
  accepted: 'check', rejected: 'x', queued: 'dash', running: 'dash', saving: 'dash', succeeded: 'check', failed: 'x', cancelled: 'x',
}
export const STATUS_TONE: Record<string, Tone> = {
  healthy: 'muted', watch: 'warn', treat: 'treat', planned: 'treat', done: 'done', existing: 'done', completed: 'done', draft: 'ai',
  accepted: 'ok', rejected: 'muted', queued: 'ai', running: 'ai', saving: 'ai', succeeded: 'ok', failed: 'alert', cancelled: 'muted',
}
export function Shape({ s, size = 12 }: { s: string; size?: number }) {
  const k = SHAPE[s] ?? 'dot'
  return (
    <svg className={`dc-shape dc-shape-${k}`} viewBox="0 0 12 12" width={size} height={size} aria-hidden="true" focusable="false">
      {k === 'ring' && <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" />}
      {k === 'half' && <><circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M6 1.8a4.2 4.2 0 0 1 0 8.4z" fill="currentColor" /></>}
      {k === 'diamond' && <path d="M6 1l5 5l-5 5l-5-5z" fill="currentColor" />}
      {k === 'disc' && <circle cx="6" cy="6" r="4.6" fill="currentColor" />}
      {k === 'dash' && <circle cx="6" cy="6" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.2 1.8" />}
      {k === 'check' && <path d="M2 6.4l2.6 2.6L10 3.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
      {k === 'x' && <path d="M3 3l6 6M9 3l-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
      {k === 'dot' && <circle cx="6" cy="6" r="3" fill="currentColor" />}
    </svg>
  )
}
export function Status({ s, label, className }: { s: string; label?: string; className?: string }) {
  const tone = STATUS_TONE[s] ?? 'neutral'
  return <span className={cx('dc-st', `dc-st-${s}`, 'dc-chip', `dc-tone-${tone}`, (s === 'draft' || LIVE.includes(s as T.RunState)) && 'is-dashed', className)}>
    <Shape s={s} /><span>{label ?? s.replace(/_/g, ' ')}</span>
  </span>
}

// /health extras from 0.4.5. Each may be absent (older backend) or a shape we do not know yet; say nothing then.
export function healthNotes(h: T.Health | null | undefined): string[] {
  if (!h) return []
  const out: string[] = []
  // /health (0.4.5 backend) sends pillow_ok, pillow_error and agent_backends; the older shapes still read.
  const p = (h.pillow ?? (typeof h.pillow_ok === 'boolean' ? { ok: h.pillow_ok, error: h.pillow_error ?? undefined } : undefined)) as unknown
  const pOk = typeof p === 'boolean' ? p : p && typeof p === 'object' && 'ok' in p ? (p as { ok: unknown }).ok !== false : undefined
  if (pOk === false) {
    const why = p && typeof p === 'object' && typeof (p as { error?: unknown }).error === 'string' ? ` (${(p as { error: string }).error})` : ''
    out.push(`Pumpkin portraits are off: this gateway has no Pillow image library${why}.`)
  }
  const b = (h.backends ?? h.agent_backends) as unknown
  const list = Array.isArray(b) ? b.filter(x => typeof x === 'string') : b && typeof b === 'object' && Array.isArray((b as { supported?: unknown }).supported) ? ((b as { supported: unknown[] }).supported).filter(x => typeof x === 'string') : []
  const now = b && typeof b === 'object' && typeof (b as { current?: unknown }).current === 'string' ? (b as { current: string }).current : null
  if (now && list.length && !list.includes(now)) out.push(`The agent backend is ${now}. Dental Crew supports ${list.join(' and ')}, so model pins and tool limits may not apply.`)
  return out
}
export const SUPPORTED_BACKENDS = 'kas and kiro'

// Sends the owner to Apps > Library in the dashboard instead of telling them where it is.
export function LibraryButton({ label = 'Open Apps > Library' }: { label?: string }) {
  const nav = useNavigate()
  return <div className="dc-actions"><Button icon="external" onClick={() => nav('/apps/library')}>{label}</Button></div>
}

// The fact label line. Its text stays exactly "FACT LABEL" + FACT (the harness cuts that string out of the
// Halloween page before it looks for clinical words).
export function FactLine({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cx('dc-fact', compact && 'dc-fact-sm', className)} role="note">
      <Icon name="shield" size={14} /><span className="dc-fact-k">FACT LABEL</span> <span>{FACT}</span>
    </div>
  )
}

export const DemoRoles = ({ id }: { id?: string }) => <span id={id} className="dc-demo-roles">{DEMO_ROLES}</span>

export function Loading({ rows = 4, image, label = 'Loading' }: { rows?: number; image?: boolean; label?: string }) {
  return (
    <div className="dc-loading" aria-busy="true" aria-label={label} role="status">
      {image && <div className="dc-sk dc-sk-img" />}
      {Array.from({ length: rows }, (_, i) => <div key={i} className="dc-sk dc-sk-row" style={{ opacity: 1 - i * 0.12 }} />)}
    </div>
  )
}

// One short plain message per HTTP error code and run error code (V0.4-SPEC section 8, plus the 0.3.4 codes).
export const ERR_TEXT: Record<string, string> = {
  bad_request: 'Something in the request was not right. Try again.',
  missing_field: 'A needed field is empty. Fill it in and try again.',
  notice_not_acknowledged: 'Read the data notice first, then press Send.',
  too_long: 'That text is too long. Make it shorter.',
  image_not_patient: 'That image belongs to another patient.',
  item_not_patient: 'That plan item belongs to another patient.',
  bad_type: 'That kind of file is not allowed here.',
  outside_test_data: 'That file is outside the test-data folder.',
  unknown_user: 'Pick who you are first, in the header.',
  item_not_planned: 'Only planned work can go on a claim.',
  not_in_manifest: 'That file is not in the test-data list.',
  confirm_required: 'Type RESEED to confirm.',
  already_attached: 'That is already attached.',
  not_accepted: 'The dentist must accept the packet first.',
  too_large: 'That is too big to send.',
  role_not_allowed: 'Your demo role cannot do this. Pick another person in the header.',
  consent_required: "Only with the patient's OK.",
  owner_only: 'Only the Kiro Crew owner can do this.',
  not_found: 'We could not find that. It may be gone.',
  file_missing: 'The file is missing from the test-data folder.',
  portrait_expired: 'This portrait was cleared after 30 days. Make a new one in the booth.',
  run_in_progress: 'Kiro is already working on this. The run is shown here.',
  conflict: 'This already changed. Reload to see the latest.',
  no_analysis: 'Run an AI read on this image first.',
  findings_pending: 'The dentist must accept or reject every finding first.',
  test_data_root_unset: 'The test-data folder is not set yet. Set it in About, under Settings.',
  timeout: 'Kiro took too long. Try again.',
  no_output: 'Kiro gave no answer. Try again.',
  invalid_output: "Kiro's answer was not in the right shape, so nothing was saved. Try again.",
  turn_refused: 'Kiro Crew did not let this app start an agent turn. Ask the owner to check Dental in Apps.',
  agent_refused: 'The reader agent could not start. Ask the owner to check Dental in Apps.',
  agent_error: 'Kiro hit an error. Try again.',
  gateway_restart: 'Kiro Crew restarted during this run. Try again.',
  interrupted: 'The run stopped when the app restarted. Try again.',
  cancelled_by_user: 'This run was cancelled.',
}
export const errText = (code: string | undefined, fallback?: string) => (code && Object.hasOwn(ERR_TEXT, code) ? ERR_TEXT[code] : fallback ?? 'Something went wrong. Try again.')

export function ErrorCard({ e, retry, title }: { e: ApiError; retry: () => void; title?: string }) {
  return (
    <div className="dc-panel dc-error dc-errcard" role="alert">
      <div className="dc-errcard-h">
        <span className="dc-errcard-i"><Icon name="alert" size={18} /></span>
        <div className="dc-stack dc-errcard-b">
          {title && <div className="dc-h3">{title}</div>}
          <div className="dc-err-t">{e.code === 'test_data_root_unset' ? UNSET : errText(e.code, e.message)}</div>
          {e.code === 'test_data_root_unset' && <a href="#/about">Open About → Settings</a>}
          <code className="dc-code">{e.code}</code>
        </div>
      </div>
      <div className="dc-actions"><Button icon="refresh" onClick={retry}>Try again</Button></div>
    </div>
  )
}

// Build review point 14: right after install the test-data folder is empty, so runs answer 409.
export const UNSET = 'The test-data folder is not set yet. Go to About → Settings → "Test-data folder", paste the full path, and press Save.'
// R3h: one note for every image spot and AI button while the folder is unset or fails the check.
export const UnsetNote = ({ small }: { small?: boolean }) => <div className={`dc-unset-note${small ? ' dc-unset-sm' : ''}`} role="note">
  <Icon name="info" size={small ? 14 : 16} /><span>The test-data folder is not set. Images and AI runs need it.</span> <a href="#/about">Set it in About → Settings</a></div>
// d-wire (review r5 #13, #14): one view name and one credit line for every place an image shows.
export function viewLabel(img: T.Img): string {
  if (img.type === 'photo') return 'Intraoral photo'
  if (img.path.includes('/panoramic/')) return 'Panoramic X-ray'
  if (img.path.includes('/periapical/')) return 'Periapical X-ray'
  return 'Intraoral X-ray (view not given)'
}
const LIC: Record<string, string> = { 'CC0-1.0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'CC-BY-2.0': 'https://creativecommons.org/licenses/by/2.0/', 'CC-BY-3.0': 'https://creativecommons.org/licenses/by/3.0/', 'CC-BY-4.0': 'https://creativecommons.org/licenses/by/4.0/' }
export const authorOf = (a: unknown) => (typeof a === 'string' ? a : '').split(/\. License:/)[0].trim()
export function Credit({ d, small }: { d: { author: string | null; license: string | null }; small?: boolean }) {
  if (!d.license) return null
  const href = Object.hasOwn(LIC, d.license) ? LIC[d.license] : null // fixed map: a manifest field never becomes a link
  return <div className={`dc-credit${small ? ' dc-credit-sm' : ''}`}>{authorOf(d.author) || 'Author not given'} · {href ? <a href={href} target="_blank" rel="noreferrer">{d.license}</a> : d.license} · resized, metadata removed</div>
}
export const safeHref = (u: string | null | undefined) => (u && /^https:\/\/[A-Za-z0-9.-]+(\/[^\s"'<>\\]*)?$/.test(u) ? u : null)
// FIX-0.3.4 (live check #3): the host's markdown turns a backticked repo path into a file
// chip and reads it against the app bundle (not_found). Show such paths as plain file names.
const base = (p: string) => p.split(/[\\/]/).pop() || p
export function plainPaths(md: string): string {
  return md
    // a whole code span that is a path (has / or \, no spaces): its file name, no backticks
    .replace(/`([^`\s]*[\\/][^`\s]*)`/g, (m, p: string) => (/^[a-z][a-z0-9+.-]*:\/\//i.test(p) ? m : base(p)))
    // a bare repo path that starts a word (not inside a URL or a longer word)
    .replace(/(^|[\s(\[])((?:docs|test-data|dental-crew|reports|skills|backend|fixtures)\/[^\s`)\]]+)/g, (_m, pre: string, p: string) => pre + base(p))
}
export function ErrText({ e }: { e: ApiError }) {
  if (e.code === 'test_data_root_unset') return <div className="dc-inline-err dc-unset" role="alert"><Icon name="alert" size={15} /><span>{UNSET}</span> <a href="#/about">Open About</a> <code className="dc-code">{e.code}</code></div>
  return <div className="dc-inline-err" role="alert"><Icon name="alert" size={15} /><span>{errText(e.code, e.message)}</span> <code className="dc-code">{e.code}</code></div>
}

export function Empty({ title, sub, action, icon = 'tooth' }: { title: string; sub?: ReactNode; action?: ReactNode; icon?: IconName }) {
  return (
    <div className="dc-empty">
      <span className="dc-empty-i" aria-hidden="true"><Icon name={icon} size={22} /></span>
      <div className="dc-empty-t">{title}</div>
      {sub && <div className="dc-empty-s">{sub}</div>}
      {action}
    </div>
  )
}

// Loads data; shows loading, error or the body. A reload keeps the shown data until the new answer. When the
// inputs change (another patient, image or day), the old answer is not shown under the new ones: loading
// instead, unless keep is set (search boxes keep the last list while the next one loads).
export function useLoad<R>(fn: () => Promise<R>, deps: unknown[], opts?: { keep?: boolean }) {
  const key = JSON.stringify(deps)
  const [state, set] = useState<{ data?: R; error?: ApiError; loading: boolean; key?: string }>({ loading: true })
  const n = useRef(0)
  const reload = useCallback(() => {
    const id = ++n.current
    set(s => ({ data: s.data, loading: true, key: s.key }))
    fn().then(data => id === n.current && set({ data, loading: false, key }), e => id === n.current && set({ error: toApiError(e), loading: false, key }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(reload, [reload])
  const stale = !opts?.keep && state.key !== undefined && state.key !== key
  return { data: stale ? undefined : state.data, error: stale ? undefined : state.error, loading: stale || state.loading, reload }
}
// A blob URL for an image the page shows, revoked when the image changes or the view goes.
export function useObjectUrl(blob: Blob | null | undefined) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!blob) { setUrl(null); return }
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])
  return url
}

export function Loaded<R>({ s, rows, image, children }: { s: { data?: R; error?: ApiError; loading: boolean; reload: () => void }; rows?: number; image?: boolean; children: (d: R) => ReactNode }) {
  if (s.error) return <ErrorCard e={s.error} retry={s.reload} />
  if (s.data === undefined) return <Loading rows={rows} image={image} />
  return <>{children(s.data)}</>
}

// "Draft · AI" marker on every AI output until a person decides.
export const AiTag = ({ label = 'Draft · AI' }: { label?: string }) => <span className="dc-ai-tag"><Icon name="sparkle" size={13} />{label}</span>
// "Accepted by Dr. Ada Molar Fri, Nov 20 9:14 AM" / "Rejected by ...".
export function Decided({ state, by, at, people, reason }: { state: string; by: string | null | undefined; at: string | null | undefined; people: T.Person[]; reason?: string | null }) {
  if (state !== 'accepted' && state !== 'rejected') return null
  const ok = state === 'accepted'
  return <span className={cx('dc-decided', ok ? 'is-ok' : 'is-no')}>
    <Icon name={ok ? 'check' : 'x'} size={14} />
    <span>{ok ? 'Accepted' : 'Rejected'}{by ? ` by ${nameOf(people, by)}` : ''}{at ? ` ${fmtWhen(at)}` : ''}{reason ? ` · ${reason}` : ''}</span>
  </span>
}

// Run flow shared by the button actions: provider notice → POST /runs → the app run store → result.
export const ACTION_LABEL: Record<T.Action, string> = { analyze_image: 'AI read', draft_claim_packet: 'Claim packet draft', draft_note: 'Chart note draft', draft_post_op: 'Message draft', halloween: 'Halloween card', ask: 'Answer' }
export const STATE_TEXT: Record<string, string> = { queued: 'Waiting for a free reader (2 runs at a time)', running: 'Kiro is working on it', saving: 'Checking and saving the draft', succeeded: 'Done', cancelled: 'Cancelled', failed: 'Did not finish' }
const STEPS: [T.RunState, string][] = [['queued', 'Queued'], ['running', 'Working'], ['saving', 'Saving'], ['succeeded', 'Draft ready']]
const secs = (r: T.Run, now: number) => {
  const a = Date.parse(r.created_at), b = isLive(r) ? now : Date.parse(r.finished_at ?? '') || now
  return Number.isNaN(a) ? null : Math.max(0, Math.round((b - a) / 1000))
}
export const runIcon = (s: T.RunState): IconName => s === 'succeeded' ? 'check' : s === 'failed' || s === 'cancelled' ? 'alert' : 'sparkle'

export function RunSteps({ state }: { state: T.RunState }) {
  const at = STEPS.findIndex(([s]) => s === state)
  return <ol className="dc-steps" aria-label="Run steps">
    {STEPS.map(([s, l], i) => <li key={s} className={cx(at >= 0 && i < at && 'on', i === at && (state === 'succeeded' ? 'on' : 'now'))} aria-current={i === at ? 'step' : undefined}><i aria-hidden="true" />{l}</li>)}
  </ol>
}

export function RunFlow({ action, body, label, sends, disabled, disabledReason, onDone, withQuestion, primaryClass, icon = 'sparkle', size = 'md' }: {
  action: T.Action; label: string; primaryClass?: string; sends: string[]; disabled?: boolean; disabledReason?: string; withQuestion?: boolean
  body: RunTarget; onDone: (run: T.Run) => void; icon?: IconName; size?: 'sm' | 'md' | 'lg'
}) {
  const { api, user, rootOk, runs } = useApp()
  const [confirm, setConfirm] = useState(false)
  const [question, setQuestion] = useState('')
  const [err, setErr] = useState<ApiError | null>(null)
  const [now, setNow] = useState(Date.now())
  const qid = useId()
  const run = shownRun(runs, action, body)
  // onDone once, when this button sees its run go from live to succeeded.
  const prev = useRef<{ id: string; state: string } | null>(null)
  useEffect(() => {
    const p = prev.current
    if (run && p && p.id === run.id && LIVE.includes(p.state as T.RunState) && run.state === 'succeeded') onDone(run)
    prev.current = run ? { id: run.id, state: run.state } : null
  }, [run, onDone])
  const live = !!run && isLive(run)
  useEffect(() => { if (!live) return; const h = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(h) }, [live])
  const sendRef = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (confirm) sendRef.current?.focus() }, [confirm])

  const start = async () => {
    setErr(null)
    try {
      const r = (await api.startRun({ user_id: user.id, action, provider_notice_ack: true, question: withQuestion && question ? question : null, ...body })).run
      runs.put(r); setConfirm(false); setNow(Date.now())
    } catch (e) {
      const x = toApiError(e)
      // 409 run_in_progress: the live run is in GET /runs, so show it instead of an error.
      if (x.code === 'run_in_progress') { setConfirm(false); runs.refresh(); if (runIdOf(x)) return }
      setErr(x)
    }
  }
  const cancel = async () => { if (run) { try { runs.put((await api.cancelRun(run.id, user.id)).run) } catch (e) { setErr(toApiError(e)); runs.refresh() } } }
  const close = () => { if (run) runs.dismiss(run.id); setErr(null) }

  if (run) {
    const s = secs(run, now)
    // The card is not a live region: its seconds tick every second, and a screen reader would read it all again
    // each time. The state line (role=status) announces each step instead.
    return (
      <div className="dc-run" data-run={run.id} data-state={run.state}>
        <div className="dc-run-h">
          <span className="dc-run-s" role="status"><span className="dc-sr">{ACTION_LABEL[action]}: </span>{live ? <span className="dc-spin" aria-hidden="true" /> : <Icon name={runIcon(run.state)} size={17} />}{STATE_TEXT[run.state]}</span>
          <span className="dc-meta dc-num">{s === null ? '' : `${s} s · `}{run.id}</span>
        </div>
        {run.state !== 'failed' && run.state !== 'cancelled' && <RunSteps state={run.state} />}
        {live && <div className="dc-progress" aria-hidden="true"><span /></div>}
        {live && <p className="dc-meta dc-run-keep">You can open other screens. The run keeps going and shows here when you come back.</p>}
        {run.state === 'failed' && <div className="dc-inline-err" role="alert"><Icon name="alert" size={15} /><span>{errText(run.error?.code, run.error?.message)}</span> <code className="dc-code">{run.error?.code}</code></div>}
        {run.state === 'cancelled' && <div className="dc-meta">{errText(run.error?.code ?? 'cancelled_by_user')}</div>}
        {run.state === 'succeeded' && <div className="dc-ok" role="status">{ACTION_LABEL[action]} saved as a draft. The dentist decides.</div>}
        {err && <ErrText e={err} />}
        {live && runs.error && <div className="dc-inline-err" role="alert"><Icon name="alert" size={15} /><span>{errText(runs.error.code, runs.error.message)} Still checking…</span></div>}
        <div className="dc-actions">
          {live && <Button size="sm" icon="stop" onClick={cancel}>Cancel</Button>}
          {run.state === 'failed' && <Button size="sm" icon="refresh" onClick={() => { close(); setConfirm(true) }}>Try again</Button>}
          {!live && <Button size="sm" variant="ghost" onClick={close}>Close</Button>}
        </div>
      </div>
    )
  }
  if (!confirm) return (
    <div className="dc-runbtn">
      <Button variant="ai" size={size} icon={icon} className={primaryClass} disabled={disabled || !rootOk} onClick={() => setConfirm(true)}>{label}</Button>
      {!rootOk && <UnsetNote small />}
      {rootOk && disabled && disabledReason && <span className="dc-meta">{disabledReason}</span>}
      {err && <ErrText e={err} />}
    </div>
  )
  return (
    <div className="dc-run dc-run-confirm" aria-live="polite">
      <div className="dc-run-h"><span className="dc-run-s" role="status"><Icon name="sparkle" size={17} />{label}</span></div>
      <div className="dc-notice"><Icon name="info" size={16} /><span>{NOTICE}</span></div>
      <div className="dc-meta">What goes to Kiro:</div>
      <ul className="dc-sends">{sends.length ? sends.map(x => <li key={x}><span className="dc-num">{x}</span></li>) : <li>none</li>}</ul>
      {withQuestion && <label className="dc-field" htmlFor={qid}><span className="dc-field-l">Question for Kiro (optional)</span>
        <TextInput id={qid} value={question} maxLength={500} onChange={e => setQuestion(e.target.value)} placeholder="What should Kiro look at?" /></label>}
      {err && <ErrText e={err} />}
      <div className="dc-actions">
        <Button ref={sendRef} variant="ai" icon="send" className={primaryClass} onClick={start}>Send to Kiro</Button>
        <Button variant="ghost" onClick={() => { setConfirm(false); setErr(null) }}>Not now</Button>
      </div>
    </div>
  )
}

// Packet text for the screen: drop the dev note ("Made by following ...SKILL.md") and repo paths (UX review point 4).
// shortcut: path-to-label by folder name only; extend LABEL when the skill cites new folders.
const LABEL: [RegExp, string][] = [[/\/xray\//, 'the X-ray on file'], [/\/photo\//, 'the photo on file'], [/\/note\//, 'the plan note on file'], [/\/result\//, 'the test result on file'], [/reports\/batch\/SUMMARY/, 'the batch summary'], [/reports\/batch\//, 'the AI result on file']]
export function cleanPacket(md: string): string {
  return md.split('\n').filter(l => !/SKILL\.md|Made by following/i.test(l))
    .map(l => l.replace(/`((?:test-data|dental-crew|reports)\/[^`]+)`/g, (_, p: string) => LABEL.find(([re]) => re.test(p))?.[1] ?? 'a file on record'))
    .join('\n')
}

// Accept/Reject for a person's decision on an AI draft. `who` lists the roles that may decide (dentist only for
// findings and packets). With `reason`, Reject asks why first: preset chips plus an optional free-text reason.
// `about` names the draft when a screen shows several ("finding 2, tooth #19 (FDI 36)"): screen readers then hear
// "Accept: finding 2, ..." instead of a row of identical "Accept" buttons. The visible text stays first in the name.
export function Decide({ onAccept, onReject, who = ['dentist'], wait = 'Waiting for the dentist', reason, presets, acceptLabel = 'Accept', rejectLabel = 'Reject', size = 'md', busy, about }: {
  onAccept: () => void; onReject: (reason?: string) => void; who?: string[]; wait?: string; reason?: boolean; presets?: string[]
  acceptLabel?: string; rejectLabel?: string; size?: 'sm' | 'md'; busy?: boolean; about?: string
}) {
  const { user } = useApp()
  const [rej, setRej] = useState(false)
  const [why, setWhy] = useState('')
  const rid = useId()
  const boxRef = useRef<HTMLInputElement>(null)
  useEffect(() => { if (rej) boxRef.current?.focus() }, [rej])
  if (!who.includes(user.role)) return <span className="dc-wait"><Icon name="clock" size={15} />{wait}</span>
  const name = (label: string) => (about ? `${label}: ${about}` : undefined)
  const key = (e: RKeyboardEvent<HTMLInputElement>) => {
    // Enter or Escape that confirms or cancels an IME word (Japanese, Chinese, Korean) is not for this box.
    // Safari runs compositionend first, so isComposing is already false there; keyCode 229 still marks it.
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === 'Escape') setRej(false)
    if (e.key === 'Enter') { e.preventDefault(); onReject(why) }
  }
  return (
    <div className={cx('dc-decide', rej && 'is-rejecting')}>
      {!rej ? <div className="dc-decide-b">
        <Button variant="primary" size={size} icon="check" busy={busy} onClick={onAccept} aria-label={name(acceptLabel)}>{acceptLabel}</Button>
        <Button variant="secondary" size={size} icon="x" busy={busy} onClick={() => reason ? setRej(true) : onReject()} aria-label={name(rejectLabel)}>{rejectLabel}</Button>
      </div> : <div className="dc-decide-why">
        {presets && presets.length > 0 && <div className="dc-presets" role="group" aria-label="Common reasons">
          {presets.map(p => <button key={p} type="button" className="dc-preset" aria-pressed={why === p} onClick={() => setWhy(why === p ? '' : p)}>{p}</button>)}
        </div>}
        <label className="dc-sr" htmlFor={rid}>{about ? `Reason for rejecting ${about} (optional)` : 'Reason (optional)'}</label>
        <TextInput ref={boxRef} id={rid} placeholder="Reason (optional)" value={why} maxLength={500} onChange={e => setWhy(e.target.value)} onKeyDown={key} />
        <div className="dc-decide-b">
          <Button variant="danger" size={size} icon="x" busy={busy} onClick={() => onReject(why)} aria-label={name(rejectLabel)}>{rejectLabel}</Button>
          <Button variant="ghost" size={size} onClick={() => setRej(false)}>Back</Button>
        </div>
      </div>}
      <DemoRoles />
    </div>
  )
}
