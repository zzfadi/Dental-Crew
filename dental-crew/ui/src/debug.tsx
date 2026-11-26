// Debug view at #/debug (V0.4-SPEC section 6): owner only, read-only, scrubbed text from the backend.
// "Open debug chat" is the only chat this app opens.
import { useState } from 'react'
import { useChatLauncher } from '@kirocrew/app-sdk'
import { Btn, Card } from '@kirocrew/app-sdk/ui'
import { ErrorCard, FactLine, Loaded, Loading, SUPPORTED_BACKENDS, errText, healthNotes, useApp, useLoad } from './shared'
import { toApiError } from './api'
import type * as T from './types'

const DEBUG_AGENT = 'dental-debug'
// Run cost fields arrive with 0.4.5; older records lack them, so every read is guarded.
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : null
const ms = (v: unknown) => { const n = num(v); return n === null ? '—' : n < 1000 ? `${Math.round(n)} ms` : `${(n / 1000).toFixed(1)} s` }
const chars = (v: unknown) => { const n = num(v); return n === null ? '—' : n.toLocaleString('en-US') }
function CostStrip({ runs }: { runs: T.DebugRun[] }) {
  const timed = runs.filter(r => num(r.timing?.total_ms) !== null)
  const sum = (f: (r: T.DebugRun) => unknown) => runs.reduce((a, r) => a + (num(f(r)) ?? 0), 0)
  const classes = new Map<string, number>()
  for (const r of runs) if (r.error_class) classes.set(r.error_class, (classes.get(r.error_class) ?? 0) + 1)
  const items: [string, string][] = [
    ['Runs', String(runs.length)],
    ['Timed', String(timed.length)],
    ['Avg total', timed.length ? ms(sum(r => r.timing?.total_ms) / timed.length) : '—'],
    ['Avg turn', timed.length ? ms(timed.reduce((a, r) => a + (num(r.timing?.turn_ms) ?? 0), 0) / timed.length) : '—'],
    ['Sent chars', chars(sum(r => r.size?.message_chars))],
    ['Reply chars', chars(sum(r => r.size?.result_chars))],
    ['Errors', classes.size ? [...classes].map(([k, n]) => `${k} ${n}`).join(', ') : '0'],
  ]
  return <div className="dc-row-wrap dc-cost-strip" role="group" aria-label="Run cost summary">
    {items.map(([k, v]) => <span key={k} className="dc-pill"><span className="dc-meta">{k}</span> <strong>{v}</strong></span>)}
  </div>
}
const t = (s: string | null | undefined) => (s ? new Date(s).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' }) : '—')

export function DebugView() {
  const { api, notify, mock, reboot, health } = useApp()
  const [busy, setBusy] = useState(false)
  const load = async () => {
    setBusy(true)
    try { const r = await api.loadTestPractice(); notify(`Test practice loaded: ${r.patients} patients, ${r.images} images.`, 'success'); if (!mock) reboot(); else s.reload() }
    catch (e) { const x = toApiError(e); notify(x.code === 'conflict' ? 'The app already holds patients. The test practice loads only into an empty app.' : errText(x.code, x.message), 'error') }
    finally { setBusy(false) }
  }
  const s = useLoad(() => api.debugRuns(), [])
  const [sel, setSel] = useState<string | null>(null)
  if (s.error?.code === 'owner_only' || s.error?.status === 403) return <div className="dc-stack dc-debug">
    <FactLine />
    <Card className="dc-card dc-error dc-debug-denied" role="alert">
      <div className="dc-err-t">Only the Kiro Crew owner can open the debug view.</div>
      <p className="dc-meta">Open this page from the owner's dashboard. Nothing here changes data.</p>
      <code className="dc-code">{s.error.code}</code>
    </Card>
  </div>
  return <div className="dc-stack dc-debug">
    <FactLine />
    <p className="dc-meta">Read-only. Shows the last AI runs as the backend stored them, with private text removed.</p>
    {health && !health.ok && <p className="dc-inline-err" role="status">Backend not fully ready: {health.degraded ?? 'the demo data is not loaded yet.'}</p>}
    {healthNotes(health).map(x => <p key={x} className="dc-inline-err" role="status">{x}</p>)}
    <p className="dc-meta">Supported agent backends: {SUPPORTED_BACKENDS}. On other backends model pins and tool limits may not apply.</p>
    <div className="dc-row-wrap"><Btn onClick={s.reload}>Refresh</Btn><Btn busy={busy} onClick={load}>Load test practice</Btn></div>
    <p className="dc-meta">Load test practice: copies the fake practice from the test-data folder set in About into an empty app. Owner only. Synthetic data.</p>
    <Loaded s={s} rows={5}>{d => d.runs.length === 0 ? <p className="dc-muted">No runs yet.</p> : <>
      <CostStrip runs={d.runs} />
      <div className="dc-table-wrap" tabIndex={0} role="region" aria-label="AI runs">
        <table className="dc-table dc-debug-table">
          <thead><tr><th>Run</th><th>Action</th><th>State</th><th>Runner</th><th>Agent</th><th>Model</th><th>Total</th><th>Created</th><th>Started</th><th>Finished</th><th>Error</th><th>Job</th></tr></thead>
          <tbody>{d.runs.map(r => <tr key={r.id} className={sel === r.id ? 'on' : ''}>
            <td><button className="dc-linkbtn" aria-pressed={sel === r.id} onClick={() => setSel(sel === r.id ? null : r.id)}>{r.id}</button></td>
            <td>{r.action}</td><td>{r.state}</td><td>{r.runner ?? '—'}</td><td>{r.agent ?? '—'}</td><td>{r.model ?? '—'}</td><td>{ms(r.timing?.total_ms)}</td>
            <td>{t(r.created_at)}</td><td>{t(r.started_at)}</td><td>{t(r.finished_at)}</td>
            <td>{r.error ? <span title={errText(r.error.code, r.error.message)}>{r.error.code}{r.error_class ? ` (${r.error_class})` : ''}</span> : '—'}</td><td>{r.job_status ?? '—'}</td>
          </tr>)}</tbody>
        </table>
      </div></>}</Loaded>
    {sel && <RunDetail id={sel} />}
  </div>
}

function RunDetail({ id }: { id: string }) {
  const { api } = useApp()
  const { openChat } = useChatLauncher()
  const s = useLoad(() => api.debugRun(id), [id])
  if (s.error) return <ErrorCard e={s.error} retry={s.reload} />
  if (!s.data) return <Loading rows={3} />
  const { run, reply, prompt } = s.data as { run: T.DebugRun; reply: string | null; prompt: string | null }
  return <Card className="dc-card dc-debug-detail">
    <h3 className="dc-h3">Run {run.id}</h3>
    {run.error && <p className="dc-inline-err">{errText(run.error.code, run.error.message)} <code className="dc-code">{run.error.code}</code></p>}
    <p className="dc-meta dc-run-cost">Agent {run.agent ?? '—'} · model {run.model ?? '—'} · queued {ms(run.timing?.queued_ms)} · turn {ms(run.timing?.turn_ms)} · save {ms(run.timing?.save_ms)} · total {ms(run.timing?.total_ms)} · sent {chars(run.size?.message_chars)} chars · reply {chars(run.size?.result_chars)} chars{run.repaired ? ' · repaired' : ''}{run.error_class ? ` · error class ${run.error_class}` : ''}</p>
    <div className="dc-label">Prompt</div>
    <pre className="dc-pre" tabIndex={0}>{prompt ?? '(none stored)'}</pre>
    <div className="dc-label">Reply</div>
    <pre className="dc-pre" tabIndex={0}>{reply ?? '(none stored)'}</pre>
    <div className="dc-actions">
      <Btn primary onClick={() => openChat({ agent: DEBUG_AGENT, message: `Look at run ${run.id}`, autoSend: false })}>Open debug chat</Btn>
    </div>
    <p className="dc-meta">Opens a chat with the dental-debug agent. You press send.</p>
  </Card>
}
