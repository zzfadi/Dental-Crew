import { useState } from 'react'
import { useChatLauncher } from '@kirocrew/app-sdk'
import { cases, samples, toothLabel, DISCLAIMER, type Result } from './data'
import { CSS } from './styles'

const AGENT = 'dental-analyst'

function Case({ r, onRun }: { r: Result; onRun: (p: string) => void }) {
  const name = r.image_path.split('/').pop()
  return (
    <article className="dc-card">
      <header className="dc-row">
        <h3 className="dc-title">{name}</h3>
        <span className="dc-chip">{r.image_type}</span>
      </header>
      <div className="dc-path">{r.image_path}</div>
      <ul className="dc-list">
        {r.findings.map((f, i) => (
          <li key={i}>
            <span className="dc-tooth">{toothLabel(f)}</span>{' '}
            <span className={`dc-conf dc-${f.confidence}`}>{f.confidence}</span>
            <div>{f.finding}</div>
          </li>
        ))}
      </ul>
      {r.follow_ups.length > 0 && (
        <>
          <div className="dc-label">Follow-ups</div>
          <ul className="dc-plain">{r.follow_ups.map((s, i) => <li key={i}>{s}</li>)}</ul>
        </>
      )}
      <button className="dc-btn" onClick={() => onRun(r.image_path)}>Run analysis again</button>
      <p className="dc-warn">{DISCLAIMER}</p>
    </article>
  )
}

function Clinical({ onRun }: { onRun: (p: string) => void }) {
  const [path, setPath] = useState(cases[0]?.image_path ?? '')
  const [q, setQ] = useState('all')
  const shown = cases.filter(c => q === 'all' || c.image_type === q)
  const types = ['all', ...new Set(cases.map(c => c.image_type))]
  return (
    <>
      <p className="dc-warn">{DISCLAIMER} Findings are for the dentist to check.</p>
      <p className="dc-warn">Demo only. Not FDA-cleared. Not for clinical decisions.</p>
      <div className="dc-card">
        <div className="dc-label">Run analysis</div>
        <select className="dc-input" aria-label="Image to analyze" value={path} onChange={e => setPath(e.target.value)}>
          {cases.map(c => <option key={c.image_path} value={c.image_path}>{c.image_path.split('/').pop()}</option>)}
        </select>
        <button className="dc-btn dc-primary" onClick={() => onRun(path)}>Start chat with analyst</button>
        <div className="dc-muted">Opens a new chat with a draft message. You press send.</div>
      </div>
      <div className="dc-pills" role="group" aria-label="Filter by type">
        {types.map(t => <button key={t} className={`dc-pill${q === t ? ' on' : ''}`} onClick={() => setQ(t)}>{t}</button>)}
      </div>
      <div className="dc-muted">{shown.length} case(s)</div>
      {shown.map(r => <Case key={r.image_path} r={r} onRun={onRun} />)}
    </>
  )
}

function Halloween() {
  return (
    <div className="dc-hw">
      <p className="dc-muted">Just for fun. Not dental advice. Not clinical output.</p>
      {samples.length === 0 && <p>No samples yet.</p>}
      {samples.map(s => (
        <article key={s.id} className="dc-card dc-hwcard">
          <h3 className="dc-title">{s.title}</h3>
          {s.svg && <img className="dc-img" alt={s.title} src={`data:image/svg+xml;utf8,${encodeURIComponent(s.svg)}`} />}
          {s.fields.map(f => (
            <div key={f.label}>
              <div className="dc-label">{f.label}</div>
              <div className="dc-pre">{f.text}</div>
            </div>
          ))}
        </article>
      ))}
    </div>
  )
}

export default function DentalPage() {
  const { openChat } = useChatLauncher()
  const [tab, setTab] = useState<'clinical' | 'halloween'>('clinical')
  const run = (p: string) =>
    openChat({
      agent: AGENT,
      autoSend: false,
      memoryMode: 'incognito',
      message: `Analyze this dental image with the dental-image-analysis skill: ${p}\nReturn the contract JSON and a short summary.`,
    })
  return (
    <div className={`dc-root${tab === 'halloween' ? ' is-hw' : ''}`}>
      <style>{CSS}</style>
      <h2 className="dc-h">Dental Crew</h2>
      <div className="dc-tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'clinical'} className={tab === 'clinical' ? 'on' : ''} onClick={() => setTab('clinical')}>Cases</button>
        <button role="tab" aria-selected={tab === 'halloween'} className={tab === 'halloween' ? 'on' : ''} onClick={() => setTab('halloween')}>Halloween corner</button>
      </div>
      {tab === 'clinical' ? <Clinical onRun={run} /> : <Halloween />}
    </div>
  )
}
