// Ask Kiro (V0.4-SPEC section 5, action "ask"): the question runs in the page as a run, and the answer
// comes back in run.output.text. No chat opens. The run lives in the app run store, so it survives screens.
import { useEffect, useState } from 'react'
import { Btn, Card, Input, MarkdownRenderer } from '@kirocrew/app-sdk/ui'
import { toApiError, type ApiError } from './api'
import { DISCLAIMER, ErrText, FactLine, NOTICE, STATE_TEXT, Status, errText, isLive, matchRun, plainPaths, useApp } from './shared'
import type * as T from './types'

const CHART_Q = ['Summarize this chart in plain words', 'What changed since the last visit?', 'Which teeth need a closer look?']
const QUESTIONS: Record<string, string[]> = {
  chart: CHART_Q,
  imaging: ['Summarize this chart in plain words', 'Which teeth need a closer look?', 'What should the dentist look at next?'],
  plans: ['Explain this plan in plain words for the patient', 'What should be done first, and why?', 'What questions might the patient ask?'],
}
// shortcut: 500 characters, as the AI read question box; follow the backend's question_ok limit if it differs.
const MAX_Q = 500

export function AskKiro({ screen }: { screen: string }) {
  const { api, user, focus, runs } = useApp()
  const pid = focus.patient_id
  const [q, setQ] = useState('')
  const [err, setErr] = useState<ApiError | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { setErr(null) }, [pid])
  const run = pid ? runs.list.find(r => matchRun(r, 'ask', { patient_id: pid }) && !runs.dismissed.has(r.id)) ?? null : null

  const send = async () => {
    if (!pid || !q.trim()) return
    setErr(null); setBusy(true)
    try { runs.put((await api.startRun({ user_id: user.id, action: 'ask', patient_id: pid, question: q.trim(), provider_notice_ack: true })).run); setQ('') }
    catch (e) { const x = toApiError(e); if (x.code === 'run_in_progress') runs.refresh(); setErr(x) }
    finally { setBusy(false) }
  }

  return <div className="dc-asst-b dc-ask">
    <FactLine compact />
    <div className="dc-meta">{pid ? `Patient ${pid} (synthetic)` : 'No patient open'}{focus.image_id ? ` · ${focus.image_id}` : ''}</div>
    {!pid ? <p className="dc-ask-none">Open a patient chart first. Kiro answers about that patient.</p> : <>
      <div className="dc-label">Try asking</div>
      {(QUESTIONS[screen] ?? CHART_Q).map(x => <button key={x} className="dc-sugg" onClick={() => setQ(x)}>{x}</button>)}
      <Card className="dc-card dc-notice-card"><span aria-hidden="true">ⓘ</span> {NOTICE}</Card>
      <Input aria-label="Your question" placeholder="Ask about this patient" value={q} maxLength={MAX_Q} onChange={e => setQ(e.target.value)} />
      <Btn primary disabled={!q.trim()} busy={busy || (!!run && isLive(run))} onClick={send}>Ask Kiro</Btn>
      {!q.trim() && <div className="dc-meta dc-ask-hint">Type a question first.</div>}
      <div className="dc-meta">Kiro answers here. Your question and this chart's fields go to the model provider.</div>
      {err && <ErrText e={err} />}
      {run && <AskAnswer run={run} close={() => runs.dismiss(run.id)} />}
    </>}
  </div>
}

function AskAnswer({ run, close }: { run: T.Run; close: () => void }) {
  const text = run.output && run.output.kind === 'answer' && 'text' in run.output ? run.output.text : null
  return <Card className="dc-card dc-answer" aria-live="polite" data-run={run.id} data-state={run.state}>
    {run.question && <div className="dc-ask-q"><span className="dc-meta">You asked</span> {run.question}</div>}
    <Status s={run.state === 'succeeded' ? 'accepted' : run.state === 'failed' || run.state === 'cancelled' ? 'rejected' : 'draft'} label={STATE_TEXT[run.state]} />
    {isLive(run) && <div className="dc-progress"><span /></div>}
    {text !== null && <div className="dc-ask-a"><MarkdownRenderer readOnlyCode content={plainPaths(text)} /></div>}
    {text !== null && <div className="dc-meta">{DISCLAIMER}</div>}
    {run.state === 'failed' && <div className="dc-inline-err" role="alert">{errText(run.error?.code, run.error?.message)} <code className="dc-code">{run.error?.code}</code></div>}
    {!isLive(run) && <Btn onClick={close}>Clear</Btn>}
  </Card>
}
