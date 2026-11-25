// Debug view at #/debug (V0.4-SPEC section 6): owner only, read-only, scrubbed text from the backend.
// "Open debug chat" is the only chat this app opens.
import { useState } from 'react'
import { useChatLauncher } from '@kirocrew/app-sdk'
import { Btn, Card } from '@kirocrew/app-sdk/ui'
import { ErrorCard, FactLine, Loaded, Loading, errText, useApp, useLoad } from './shared'
import { toApiError } from './api'
import type * as T from './types'

const DEBUG_AGENT = 'dental-debug'
const t = (s: string | null | undefined) => (s ? new Date(s).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit' }) : '—')

export function DebugView() {
  const { api, notify, mock } = useApp()
  const [busy, setBusy] = useState(false)
  const load = async () => {
    setBusy(true)
    try { const r = await api.loadTestPractice(); notify(`Test practice loaded: ${r.patients} patients, ${r.images} images.`, 'success'); if (!mock) setTimeout(() => window.location.reload(), 600); else s.reload() }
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
    <div className="dc-row-wrap"><Btn onClick={s.reload}>Refresh</Btn><Btn disabled={busy} onClick={load}>Load test practice</Btn></div>
    <p className="dc-meta">Load test practice: copies the fake practice from the test-data folder set in About into an empty app. Owner only. Synthetic data.</p>
    <Loaded s={s} rows={5}>{d => d.runs.length === 0 ? <p className="dc-muted">No runs yet.</p> :
      <div className="dc-table-wrap" tabIndex={0} role="region" aria-label="AI runs">
        <table className="dc-table dc-debug-table">
          <thead><tr><th>Run</th><th>Action</th><th>State</th><th>Runner</th><th>Model</th><th>Created</th><th>Started</th><th>Finished</th><th>Error</th><th>Job</th></tr></thead>
          <tbody>{d.runs.map(r => <tr key={r.id} className={sel === r.id ? 'on' : ''}>
            <td><button className="dc-linkbtn" aria-pressed={sel === r.id} onClick={() => setSel(sel === r.id ? null : r.id)}>{r.id}</button></td>
            <td>{r.action}</td><td>{r.state}</td><td>{r.runner ?? '—'}</td><td>{r.model ?? '—'}</td>
            <td>{t(r.created_at)}</td><td>{t(r.started_at)}</td><td>{t(r.finished_at)}</td>
            <td>{r.error ? <span title={errText(r.error.code, r.error.message)}>{r.error.code}</span> : '—'}</td><td>{r.job_status ?? '—'}</td>
          </tr>)}</tbody>
        </table>
      </div>}</Loaded>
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
