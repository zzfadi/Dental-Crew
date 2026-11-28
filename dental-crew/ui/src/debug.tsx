// Debug view at #/debug (V0.4-SPEC section 6): owner only, read-only, scrubbed text from the backend.
// "Open debug chat" is the only chat this app opens.
import { useEffect, useRef, useState } from 'react'
import { useChatLauncher } from '@kirocrew/app-sdk'
import { toApiError } from './api'
import { Icon } from './icons'
import { Empty, ErrorCard, Loaded, Loading, SUPPORTED_BACKENDS, Status, TZ, errText, fmtShort, healthNotes, useApp, useLoad } from './shared'
import { Button, IconButton, PageTitle } from './ui'
import type * as T from './types'

const DEBUG_AGENT = 'dental-debug'
// Run cost fields arrive with 0.4.5; older records lack them, so every read is guarded.
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : null
const ms = (v: unknown) => { const n = num(v); return n === null ? '—' : n < 1000 ? `${Math.round(n)} ms` : `${(n / 1000).toFixed(1)} s` }
const chars = (v: unknown) => { const n = num(v); return n === null ? '—' : n.toLocaleString('en-US') }
const size = (v: unknown) => num(v) === null ? '—' : `${chars(v)} chars`
// The practice's clock, as the date beside it uses: the browser's own zone would put one cell in two time zones.
const t = (s: string | null | undefined) => (s ? new Date(s).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', timeZone: TZ }) : '—')

// One line of totals over the listed runs (not tiles): count, timing and size.
function CostLine({ runs }: { runs: T.DebugRun[] }) {
  const timed = runs.filter(r => num(r.timing?.total_ms) !== null)
  const sum = (f: (r: T.DebugRun) => unknown) => runs.reduce((a, r) => a + (num(f(r)) ?? 0), 0)
  const classes = new Map<string, number>()
  for (const r of runs) if (r.error_class) classes.set(r.error_class, (classes.get(r.error_class) ?? 0) + 1)
  const items: [string, string][] = [
    [runs.length === 1 ? 'run' : 'runs', String(runs.length)],
    ['timed', String(timed.length)],
    ['average total', timed.length ? ms(sum(r => r.timing?.total_ms) / timed.length) : '—'],
    ['average turn', timed.length ? ms(timed.reduce((a, r) => a + (num(r.timing?.turn_ms) ?? 0), 0) / timed.length) : '—'],
    ['sent chars', chars(sum(r => r.size?.message_chars))],
    ['reply chars', chars(sum(r => r.size?.result_chars))],
    ['errors', classes.size ? [...classes].map(([k, n]) => `${k} ${n}`).join(', ') : '0'],
  ]
  return <p className="dc-debug-cost" aria-label="Run cost summary">
    {items.map(([k, v], i) => <span key={k}>{i > 0 && <span className="dc-dot" aria-hidden="true">·</span>}<b className="dc-num">{v}</b> {k}</span>)}
  </p>
}

export function DebugView() {
  const { api, notify, mock, reboot, health } = useApp()
  const [busy, setBusy] = useState(false)
  const s = useLoad(() => api.debugRuns(), [])
  const [sel, setSel] = useState<string | null>(null)
  const load = async () => {
    setBusy(true)
    try { const r = await api.loadTestPractice(); notify(`Test practice loaded: ${r.patients} patients, ${r.images} images.`, 'success'); if (!mock) reboot(); else s.reload() }
    catch (e) { const x = toApiError(e); notify(x.code === 'conflict' ? 'The app already holds patients. The test practice loads only into an empty app.' : errText(x.code, x.message), 'error') }
    finally { setBusy(false) }
  }
  const notes = healthNotes(health)
  if (s.error?.code === 'owner_only' || s.error?.status === 403) return (
    <div className="dc-stack dc-debug">
      <PageTitle eyebrow="Owner only" title="Debug view" />
      <div className="dc-panel dc-error dc-errcard dc-debug-denied" role="alert">
        <div className="dc-errcard-h">
          <span className="dc-errcard-i"><Icon name="shield" size={18} /></span>
          <div className="dc-stack dc-errcard-b">
            <div className="dc-err-t">Only the Kiro Crew owner can open the debug view.</div>
            <p className="dc-meta">Open this page from the owner's dashboard. Nothing here changes data.</p>
            <code className="dc-code">{s.error.code}</code>
          </div>
        </div>
      </div>
    </div>
  )
  return (
    <div className="dc-stack dc-debug">
      <PageTitle eyebrow="Owner only · read-only" title="Debug view" sub="The last AI runs as the backend stored them, with private text removed."
        actions={<><Button icon="refresh" onClick={s.reload}>Refresh</Button><Button icon="users" busy={busy} onClick={load}>Load test practice</Button></>} />
      {(health && !health.ok) || notes.length > 0 ? <div className="dc-note dc-note-warn" role="status"><Icon name="alert" size={16} /><div className="dc-stack dc-debug-notes">
        {health && !health.ok && <span>Backend not fully ready: {health.degraded ?? 'the demo data is not loaded yet.'}</span>}
        {notes.map(x => <span key={x}>{x}</span>)}
      </div></div> : null}
      <ul className="dc-debug-facts">
        <li><Icon name="info" size={15} /><span>Supported agent backends: {SUPPORTED_BACKENDS}. On other backends model pins and tool limits may not apply.</span></li>
        <li><Icon name="users" size={15} /><span>Load test practice copies the fake practice from the test-data folder set in About into an empty app. Owner only. Synthetic data.</span></li>
      </ul>
      <Loaded s={s} rows={5}>{d => d.runs.length === 0
        ? <div className="dc-panel"><Empty icon="history" title="No runs yet." sub="Runs show here after someone presses an AI button." /></div>
        : <>
          <CostLine runs={d.runs} />
          <div className="dc-table-wrap dc-debug-wrap" tabIndex={0} role="region" aria-label="AI runs">
            <table className="dc-table dc-debug-table">
              <thead><tr><th scope="col">Run</th><th scope="col">Action</th><th scope="col">State</th><th scope="col">Runner</th><th scope="col">Agent</th><th scope="col">Model</th><th scope="col">Total</th><th scope="col">Created</th><th scope="col">Started</th><th scope="col">Finished</th><th scope="col">Error</th><th scope="col">Job</th></tr></thead>
              <tbody>{d.runs.map(r => <tr key={r.id} className={sel === r.id ? 'is-sel' : undefined}>
                <th scope="row"><button type="button" className="dc-linkbtn" aria-pressed={sel === r.id} aria-controls={sel === r.id ? 'dc-debug-detail' : undefined} onClick={() => setSel(sel === r.id ? null : r.id)}>{r.id}</button></th>
                <td>{r.action}</td>
                <td><Status s={r.state} label={r.state} /></td>
                <td>{r.runner ?? '—'}</td><td>{r.agent ?? '—'}</td><td>{r.model ?? '—'}</td>
                <td className="dc-num">{ms(r.timing?.total_ms)}</td>
                <td className="dc-time" title={r.created_at}>{fmtShort(r.created_at)} {t(r.created_at)}</td>
                <td className="dc-time" title={r.started_at ?? undefined}>{t(r.started_at)}</td>
                <td className="dc-time" title={r.finished_at ?? undefined}>{t(r.finished_at)}</td>
                <td>{r.error ? <span className="dc-debug-err" title={errText(r.error.code, r.error.message)}>{r.error.code}{r.error_class ? ` (${r.error_class})` : ''}</span> : '—'}</td>
                <td>{r.job_status ?? '—'}</td>
              </tr>)}</tbody>
            </table>
          </div>
        </>}</Loaded>
      {sel && <RunDetail key={sel} id={sel} close={() => setSel(null)} />}
    </div>
  )
}

function RunDetail({ id, close }: { id: string; close: () => void }) {
  const { api } = useApp()
  const { openChat } = useChatLauncher()
  const s = useLoad(() => api.debugRun(id), [id])
  const ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest' }) }, [s.data])
  if (s.error) return <ErrorCard e={s.error} retry={s.reload} />
  if (!s.data) return <Loading rows={3} />
  const { run, reply, prompt } = s.data
  return (
    <section ref={ref} id="dc-debug-detail" className="dc-panel dc-debug-detail" aria-labelledby="dc-debug-detail-h">
      <header className="dc-panel-h">
        <div className="dc-panel-t"><span className="dc-panel-i"><Icon name="bug" size={17} /></span>
          <div><h2 className="dc-h2" id="dc-debug-detail-h">Run <span className="dc-num">{run.id}</span></h2>
            <p className="dc-panel-sub">{run.action} · {run.state}{run.repaired ? ' · repaired' : ''}</p></div></div>
        <div className="dc-panel-a"><IconButton icon="x" label="Close run detail" size="sm" onClick={close} /></div>
      </header>
      {run.error && <div className="dc-inline-err" role="note"><Icon name="alert" size={15} /><span>{errText(run.error.code, run.error.message)}</span> <code className="dc-code">{run.error.code}</code></div>}
      <dl className="dc-debug-dl">
        <div><dt>Agent</dt><dd>{run.agent ?? '—'}</dd></div>
        <div><dt>Model</dt><dd>{run.model ?? '—'}</dd></div>
        <div><dt>Queued</dt><dd className="dc-num">{ms(run.timing?.queued_ms)}</dd></div>
        <div><dt>Turn</dt><dd className="dc-num">{ms(run.timing?.turn_ms)}</dd></div>
        <div><dt>Save</dt><dd className="dc-num">{ms(run.timing?.save_ms)}</dd></div>
        <div><dt>Total</dt><dd className="dc-num">{ms(run.timing?.total_ms)}</dd></div>
        <div><dt>Sent</dt><dd className="dc-num">{size(run.size?.message_chars)}</dd></div>
        <div><dt>Reply</dt><dd className="dc-num">{size(run.size?.result_chars)}</dd></div>
        {run.error_class && <div><dt>Error class</dt><dd>{run.error_class}</dd></div>}
      </dl>
      <div className="dc-debug-io">
        <div className="dc-debug-io-c"><h3 className="dc-h3">Prompt</h3><pre className="dc-pre dc-debug-pre" tabIndex={0} aria-label="Prompt">{prompt ?? '(none stored)'}</pre></div>
        <div className="dc-debug-io-c"><h3 className="dc-h3">Reply</h3><pre className="dc-pre dc-debug-pre" tabIndex={0} aria-label="Reply">{reply ?? '(none stored)'}</pre></div>
      </div>
      <div className="dc-actions">
        <Button variant="primary" icon="message" onClick={() => openChat({ agent: DEBUG_AGENT, message: `Look at run ${run.id}`, autoSend: false })}>Open debug chat</Button>
        <span className="dc-meta">Opens a chat with the dental-debug agent. You press send.</span>
      </div>
    </section>
  )
}

export const css = `
.dc-debug-facts{display:flex;flex-direction:column;gap:6px;font-size:var(--dc-fs-sm);color:var(--dc-muted)}
.dc-debug-facts li{display:flex;gap:8px;align-items:flex-start}
.dc-debug-facts .dc-icon{margin-top:3px;flex:none}
.dc-debug-notes{gap:4px}
.dc-debug-cost{display:block;font-size:var(--dc-fs-sm);color:var(--dc-muted);line-height:1.7}
.dc-debug-cost b{color:var(--dc-text)}
.dc-debug-table td,.dc-debug-table th{white-space:nowrap}
.dc-debug-table tbody th{font-weight:400;background:none}
.dc-debug-table tbody tr.is-sel>*{background:color-mix(in oklab,var(--dc-brand-soft) 70%,var(--dc-surface))}
.dc-debug-table .dc-linkbtn{font-weight:700;min-height:32px}
.dc-debug-err{color:var(--dc-alert);font-weight:600}
.dc-debug-dl{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:10px 16px;margin:0}
.dc-debug-dl div{display:flex;flex-direction:column;gap:2px;min-width:0}
.dc-debug-dl dt{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-debug-dl dd{margin:0;color:var(--dc-text);overflow-wrap:anywhere}
.dc-debug-io{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:14px}
.dc-debug-io-c{display:flex;flex-direction:column;gap:6px;min-width:0}
.dc-debug-pre{margin:0;padding:12px;border-radius:var(--dc-r-md);background:var(--dc-sunk);border:1px solid var(--dc-line);font-family:var(--dc-num);font-size:var(--dc-fs-xs);line-height:1.55;max-height:360px;overflow:auto}
`
