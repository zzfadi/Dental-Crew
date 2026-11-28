// Ask Kiro, the drawer body: a question about the open patient runs in the page (action "ask"); the answer comes
// back in run.output.text. Runs live in the app run store, so answers stay when the screen changes. No chat opens.
import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { MarkdownRenderer } from '@kirocrew/app-sdk/ui'
import { toApiError, type ApiError } from './api'
import { Icon } from './icons'
import { Avatar, Button, TextInput, useFieldCheck } from './ui'
import { AiTag, DISCLAIMER, ErrText, FactLine, NOTICE, STATE_TEXT, UnsetNote, cleanName, errText, fmtTime, isLive, matchRun, nameOf, plainPaths, runIcon, useApp, useLoad } from './shared'
import type * as T from './types'

const CHART_Q = ['Summarize this chart in plain words', 'What changed since the last visit?', 'Which teeth need a closer look?', 'Which medical alerts matter for today?']
const QUESTIONS: Record<string, string[]> = {
  chart: CHART_Q,
  imaging: ['Summarize this chart in plain words', 'Which teeth need a closer look?', 'What should the dentist look at next?'],
  plans: ['Explain this plan in plain words for the patient', 'What should be done first, and why?', 'What questions might the patient ask?'],
}
// shortcut: 500 characters, the backend's limit for an ask question.
const MAX_Q = 500
const EARLIER = 5

// The chart sets the focus once it loads; until then the address names the patient. Image addresses carry an
// image id, so on imaging the focus is the only source.
function routePatient(screen: string): string | null {
  if (screen !== 'chart' && screen !== 'plans') return null
  const m = /^#\/?(?:patients|plans)\/([^/?#]+)/.exec(window.location.hash)
  return m ? decodeURIComponent(m[1]) : null
}
const opensPatient = (screen: string) => (screen === 'imaging' || screen === 'plans') && /^#\/?(?:imaging|plans)\/[^/?#]+/.test(window.location.hash)
// Scroll only the drawer, never the page behind it (scrollIntoView would move both). The pad clears the drawer's sticky title.
function scrollDrawerTo(el: HTMLElement, pad = 64) {
  let box = el.parentElement
  while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement
  if (!box || box === document.scrollingElement || box === document.body) return
  const top = box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - pad
  box.scrollTo({ top, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
}
const answerOf = (r: T.Run) => (r.output && r.output.kind === 'answer' && 'text' in r.output ? r.output.text : null)

export function AskKiro({ screen }: { screen: string }) {
  const { api, user, people, focus, runs, rootOk } = useApp()
  const pid = focus.patient_id ?? routePatient(screen)
  const [q, setQ] = useState('')
  const [err, setErr] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  const inRef = useRef<HTMLInputElement>(null)
  const qCheck = useFieldCheck(inRef, v => (v.trim() ? '' : 'Type a question first.'))
  const ansRef = useRef<HTMLElement>(null)
  const sent = useRef<string | null>(null)
  const qid = useId(), hid = useId(), nid = useId(), aid = useId()
  // A question typed for one patient never goes out about the next one.
  useEffect(() => { setErr(null); setQ('') }, [pid])
  const who = useLoad(() => (pid ? api.patients({ q: pid }) : Promise.resolve({ patients: [] as T.PatientRow[] })), [pid])
  const row = pid ? who.data?.patients.find(p => p.id === pid) : undefined
  const mine = pid ? runs.list.filter(r => matchRun(r, 'ask', { patient_id: pid }) && !runs.dismissed.has(r.id)) : []
  const [latest, ...older] = mine
  // When the answer to a question sent from here arrives, scroll the drawer to its card.
  useEffect(() => {
    if (!latest || sent.current !== latest.id || isLive(latest)) return
    sent.current = null
    if (ansRef.current) scrollDrawerTo(ansRef.current)
  }, [latest?.id, latest?.state]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!pid) return (
    <div className="dc-ask">
      {opensPatient(screen) ? <p className="dc-meta dc-ask-wait" role="status">Kiro answers about this screen's patient once the screen loads.</p> : (
        <div className="dc-ask-none">
          <span className="dc-ask-ni" aria-hidden="true"><Icon name="user" size={20} /></span>
          <p><strong>Open a patient chart first.</strong> Kiro answers questions about one patient at a time, from that patient's chart.</p>
          <a className="dc-btn dc-btn-secondary dc-btn-sm" href="#/patients"><Icon name="users" size={15} /><span className="dc-btn-l">Go to Patients</span></a>
        </div>
      )}
      <FactLine compact />
    </div>
  )

  const live = !!latest && isLive(latest)
  const name = row ? cleanName(row.name) : null
  const empty = !q.trim()

  const send = async (again?: string) => {
    const text = (again ?? q).trim()
    if (!text || busy || live) return
    setErr(null); setBusy(true)
    try {
      const r = (await api.startRun({ user_id: user.id, action: 'ask', patient_id: pid, question: text, provider_notice_ack: true })).run
      sent.current = r.id; runs.put(r); if (again === undefined) setQ('')
    }
    catch (e) { const x = toApiError(e); if (x.code === 'run_in_progress') runs.refresh(); setErr(x) }
    finally { setBusy(false) }
  }
  const cancel = async (r: T.Run) => { try { runs.put((await api.cancelRun(r.id, user.id)).run) } catch (e) { setErr(toApiError(e)); runs.refresh() } }
  const pick = (x: string) => { if (inRef.current) qCheck.changed(inRef.current, x); setQ(x); inRef.current?.focus() }

  return (
    <div className="dc-ask">
      <div className="dc-ask-ctx">
        <Avatar name={name ?? pid} />
        <div className="dc-ask-cb">
          <span className="dc-eyebrow">Asking about</span>
          <b>{name ?? pid}</b>
          <span className="dc-meta">Patient {pid} (synthetic){row ? ` · age ${row.age}` : ''}</span>
        </div>
      </div>
      {!latest && <FactLine compact />}
      <form className="dc-ask-form" onSubmit={e => { e.preventDefault(); if (qCheck.ok()) send() }} aria-labelledby={hid}>
        <label id={hid} className="dc-field-l" htmlFor={qid}>Your question</label>
        <TextInput ref={inRef} id={qid} value={q} maxLength={MAX_Q} autoComplete="off" enterKeyHint="send" placeholder="Ask about this patient"
          required aria-invalid={qCheck.bad} onInvalid={qCheck.onInvalid} aria-describedby={nid} onChange={e => { qCheck.changed(e.target); setQ(e.target.value) }} />
        <div className="dc-ask-try">
          <span className="dc-eyebrow">Try asking</span>
          <ul>{(QUESTIONS[screen] ?? CHART_Q).map(x => <li key={x}><button type="button" className="dc-ask-sugg" onClick={() => pick(x)}>{x}</button></li>)}</ul>
        </div>
        <div id={nid} className="dc-notice dc-ask-notice"><Icon name="info" size={16} /><span>{NOTICE} Kiro gets your question and this chart's facts as text, no image files.</span></div>
        <div className="dc-ask-go">
          <Button type="submit" variant="ai" icon="send" disabled={!rootOk} busy={busy || live}>Ask Kiro</Button>
          {empty ? <span className="dc-meta">Type a question first.</span> : <span className="dc-meta dc-num">{q.length} / {MAX_Q}</span>}
        </div>
        {!rootOk && <UnsetNote small />}
        {err && <ErrText e={err} />}
      </form>
      {latest && <Answer at={ansRef} run={latest} me={user.id} people={people} onClear={() => runs.dismiss(latest.id)} onCancel={() => cancel(latest)}
        onRetry={latest.question && !live && !busy ? () => send(latest.question!) : undefined} />}
      {older.length > 0 && <section className="dc-ask-older" aria-labelledby={aid}>
        <div className="dc-ask-oh">
          <h3 id={aid} className="dc-h3">Earlier answers</h3>
          <Button size="sm" variant="ghost" onClick={() => older.forEach(r => runs.dismiss(r.id))}>Clear these</Button>
        </div>
        <ul>{older.slice(0, EARLIER).map(r => <li key={r.id}><Earlier run={r} /></li>)}</ul>
      </section>}
    </div>
  )
}

function Answer({ at, run, me, people, onClear, onCancel, onRetry }: {
  at: RefObject<HTMLElement>; run: T.Run; me: string; people: T.Person[]; onClear: () => void; onCancel: () => void; onRetry?: () => void
}) {
  const text = answerOf(run)
  const live = isLive(run)
  const asker = run.created_by && run.created_by !== me ? `${nameOf(people, run.created_by)} asked` : 'You asked'
  return (
    <article ref={at} className="dc-answer dc-ask-ans" data-run={run.id} data-state={run.state} aria-live="polite" aria-busy={live || undefined}>
      {run.question && <div className="dc-ask-q"><span className="dc-ask-ql">{asker}</span><p>{run.question}</p></div>}
      <div className="dc-ask-st">
        {live ? <span className="dc-spin" aria-hidden="true" /> : <Icon name={runIcon(run.state)} size={16} />}
        <span>{run.state === 'succeeded' ? 'Answered' : STATE_TEXT[run.state]}</span>
        {!live && run.finished_at && <span className="dc-meta dc-num">{fmtTime(run.finished_at)}</span>}
      </div>
      {live && <div className="dc-progress" aria-hidden="true"><span /></div>}
      {text !== null && <Reply text={text} />}
      {run.state === 'failed' && <div className="dc-inline-err" role="alert"><Icon name="alert" size={15} /><span>{errText(run.error?.code, run.error?.message)}</span> <code className="dc-code">{run.error?.code}</code></div>}
      {run.state === 'cancelled' && <p className="dc-meta">{errText(run.error?.code ?? 'cancelled_by_user')}</p>}
      <div className="dc-actions">
        {live && <Button size="sm" icon="stop" onClick={onCancel}>Cancel</Button>}
        {(run.state === 'failed' || run.state === 'cancelled') && onRetry && <Button size="sm" icon="refresh" onClick={onRetry}>Try again</Button>}
        {!live && <Button size="sm" variant="ghost" icon="x" onClick={onClear}>Clear</Button>}
      </div>
    </article>
  )
}

function Reply({ text }: { text: string }) {
  return <>
    <AiTag label="Draft answer · AI" />
    <div className="dc-ask-md"><MarkdownRenderer readOnlyCode content={plainPaths(text)} /></div>
    <p className="dc-ask-disc">{DISCLAIMER}</p>
    <FactLine compact />
  </>
}

function Earlier({ run }: { run: T.Run }) {
  const text = answerOf(run)
  return (
    <details className="dc-ask-prev" data-run={run.id} data-state={run.state}>
      <summary>
        <Icon name={runIcon(run.state)} size={14} />
        <span className="dc-ask-pq">{run.question ?? 'Question'}</span>
        <span className="dc-meta dc-num">{fmtTime(run.finished_at ?? run.created_at)}</span>
      </summary>
      <div className="dc-ask-pb">
        {text !== null ? <Reply text={text} /> : <p className="dc-meta">{run.state === 'failed' ? errText(run.error?.code, run.error?.message) : STATE_TEXT[run.state]}</p>}
      </div>
    </details>
  )
}

export const css = `
.dc-ask{display:flex;flex-direction:column;gap:14px;min-width:0}
.dc-ask-ctx{display:flex;gap:12px;align-items:center;padding:12px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-sunk)}
.dc-ask-cb{display:flex;flex-direction:column;gap:1px;min-width:0}
.dc-ask-cb b{color:var(--dc-text);font-size:var(--dc-fs-lg);line-height:1.25;overflow-wrap:anywhere}
.dc-ask-none{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:16px;border:1px dashed var(--dc-line-strong);border-radius:var(--dc-r-md)}
.dc-ask-none p{margin:0;font-size:var(--dc-fs-sm);line-height:1.5}
.dc-ask-none strong{display:block;color:var(--dc-text);font-size:var(--dc-fs-md)}
.dc-ask-ni{width:36px;height:36px;border-radius:10px;display:grid;place-items:center;background:var(--dc-ai-bg);color:var(--dc-ai);border:1px solid var(--dc-ai-line)}
.dc-ask-wait{display:flex;align-items:center;gap:8px;margin:0}
.dc-ask-form{display:flex;flex-direction:column;gap:10px;min-width:0}
.dc-ask-try{display:flex;flex-direction:column;gap:6px}
.dc-ask-try ul{display:flex;flex-wrap:wrap;gap:6px;margin:0;padding:0;list-style:none}
.dc-ask-sugg{font:inherit;font-size:var(--dc-fs-sm);line-height:1.3;text-align:left;color:var(--dc-text);background:var(--dc-ai-bg);border:1px solid var(--dc-ai-line);border-radius:999px;padding:7px 12px;min-height:36px;cursor:pointer}
.dc-ask-sugg:hover{border-color:var(--dc-ai)}
.dc-ask-sugg:focus-visible{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-ask-notice{margin:0}
.dc-ask-go{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px}
.dc-ask-ans{display:flex;flex-direction:column;gap:10px;padding:14px;border:1px solid var(--dc-ai-line);border-radius:var(--dc-r-lg);background:linear-gradient(180deg,var(--dc-ai-bg),var(--dc-surface) 120px);min-width:0}
.dc-ask-ans[data-state=failed],.dc-ask-ans[data-state=cancelled]{border-color:var(--dc-alert-line);background:linear-gradient(180deg,var(--dc-alert-bg),var(--dc-surface) 120px)}
.dc-ask-q{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border-radius:var(--dc-r-sm);background:var(--dc-surface);border:1px solid var(--dc-line)}
.dc-ask-ql{font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-muted)}
.dc-ask-q p{margin:0;color:var(--dc-text);font-size:var(--dc-fs-sm);font-weight:600;overflow-wrap:anywhere}
.dc-ask-st{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:var(--dc-fs-sm);font-weight:700;color:var(--dc-text)}
.dc-ask-st .dc-icon{color:var(--dc-ai)}
.dc-ask-ans[data-state=succeeded] .dc-ask-st .dc-icon{color:var(--dc-ok)}
.dc-ask-ans[data-state=failed] .dc-ask-st .dc-icon,.dc-ask-ans[data-state=cancelled] .dc-ask-st .dc-icon{color:var(--dc-alert)}
.dc-ask-st .dc-meta{font-weight:400}
.dc-ask-md{min-width:0;overflow-wrap:anywhere;color:var(--dc-body)}
.dc-ask-md :where(p,li){font-size:var(--dc-fs-sm);line-height:1.55}
.dc-ask-md :where(p){margin:0 0 8px}
.dc-ask-md :where(ul,ol){margin:0 0 8px;padding-left:20px}
.dc-ask-md :where(h1,h2,h3,h4){font-size:var(--dc-fs-md);line-height:1.3;color:var(--dc-text);margin:10px 0 4px}
.dc-ask-md :where(table,pre){display:block;max-width:100%;overflow-x:auto}
.dc-ask-disc{margin:0;font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-muted)}
.dc-ask-older{display:flex;flex-direction:column;gap:8px}
.dc-ask-oh{display:flex;align-items:center;justify-content:space-between;gap:8px}
.dc-ask-oh .dc-h3{margin:0}
.dc-ask-older ul{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.dc-ask-prev{border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-surface)}
.dc-ask-prev summary{display:flex;align-items:center;gap:8px;padding:9px 12px;cursor:pointer;min-height:40px;font-size:var(--dc-fs-sm);color:var(--dc-text)}
.dc-ask-prev summary .dc-icon{color:var(--dc-muted);flex:none}
.dc-ask-prev summary:focus-visible{outline:2px solid var(--dc-brand);outline-offset:-2px;border-radius:var(--dc-r-md)}
.dc-ask-pq{flex:1;min-width:0;overflow-wrap:anywhere}
.dc-ask-pb{display:flex;flex-direction:column;gap:8px;padding:0 12px 12px}
`
