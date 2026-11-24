import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { Btn, Card, EmptyState, InfoTip, Input, Skeleton } from '@kirocrew/app-sdk/ui'
import { ApiError, toApiError, type Client } from './api'
import type * as T from './types'

export const FACT = 'Demo only. Not FDA-cleared. Not for clinical decisions.'
export const DISCLAIMER = 'For dentist review only. Not a diagnosis. Not medical advice.'
export const NOTICE = 'Images and notes you send go to the model provider your Crew agent uses. They leave this machine.'
export const DEMO_ROLES = 'Demo roles, not access control'
// FIX-0.3.4: a dashboard chat resolves an agent by the name its file DECLARES
// (kiro_crew/config/loader_snapshots.py _materialized_kiro_agent), which is "dental-analyst".
// The file name "dental-crew--dental-analyst" is only for ctx.turns.run (backend/engine.py).
export const AGENT = 'dental-analyst'
// Integration review r3 #2: saves are not auto-approved. App-turn approvals go to the owner's tool-approval
// prompt in the Kiro Crew dashboard, and to a Slack DM when Slack is set up (kiro_crew/slack/gateway_runtime/
// turn_approvals.py); an unanswered background prompt is refused after 180 s (dashboard_state.py:1056).
export const SAVE_WAIT = 'Kiro may ask the owner to approve the save. The prompt has no chat tab: look in the Kiro Crew notification bell, under tool approvals (or a Slack message, if Slack is connected). The run finishes once they approve. With no answer in 3 minutes, the save is refused and the run fails.'

export interface Ctx {
  api: Client; mock: boolean; practice: T.Practice; user: T.Person; people: T.Person[]
  go: (hash: string) => void; notify: (m: string, type?: 'info' | 'success' | 'error') => void
  setFocus: (f: { patient_id: string | null; image_id: string | null; findings?: T.Finding[] }) => void
  ask: (question: string) => void; refreshBadge: () => void
  rootOk: boolean; recheckRoot: () => void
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

export function ErrorCard({ e, retry }: { e: ApiError; retry: () => void }) {
  return (
    <Card className="dc-card dc-error" role="alert">
      <div className="dc-err-t">{e.code === 'test_data_root_unset' ? UNSET : e.message}</div>
      {e.code === 'test_data_root_unset' && <a href="#/about">Open About → Settings</a>}
      <code className="dc-code">{e.code}</code>
      <div><Btn onClick={retry}>Try again</Btn></div>
    </Card>
  )
}

// Build review point 14: right after install the test-data folder is empty, so runs answer 409.
export const UNSET = 'The test-data folder is not set yet. Go to About → Settings → "Test-data folder", paste the full path, and press Check.'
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
  return <div className="dc-inline-err" role="alert">{e.message} <code className="dc-code">{e.code}</code></div>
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
export function Loaded<R>({ s, rows, image, children }: { s: { data?: R; error?: ApiError; loading: boolean; reload: () => void }; rows?: number; image?: boolean; children: (d: R) => ReactNode }) {
  if (s.error) return <ErrorCard e={s.error} retry={s.reload} />
  if (s.data === undefined) return <Loading rows={rows} image={image} />
  return <>{children(s.data)}</>
}

// Run flow shared by all five actions: provider notice → POST /runs → poll → result.
const ACTION_LABEL: Record<T.Action, string> = { analyze_image: 'AI read', draft_claim_packet: 'Claim packet draft', draft_note: 'Chart note draft', draft_post_op: 'Message draft', halloween: 'Halloween card' }
const STATE_TEXT: Record<string, string> = { queued: 'Waiting for a free agent (2 runs at a time)', running: 'Kiro is working on it', saving: 'Saving the draft', succeeded: 'Done', cancelled: 'Cancelled', failed: 'Did not finish' }

export function RunFlow({ action, body, label, sends, disabled, disabledReason, onDone, askText, withQuestion, primaryClass }: {
  action: T.Action; label: string; primaryClass?: string; sends: string[]; disabled?: boolean; disabledReason?: string; withQuestion?: boolean
  body: { patient_id: string; image_id?: string | null; claim_id?: string | null; message_id?: string | null; compare_image_id?: string | null }
  onDone: (run: T.Run) => void; askText: string
}) {
  const { api, user, notify, ask, rootOk } = useApp()
  const [step, setStep] = useState<'idle' | 'confirm' | 'run'>('idle')
  const [question, setQuestion] = useState('')
  const [run, setRun] = useState<T.Run | null>(null)
  const [err, setErr] = useState<ApiError | null>(null)
  const [t0, setT0] = useState(0)
  const [now, setNow] = useState(0)
  useEffect(() => {
    if (!run || ['succeeded', 'failed', 'cancelled'].includes(run.state)) return
    const elapsed = Date.now() - t0
    const h = setTimeout(async () => {
      try {
        const r = (await api.run(run.id)).run
        setErr(null); setRun(r); setNow(Date.now())
        if (r.state === 'succeeded') { notify(`${ACTION_LABEL[action]} saved as a draft. The dentist decides.`, 'success'); onDone(r) }
      } catch (e) { setErr(toApiError(e)); setRun({ ...run }) } // new object, so this effect polls again (build review point 3)
    }, elapsed < 30000 ? 2000 : 5000) // API §2 rule 8
    return () => clearTimeout(h)
  }, [run, t0, api, action, notify, onDone])
  useEffect(() => { if (step !== 'run') return; const h = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(h) }, [step])

  const start = async () => {
    setErr(null)
    try {
      const r = (await api.startRun({ user_id: user.id, action, provider_notice_ack: true, question: withQuestion && question ? question : null, ...body })).run
      setRun(r); setT0(Date.now()); setNow(Date.now()); setStep('run')
    } catch (e) { setErr(toApiError(e)) }
  }
  const cancel = async () => { if (run) { try { setRun((await api.cancelRun(run.id, user.id)).run) } catch (e) { setErr(toApiError(e)) } } }
  const refused = run?.state === 'failed' && ['turn_refused', 'agent_refused'].includes(run.error?.code ?? '')

  if (step === 'idle') return (
    <div className="dc-runbtn">
      <Btn primary className={primaryClass} disabled={disabled || !rootOk} onClick={() => setStep('confirm')}>{label}</Btn>
      {!rootOk && <UnsetNote small />}
      {rootOk && disabled && disabledReason && <span className="dc-muted">{disabledReason}</span>}
    </div>
  )
  return (
    <Card className="dc-card dc-run" aria-live="polite">
      {step === 'confirm' && <>
        <div className="dc-notice"><span aria-hidden="true">ⓘ</span> {NOTICE}</div>
        <div className="dc-meta">What goes to the agent:</div>
        <ul className="dc-sends">{sends.length ? sends.map(s => <li key={s}><code>{s}</code></li>) : <li>none</li>}</ul>
        {withQuestion && <label className="dc-field"><span>Question for the agent (optional)</span><Input value={question} maxLength={500} onChange={e => setQuestion(e.target.value)} placeholder="What should Kiro look at?" /></label>}
        {err && <ErrText e={err} />}
        <div className="dc-actions"><Btn primary className={primaryClass} onClick={start}>Send to agent</Btn><Btn onClick={() => { setStep('idle'); setErr(null) }}>Not now</Btn></div>
      </>}
      {step === 'run' && run && <>
        <div className="dc-run-row">
          <Status s={run.state === 'succeeded' ? 'accepted' : run.state === 'failed' || run.state === 'cancelled' ? 'rejected' : 'draft'} label={STATE_TEXT[run.state]} />
          <span className="dc-meta">{Math.round((now - t0) / 1000)} s · {run.id}</span>
        </div>
        {['queued', 'running', 'saving'].includes(run.state) && <div className="dc-progress"><span /></div>}
        {['running', 'saving'].includes(run.state) && <div className="dc-notice dc-save-wait">{SAVE_WAIT}</div>}
        {run.state === 'failed' && <div className="dc-inline-err" role="alert">
          {refused ? 'Kiro Crew did not let this app start an agent turn. You can still ask in chat, where you press send yourself.' : run.error?.message}
          <code className="dc-code">{run.error?.code}</code>
        </div>}
        {err && <div className="dc-inline-err" role="alert">{err.message} Still checking…</div>}
        <div className="dc-actions">
          {['queued', 'running', 'saving'].includes(run.state) && <Btn onClick={cancel}>Cancel</Btn>}
          {refused && <Btn primary onClick={() => ask(askText)}>Ask in chat instead</Btn>}
          {run.state === 'failed' && <Btn onClick={() => { setRun(null); setStep('confirm') }}>Try again</Btn>}
          {['succeeded', 'cancelled'].includes(run.state) && <Btn onClick={() => { setRun(null); setStep('idle') }}>Close</Btn>}
        </div>
      </>}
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
