import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from '@kirocrew/app-sdk'
import { Btn, Card, EmptyState, InfoTip, Input, Skeleton } from '@kirocrew/app-sdk/ui'
import { ApiError, runIdOf, toApiError, type Client } from './api'
import type * as T from './types'

export const FACT = 'Demo only. Not FDA-cleared. Not for clinical decisions.'
export const DISCLAIMER = 'For dentist review only. Not a diagnosis. Not medical advice.'
export const NOTICE = 'Images and notes you send go to the model provider your Crew agent uses. They leave this machine.'
export const DEMO_ROLES = 'Demo roles, not access control'
export interface Ctx {
  api: Client; mock: boolean; practice: T.Practice; user: T.Person; people: T.Person[]
  go: (hash: string) => void; notify: (m: string, type?: 'info' | 'success' | 'error') => void
  setFocus: (f: { patient_id: string | null; image_id: string | null; findings?: T.Finding[] }) => void
  refreshBadge: () => void
  rootOk: boolean; recheckRoot: () => Promise<T.Health | null>
  health: T.Health | null; reboot: () => void
  focus: { patient_id: string | null; image_id: string | null }
  runs: RunStore
}
// App-level run store (V0.4-SPEC section 2). index.tsx owns it above <Screen>, so a route change keeps it.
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

// Universal first, FDI second: "#19 (FDI 36)".
export function toothLabel(t: T.ToothRef): string {
  if (!t.tooth) return 'General'
  return t.tooth_universal ? `#${t.tooth_universal} (FDI ${t.tooth})` : `FDI ${t.tooth}`
}
export const Tooth = ({ t }: { t: T.ToothRef }) => <span className="dc-tooth">{toothLabel(t)}</span>

export const fmtDate = (d: string) => new Date(d.length === 10 ? `${d}T12:00:00` : d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
export const fmtTime = (d: string) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' })
export const money = (n: number) => `$${n.toFixed(2)}`
export const nameOf = (people: T.Person[], id: string | null | undefined) => people.find(p => p.id === id)?.name.replace(' (SYNTHETIC)', '') ?? (id ?? '')

const GLYPH: Record<string, string> = { healthy: '○', watch: '◐', treat: '◆', done: '●', existing: '●', draft: '◌', accepted: '✓', rejected: '✕' }
export function Status({ s, label }: { s: string; label?: string }) {
  return <span className={`dc-st dc-st-${s}`}><span aria-hidden="true">{GLYPH[s] ?? '•'}</span> {label ?? s.replace(/_/g, ' ')}</span>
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
  return <div className="dc-row-wrap"><Btn onClick={() => nav('/apps/library')}>{label}</Btn></div>
}

export function FactLine({ compact }: { compact?: boolean }) {
  return (
    <div className={`dc-fact${compact ? ' dc-fact-sm' : ''}`} role="note">
      <span className="dc-fact-k">FACT LABEL</span> <span>{FACT}</span>
      <InfoTip text="AI reads are drafts for the dentist. See About for the full fact label." />
    </div>
  )
}

export const DemoRoles = () => <span className="dc-demo-roles">{DEMO_ROLES}</span>

export function Loading({ rows = 4, image }: { rows?: number; image?: boolean }) {
  return (
    <div className="dc-loading" aria-busy="true" aria-label="Loading">
      {image && <Skeleton className="dc-sk-img" />}
      {Array.from({ length: rows }, (_, i) => <Skeleton key={i} className="dc-sk-row" />)}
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

export function ErrorCard({ e, retry }: { e: ApiError; retry: () => void }) {
  return (
    <Card className="dc-card dc-error" role="alert">
      <div className="dc-err-t">{e.code === 'test_data_root_unset' ? UNSET : errText(e.code, e.message)}</div>
      {e.code === 'test_data_root_unset' && <a href="#/about">Open About → Settings</a>}
      <code className="dc-code">{e.code}</code>
      <div><Btn onClick={retry}>Try again</Btn></div>
    </Card>
  )
}

// Build review point 14: right after install the test-data folder is empty, so runs answer 409.
export const UNSET = 'The test-data folder is not set yet. Go to About → Settings → "Test-data folder", paste the full path, and press Save.'
// R3h: one note for every image spot and AI button while the folder is unset or fails the check.
export const UnsetNote = ({ small }: { small?: boolean }) => <div className={`dc-unset-note${small ? ' dc-unset-sm' : ''}`} role="note">
  <span>The test-data folder is not set. Images and AI runs need it.</span> <a href="#/about">Set it in About → Settings</a></div>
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
  if (e.code === 'test_data_root_unset') return <div className="dc-inline-err dc-unset" role="alert">{UNSET} <a href="#/about">Open About</a> <code className="dc-code">{e.code}</code></div>
  return <div className="dc-inline-err" role="alert">{errText(e.code, e.message)} <code className="dc-code">{e.code}</code></div>
}

export function Empty({ title, action, icon = '🦷' }: { title: string; action?: ReactNode; icon?: string }) {
  return <div className="dc-empty"><EmptyState icon={<span aria-hidden="true" className="dc-empty-i">{icon}</span>} title={title} action={action} /></div>
}

// Loads data; shows loading, error or the body.
export function useLoad<R>(fn: () => Promise<R>, deps: unknown[]) {
  const [state, set] = useState<{ data?: R; error?: ApiError; loading: boolean }>({ loading: true })
  const n = useRef(0)
  const reload = useCallback(() => {
    const id = ++n.current
    set(s => ({ data: s.data, loading: true }))
    fn().then(data => id === n.current && set({ data, loading: false }), e => id === n.current && set({ error: toApiError(e), loading: false }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(reload, [reload])
  return { ...state, reload }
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

// Run flow shared by the five button actions: provider notice → POST /runs → the app run store → result.
export const ACTION_LABEL: Record<T.Action, string> = { analyze_image: 'AI read', draft_claim_packet: 'Claim packet draft', draft_note: 'Chart note draft', draft_post_op: 'Message draft', halloween: 'Halloween card', ask: 'Answer' }
export const STATE_TEXT: Record<string, string> = { queued: 'Waiting for a free reader (2 runs at a time)', running: 'Kiro is working on it', saving: 'Checking and saving the draft', succeeded: 'Done', cancelled: 'Cancelled', failed: 'Did not finish' }
const secs = (r: T.Run, now: number) => {
  const a = Date.parse(r.created_at), b = isLive(r) ? now : Date.parse(r.finished_at ?? '') || now
  return Number.isNaN(a) ? null : Math.max(0, Math.round((b - a) / 1000))
}

export function RunFlow({ action, body, label, sends, disabled, disabledReason, onDone, withQuestion, primaryClass }: {
  action: T.Action; label: string; primaryClass?: string; sends: string[]; disabled?: boolean; disabledReason?: string; withQuestion?: boolean
  body: RunTarget; onDone: (run: T.Run) => void
}) {
  const { api, user, rootOk, runs } = useApp()
  const [confirm, setConfirm] = useState(false)
  const [question, setQuestion] = useState('')
  const [err, setErr] = useState<ApiError | null>(null)
  const [now, setNow] = useState(Date.now())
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
    return (
      <Card className="dc-card dc-run" aria-live="polite" data-run={run.id} data-state={run.state}>
        <div className="dc-run-row">
          <Status s={run.state === 'succeeded' ? 'accepted' : run.state === 'failed' || run.state === 'cancelled' ? 'rejected' : 'draft'} label={STATE_TEXT[run.state]} />
          <span className="dc-meta">{s === null ? '' : `${s} s · `}{run.id}</span>
        </div>
        {live && <div className="dc-progress"><span /></div>}
        {live && <div className="dc-notice dc-run-keep">You can open other screens. The run keeps going and shows here when you come back.</div>}
        {run.state === 'failed' && <div className="dc-inline-err" role="alert">{errText(run.error?.code, run.error?.message)} <code className="dc-code">{run.error?.code}</code></div>}
        {run.state === 'cancelled' && <div className="dc-meta">{errText(run.error?.code ?? 'cancelled_by_user')}</div>}
        {run.state === 'succeeded' && <div className="dc-ok" role="status">{ACTION_LABEL[action]} saved as a draft. The dentist decides.</div>}
        {err && <ErrText e={err} />}
        {live && runs.error && <div className="dc-inline-err" role="alert">{errText(runs.error.code, runs.error.message)} Still checking…</div>}
        <div className="dc-actions">
          {live && <Btn onClick={cancel}>Cancel</Btn>}
          {run.state === 'failed' && <Btn onClick={() => { close(); setConfirm(true) }}>Try again</Btn>}
          {!live && <Btn onClick={close}>Close</Btn>}
        </div>
      </Card>
    )
  }
  if (!confirm) return (
    <div className="dc-runbtn">
      <Btn primary className={primaryClass} disabled={disabled || !rootOk} onClick={() => setConfirm(true)}>{label}</Btn>
      {!rootOk && <UnsetNote small />}
      {rootOk && disabled && disabledReason && <span className="dc-muted">{disabledReason}</span>}
      {err && <ErrText e={err} />}
    </div>
  )
  return (
    <Card className="dc-card dc-run" aria-live="polite">
      <div className="dc-notice"><span aria-hidden="true">ⓘ</span> {NOTICE}</div>
      <div className="dc-meta">What goes to Kiro:</div>
      <ul className="dc-sends">{sends.length ? sends.map(x => <li key={x}><code>{x}</code></li>) : <li>none</li>}</ul>
      {withQuestion && <label className="dc-field"><span>Question for Kiro (optional)</span><Input value={question} maxLength={500} onChange={e => setQuestion(e.target.value)} placeholder="What should Kiro look at?" /></label>}
      {err && <ErrText e={err} />}
      <div className="dc-actions"><Btn primary className={primaryClass} onClick={start}>Send to Kiro</Btn><Btn onClick={() => { setConfirm(false); setErr(null) }}>Not now</Btn></div>
    </Card>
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

// Accept/Reject pair for dentist-only decisions.
export function Decide({ onAccept, onReject, who = ['dentist'], wait = 'Waiting for the dentist', reason }: { onAccept: () => void; onReject: (reason?: string) => void; who?: string[]; wait?: string; reason?: boolean }) {
  const { user } = useApp()
  const [rej, setRej] = useState(false)
  const [why, setWhy] = useState('')
  if (!who.includes(user.role)) return <span className="dc-wait">{wait}</span>
  return (
    <div className="dc-decide">
      {!rej ? <>
        <Btn primary onClick={onAccept}>Accept</Btn>
        <Btn onClick={() => reason ? setRej(true) : onReject()}>Reject</Btn>
      </> : <>
        <Input aria-label="Reason (optional)" placeholder="Reason (optional)" value={why} maxLength={500} onChange={e => setWhy(e.target.value)} />
        <Btn danger onClick={() => onReject(why)}>Reject</Btn><Btn onClick={() => setRej(false)}>Back</Btn>
      </>}
      <DemoRoles />
    </div>
  )
}
