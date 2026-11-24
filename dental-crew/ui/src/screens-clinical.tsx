// Clinical screens: Patient chart, Imaging, Claims, Messages. No Halloween content here.
import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Btn, Card, InfoTip, Input, MarkdownRenderer, SegmentedControl, StatCard, Toggle } from '@kirocrew/app-sdk/ui'
import { toApiError } from './api'
import { plainPaths, Credit, DISCLAIMER, Decide, Empty, UnsetNote, cleanPacket, safeHref, viewLabel, FactLine, Loaded, Loading, RunFlow, Status, Tooth, fmtDate, fmtTime, nameOf, toothLabel, useApp, useLoad } from './shared'
import { Plan } from './screens-front'
import type * as T from './types'

// Universal 1-16 upper (patient's right on the viewer's left), 32-17 lower.
const UPPER = Array.from({ length: 16 }, (_, i) => i + 1)
const LOWER = Array.from({ length: 16 }, (_, i) => 32 - i)
const U2F: Record<number, string> = {}
UPPER.forEach((u, i) => { U2F[u] = i < 8 ? `1${8 - i}` : `2${i - 7}` })
LOWER.forEach((u, i) => { U2F[u] = i < 8 ? `4${8 - i}` : `3${i - 7}` })

export function ToothChart({ conditions, drafts, selected, onSelect }: { conditions: T.Condition[]; drafts: Set<string>; selected: number | null; onSelect: (u: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const [quad, setQuad] = useState(0)
  const status = (u: number) => conditions.find(c => c.tooth_universal === String(u))
  const key = (e: KeyboardEvent, u: number) => {
    const row = u <= 16 ? UPPER : LOWER, i = row.indexOf(u)
    const next = e.key === 'ArrowRight' ? row[i + 1] : e.key === 'ArrowLeft' ? row[i - 1] : e.key === 'ArrowDown' && u <= 16 ? LOWER[i] : e.key === 'ArrowUp' && u > 16 ? UPPER[i] : undefined
    if (next) { e.preventDefault(); ref.current?.querySelector<HTMLButtonElement>(`[data-u="${next}"]`)?.focus() }
  }
  const cell = (u: number) => {
    const c = status(u), st = c?.status ?? 'healthy'
    return (
      <button key={u} role="gridcell" data-u={u} tabIndex={selected === u || (selected === null && u === 1) ? 0 : -1}
        className={`dc-t dc-t-${st}${drafts.has(String(u)) ? ' dc-t-draft' : ''}${selected === u ? ' dc-t-sel' : ''}`}
        aria-label={`Tooth ${u}, FDI ${U2F[u]}, ${st}${c ? `: ${c.label}` : ''}${drafts.has(String(u)) ? ', AI draft finding' : ''}`}
        onKeyDown={e => key(e, u)} onClick={() => onSelect(u)}>
        <span className="dc-t-u">{u}</span><span className="dc-t-f">{U2F[u]}</span><span className="dc-t-g" aria-hidden="true">{{ healthy: '○', watch: '◐', treat: '◆', done: '●' }[st]}</span>
      </button>
    )
  }
  const halves = [UPPER.slice(0, 8), UPPER.slice(8), LOWER.slice(8), LOWER.slice(0, 8)]
  return (
    <div className="dc-chart">
      <div className="dc-narrow-only dc-row-scroll"><SegmentedControl ariaLabel="Arch quarter" segments={['Upper right', 'Upper left', 'Lower left', 'Lower right'].map((l, i) => ({ key: String(i), label: l }))} value={String(quad)} onChange={v => setQuad(Number(v))} /></div>
      <div className="dc-rl" aria-hidden="true"><span>R</span><span>L</span></div>
      <div ref={ref} role="grid" aria-label="Tooth chart, Universal numbers with FDI below" className="dc-grid">
        <div role="row" className="dc-arch dc-wide-flex">{UPPER.slice(0, 8).map(cell)}<span className="dc-mid" />{UPPER.slice(8).map(cell)}</div>
        <div role="row" className="dc-arch dc-wide-flex">{LOWER.slice(0, 8).map(cell)}<span className="dc-mid" />{LOWER.slice(8).map(cell)}</div>
        <div role="row" className="dc-arch dc-narrow-flex">{halves[quad].map(cell)}</div>
      </div>
      <div className="dc-legend"><Status s="healthy" /><Status s="watch" /><Status s="treat" /><Status s="done" /><span className="dc-leg-draft">dashed ring = AI draft</span></div>
    </div>
  )
}

type Tab = 'chart' | 'perio' | 'notes' | 'images' | 'plan'
export function Chart({ pid, tab = 'chart' }: { pid: string; tab?: Tab }) {
  const { api, go, user, notify, setFocus, people } = useApp()
  const s = useLoad(() => api.patient(pid), [pid])
  const [sel, setSel] = useState<number | null>(null)
  const [showRej, setShowRej] = useState(false)
  const [nt, setNt] = useState({ title: '', text: '' })
  const [drafts, setDrafts] = useState<Set<string>>(new Set())
  useEffect(() => { setFocus({ patient_id: pid, image_id: null }) }, [pid, setFocus])
  useEffect(() => {
    if (!s.data) return
    Promise.all(s.data.images.map(i => api.image(i.image.id))).then(ds => setDrafts(new Set(ds.flatMap(d => d.findings.filter(f => f.state === 'draft' && f.tooth_universal).map(f => f.tooth_universal!)))), () => undefined)
  }, [s.data, api])
  const p = s.data?.patient
  return (
    <>
      {p && p.medical_alerts.length > 0 && <div className="dc-alerts" role="alert">{p.medical_alerts.map(a => <span key={a.text}>⚠ {a.text}</span>)}</div>}
      <Loaded s={s} rows={8}>{d => {
        const pt = d.patient
        const next = d.appointments.filter(a => a.start >= '2026-11-23' && !['done', 'cancelled'].includes(a.status)).sort((a, b) => a.start.localeCompare(b.start))[0]
        return <>
          <div className="dc-toolbar">
            <div><h2 className="dc-h2">{pt.first_name} {pt.last_name} <span className="dc-meta">· {pt.age} · {pt.id} (synthetic)</span></h2>
              <div className="dc-meta">{next ? `Next: ${fmtDate(next.start)} ${fmtTime(next.start)} · ${next.kind}` : 'No visit booked'} · {pt.insurance?.carrier}</div></div>
          </div>
          <div className="dc-tabs-scroll dc-row-scroll"><SegmentedControl ariaLabel="Chart sections" segments={[{ key: 'chart', label: 'Chart' }, { key: 'perio', label: 'Perio' }, { key: 'notes', label: 'Notes', count: pt.notes.filter(n => n.state !== 'rejected').length }, { key: 'images', label: 'Images', count: d.images.length }, { key: 'plan', label: 'Plan' }]} value={tab} onChange={v => go(`#/patients/${pid}/${v}`)} /></div>
          {tab === 'chart' && <div className="dc-split">
            <Card className="dc-card dc-chart-card"><ToothChart conditions={pt.conditions} drafts={drafts} selected={sel} onSelect={setSel} /></Card>
            <Card className="dc-card">
              <h3 className="dc-h3">{sel ? `Selected: #${sel} (FDI ${U2F[sel]})` : 'Conditions'}</h3>
              {sel && (() => { const c = pt.conditions.find(x => x.tooth_universal === String(sel)); return c ? <p><Status s={c.status} /> {c.label} <span className="dc-meta">[{c.source.replace('_', ' ')}]</span></p> : <p className="dc-muted">Nothing charted on this tooth.</p> })()}
              <ul className="dc-conds">{pt.conditions.map((c, i) => <li key={i}><Tooth t={c} /> <Status s={c.status} /> {c.label} <span className="dc-meta">{c.source === 'ai_accepted' ? 'AI ✓ dentist' : c.source === 'ai_draft' ? 'AI draft' : c.source}</span></li>)}</ul>
              {pt.conditions.length === 0 && <p className="dc-muted">No conditions charted.</p>}
            </Card>
          </div>}
          {tab === 'perio' && (pt.perio_chart ? <Perio pc={pt.perio_chart} people={people} /> : <Empty icon="📏" title="No perio chart yet." />)}
          {tab === 'notes' && <div className="dc-stack">
            <Card className="dc-card">
              <h3 className="dc-h3">Add a note</h3>
              <Input aria-label="Note title" placeholder="Title" value={nt.title} onChange={e => setNt({ ...nt, title: e.target.value })} />
              <Input aria-label="Note text" placeholder="What happened?" value={nt.text} onChange={e => setNt({ ...nt, text: e.target.value })} />
              <div className="dc-actions"><Btn primary disabled={!nt.title || !nt.text} onClick={async () => {
                try { await api.addNote(pid, { user_id: user.id, kind: ['front_desk', 'office_manager'].includes(user.role) ? 'admin' : 'clinical', ...nt }); setNt({ title: '', text: '' }); notify('Note saved', 'success'); s.reload() } catch (e) { notify(toApiError(e).message, 'error') }
              }}>Save note</Btn></div>
            </Card>
            {d.images[0]?.current_analysis_id && <RunFlow action="draft_note" label="Draft a chart note from the AI read" body={{ patient_id: pid, image_id: d.images[0].image.id }} sends={[`AI read of ${d.images[0].image.id} (result JSON)`]} askText={`Draft a short chart note from the AI read of ${d.images[0].image.id}.`} onDone={() => s.reload()} />}
            <Toggle checked={showRej} onChange={setShowRej} label="Show rejected" />
            {pt.notes.filter(n => showRej || n.state !== 'rejected').map(n => (
              <Card key={n.id} className={`dc-card${n.state === 'draft' ? ' dc-draft' : ''}`}>
                <div className="dc-row-wrap"><strong>{n.title}</strong><span className="dc-chip">{n.kind}</span>{n.state === 'draft' && <Status s="draft" label="Draft · AI" />}{n.state === 'rejected' && <Status s="rejected" />}<span className="dc-meta">{fmtDate(n.date)} · {nameOf(people, n.author_id) || 'Kiro'}</span></div>
                {n.state === 'draft' && <FactLine compact />}
                {n.text ? <MarkdownRenderer content={plainPaths(n.text)} /> : <div className="dc-meta">File: <code>{n.path}</code></div>}
                {n.state === 'draft' && <Decide who={['dentist', 'hygienist']} wait="Waiting for the dentist or hygienist"
                  onAccept={async () => { try { await api.acceptNote(n.id, user.id); notify('Note accepted', 'success'); s.reload() } catch (e) { notify(toApiError(e).message, 'error') } }}
                  onReject={async () => { try { await api.rejectNote(n.id, user.id); s.reload() } catch (e) { notify(toApiError(e).message, 'error') } }} />}
              </Card>
            ))}
            {pt.notes.length === 0 && <Empty icon="📝" title="No notes yet." />}
            {(d.files ?? []).length > 0 && <Card className="dc-card"><h3 className="dc-h3">Synthetic files on record</h3>
              <ul className="dc-plain">{d.files!.map(f => <li key={f.path}><code>{f.path.split('/').pop()}</code> <span className="dc-meta">{f.type} · {f.labels.replace(/; patient: P-\d{3}$/, '')}</span></li>)}</ul></Card>}
          </div>}
          {tab === 'images' && (d.images.length === 0 ? <Empty icon="🩻" title="No images for this patient yet." /> : <div className="dc-thumbs">
            {d.images.map(i => <Thumb key={i.image.id} img={i.image} drafts={i.findings_draft} onOpen={() => go(`#/imaging/${i.image.id}`)} />)}
          </div>)}
          {tab === 'plan' && <Plan pid={pid} />}
        </>
      }}</Loaded>
    </>
  )
}

function Perio({ pc, people }: { pc: NonNullable<T.Patient['perio_chart']>; people: T.Person[] }) {
  const sites = ['MB', 'B', 'DB', 'ML', 'L', 'DL']
  const all = pc.rows.flatMap(r => sites.map(x => r.probing_depth_mm[x]))
  const bop = pc.rows.reduce((n, r) => n + r.bleeding_on_probing.length, 0)
  return <div className="dc-stack">
    <div className="dc-stats"><StatCard label="Sites 5 mm or more" value={all.filter(v => v >= 5).length} /><StatCard label="Bleeding" value={`${Math.round(100 * bop / all.length)}%`} /><StatCard label="Exam" value={fmtDate(pc.exam_date)} /></div>
    <div className="dc-meta">Charted by {nameOf(people, pc.examiner_id)}</div>
    <div className="dc-scroll-x" tabIndex={0} aria-label="Perio table, scrolls sideways">
      <table className="dc-perio"><thead><tr><th>Tooth</th>{sites.map(x => <th key={x}>{x}</th>)}<th>Recession</th><th>Mobility</th></tr></thead>
        <tbody>{pc.rows.map(r => <tr key={r.tooth}><th><Tooth t={r} /></th>{sites.map(x => { const v = r.probing_depth_mm[x]; return <td key={x} className={v >= 5 ? 'dc-pd-treat' : v === 4 ? 'dc-pd-watch' : ''}>{v}{r.bleeding_on_probing.includes(x) && <span className="dc-bop" aria-label="bleeding"> •</span>}</td> })}<td>{r.recession_mm}</td><td>{r.mobility}</td></tr>)}</tbody>
      </table>
    </div>
    <div className="dc-legend"><span className="dc-pd-treat">5+ mm</span><span className="dc-pd-watch">4 mm</span><span>• bleeding</span></div>
  </div>
}

function useImageUrl(id: string | null) {
  const { api } = useApp()
  return useLoad(() => id ? api.imageFile(id) : Promise.resolve(null), [id])
}
const altOf = (img: T.Img, pid: string | null) => `${viewLabel(img)}, ${fmtDate(img.taken_on)}, ${pid ?? 'unassigned'}`

function Thumb({ img, drafts, onOpen }: { img: T.Img; drafts: number; onOpen: () => void }) {
  const { api } = useApp()
  const f = useImageUrl(img.id)
  const info = useLoad(() => api.image(img.id), [img.id])
  return <button className="dc-thumb" onClick={onOpen}>
    {f.data ? <img src={f.data.data_url} alt={altOf(img, null)} /> : <span className="dc-thumb-ph">{f.error?.code === 'test_data_root_unset' && <UnsetNote small />}</span>}
    <span><strong>{img.id}</strong> · {viewLabel(img)} · {fmtDate(img.taken_on)}</span>
    {f.data && info.data && <Credit d={info.data} small />}
    {drafts > 0 ? <Status s="draft" label={`${drafts} drafts`} /> : <Status s="accepted" label="reviewed" />}
  </button>
}

// Viewer: CSS transforms and filters only. Nothing is drawn on the pixels.
interface View { z: number; x: number; y: number; b: number; c: number; inv: boolean }
const FIT: View = { z: 1, x: 0, y: 0, b: 100, c: 100, inv: false }
function Viewer({ url, alt, view, setView, onKey }: { url: string | null; alt: string; view: View; setView: (v: View) => void; onKey: (e: KeyboardEvent) => void }) {
  const drag = useRef<{ x: number; y: number } | null>(null)
  return (
    <div className="dc-viewer" tabIndex={0} aria-label={`${alt}. Keys: plus, minus, arrows, 0, i, c`} onKeyDown={onKey}
      onPointerDown={e => { drag.current = { x: e.clientX - view.x, y: e.clientY - view.y }; (e.target as HTMLElement).setPointerCapture?.(e.pointerId) }}
      onPointerMove={e => { if (drag.current) setView({ ...view, x: e.clientX - drag.current.x, y: e.clientY - drag.current.y }) }}
      onPointerUp={() => { drag.current = null }}>
      {url ? <img draggable={false} src={url} alt={alt} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`, filter: `brightness(${view.b}%) contrast(${view.c}%)${view.inv ? ' invert(1)' : ''}` }} /> : <Loading rows={0} image />}
    </div>
  )
}

export function Imaging({ imageId }: { imageId: string }) {
  const { api, user, notify, go, setFocus, people } = useApp()
  const s = useLoad(() => api.image(imageId), [imageId])
  const hist = useLoad(() => api.analyses(imageId), [imageId])
  const file = useImageUrl(imageId)
  const [view, setView] = useState<View>(FIT)
  const [compare, setCompare] = useState<string | null>(null)
  const [hi, setHi] = useState<string | null>(null)
  const [histIdx, setHistIdx] = useState('0')
  const pat = useLoad(() => s.data?.patient_id ? api.patient(s.data.patient_id) : Promise.resolve(null), [s.data?.patient_id])
  const cmpFile = useImageUrl(compare)
  const cmpInfo = useLoad(() => compare ? api.image(compare) : Promise.resolve(null), [compare])
  const reloadAll = useCallback(() => { s.reload(); hist.reload(); setHistIdx('0') }, [s, hist])
  const shown = hist.data?.analyses[Number(histIdx)]
  const findings = shown?.findings ?? s.data?.findings ?? []
  const fkey = findings.map(f => f.id + f.state).join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (s.data) setFocus({ patient_id: s.data.patient_id, image_id: imageId, findings }) }, [s.data, imageId, fkey, setFocus])
  const onKey = (e: KeyboardEvent) => {
    const k = e.key, st = 40
    const m: Record<string, () => View> = { '+': () => ({ ...view, z: Math.min(8, view.z * 1.25) }), '=': () => ({ ...view, z: Math.min(8, view.z * 1.25) }), '-': () => ({ ...view, z: Math.max(0.5, view.z / 1.25) }), '0': () => FIT, i: () => ({ ...view, inv: !view.inv }), ArrowLeft: () => ({ ...view, x: view.x + st }), ArrowRight: () => ({ ...view, x: view.x - st }), ArrowUp: () => ({ ...view, y: view.y + st }), ArrowDown: () => ({ ...view, y: view.y - st }) }
    if (k === 'c') { e.preventDefault(); toggleCompare(); return }
    if (m[k]) { e.preventDefault(); setView(m[k]()) }
  }
  const others = pat.data?.images.filter(i => i.image.id !== imageId) ?? []
  const toggleCompare = () => setCompare(compare ? null : others[0]?.image.id ?? null)
  const decide = async (f: T.Finding, ok: boolean, reason?: string) => {
    try { if (ok) await api.acceptFinding(f.id, user.id); else await api.rejectFinding(f.id, user.id, reason); notify(ok ? `${toothLabel(f)} accepted` : `${toothLabel(f)} rejected`, 'success'); reloadAll() }
    catch (e) { notify(toApiError(e).message, 'error') }
  }
  return <Loaded s={s} image rows={4}>{d => {
    const img = d.image
    const drafts = findings.filter(f => f.state === 'draft').length
    const num = (f: T.Finding) => findings.indexOf(f) + 1
    const byU = new Map<number, T.Finding[]>()
    findings.forEach(f => { if (f.tooth_universal) { const u = Number(f.tooth_universal); byU.set(u, [...(byU.get(u) ?? []), f]) } })
    return <>
      <div className="dc-img-head">
        <h2 className="dc-h2">{img.id} · {viewLabel(img)} · {fmtDate(img.taken_on)}</h2>
        <div className="dc-meta">{d.patient_id ? <a href={`#/patients/${d.patient_id}`}>{d.patient_id} (synthetic)</a> : 'Not linked to a patient'} · {d.license ?? 'license unknown'}{safeHref(d.source_url) && <> · <a href={safeHref(d.source_url)!} target="_blank" rel="noreferrer">source</a></>}</div>
        <FactLine />
      </div>
      <div className="dc-imaging">
        <div className="dc-img-main">
          <div className="dc-viewer-tools" role="toolbar" aria-label="Viewer tools">
            <Btn aria-label="Zoom out" onClick={() => setView({ ...view, z: Math.max(0.5, view.z / 1.25) })}>−</Btn>
            <Btn aria-label="Zoom in" onClick={() => setView({ ...view, z: Math.min(8, view.z * 1.25) })}>+</Btn>
            <Btn onClick={() => setView(FIT)}>Reset view</Btn>
            <label className="dc-slider">☀ <input type="range" min={40} max={200} value={view.b} aria-label="Brightness" onChange={e => setView({ ...view, b: Number(e.target.value) })} /></label>
            <label className="dc-slider">◐ <input type="range" min={40} max={250} value={view.c} aria-label="Contrast" onChange={e => setView({ ...view, c: Number(e.target.value) })} /></label>
            <Toggle checked={view.inv} onChange={v => setView({ ...view, inv: v })} label="Invert" />
            <Btn disabled={others.length === 0} aria-pressed={!!compare} onClick={toggleCompare} title={others.length === 0 ? 'This patient has one image.' : undefined}>Compare</Btn>
            {pat.data && others.length === 0 && <span className="dc-meta dc-why">This patient has one image.</span>}
            <InfoTip text="Keys: + and - zoom, arrows pan, 0 fit, i invert, c compare" />
          </div>
          {compare && others.length > 1 && <SegmentedControl ariaLabel="Compare with" segments={others.map(o => ({ key: o.image.id, label: o.image.id }))} value={compare} onChange={v => setCompare(v as string)} />}
          <div className={compare ? 'dc-compare' : ''}>
            {file.error?.code === 'test_data_root_unset' ? <Card className="dc-card dc-viewer-unset"><UnsetNote /></Card> : file.error ? <Card className="dc-card dc-error"><div>We could not load this X-ray. Check the test-data folder in About.</div><code className="dc-code">{file.error.code}</code><Btn onClick={file.reload}>Try again</Btn></Card> :
              <div><Viewer url={file.data?.data_url ?? null} alt={altOf(img, d.patient_id)} view={view} setView={setView} onKey={onKey} />{file.data && <Credit d={d} />}</div>}
            {compare && cmpFile.error && <Card className="dc-card dc-viewer-unset">{cmpFile.error.code === 'test_data_root_unset' ? <UnsetNote /> : <div>We could not load {compare}. <code className="dc-code">{cmpFile.error.code}</code></div>}</Card>}
            {compare && !cmpFile.error && <div><Viewer url={cmpFile.data?.data_url ?? null} alt={`Compare: ${compare}`} view={view} setView={setView} onKey={onKey} /><div className="dc-meta">{compare} · linked zoom and pan</div>{cmpFile.data && cmpInfo.data && <Credit d={cmpInfo.data} />}</div>}
          </div>
          <div className="dc-strip" aria-label="Tooth strip, Universal order">
            {[UPPER, [...LOWER].reverse()].map((row, ri) => <div key={ri} className="dc-strip-row">{row.map(u => <span key={u} className={`dc-pin-cell${byU.has(u) ? ' on' : ''}`}><span className="dc-strip-n">{u}</span>
              {(byU.get(u) ?? []).map(f => <button key={f.id} className={`dc-pin dc-pin-${f.state}${hi === f.id ? ' hi' : ''}`} aria-label={`Finding ${num(f)} on tooth ${u}`} onMouseEnter={() => setHi(f.id)} onFocus={() => setHi(f.id)} onClick={() => document.getElementById(`f-${f.id}`)?.focus()}>{num(f)}</button>)}</span>)}</div>)}
            <div className="dc-strip-row dc-general">General: {findings.filter(f => !f.tooth).map(f => <button key={f.id} className={`dc-pin dc-pin-${f.state}${hi === f.id ? ' hi' : ''}`} aria-label={`Finding ${num(f)}, general`} onMouseEnter={() => setHi(f.id)} onFocus={() => setHi(f.id)} onClick={() => document.getElementById(`f-${f.id}`)?.focus()}>{num(f)}</button>)}</div>
          </div>
          {d.pair_note_paths.length > 0 && <div className="dc-meta">Notes sent with this image: {d.pair_note_paths.map(p => <code key={p}>{p.split('/').pop()}</code>)} (pair)</div>}
        </div>
        <Card className="dc-card dc-findings">
          <div className="dc-row-wrap"><h3 className="dc-h3">AI findings ({findings.length})</h3>{drafts > 0 && <Status s="draft" label={`${drafts} drafts`} />}</div>
          <FactLine compact />
          {d.patient_id ? <RunFlow action="analyze_image" withQuestion label="Run AI read" body={{ patient_id: d.patient_id, image_id: imageId }} sends={[img.path, ...d.pair_note_paths]} askText={`Use the dental-image-analysis skill on ${img.path}. Findings for dentist review only.`} onDone={reloadAll} disabled={!['dentist', 'hygienist'].includes(user.role)} disabledReason="Only the dentist or hygienist can start a read." /> : <p className="dc-muted">Link this image to a patient to run a read.</p>}
          {(hist.data?.analyses.length ?? 0) > 1 && <SegmentedControl ariaLabel="History" wrap segments={hist.data!.analyses.map((a, i) => ({ key: String(i), label: i === 0 ? 'Current' : fmtDate(a.analysis.created_at) }))} value={histIdx} onChange={v => setHistIdx(v as string)} />}
          {findings.length === 0 ? <Empty icon="🩻" title="No AI read yet." /> : <ol className="dc-flist">
            {findings.map(f => (
              <li key={f.id} id={`f-${f.id}`} tabIndex={-1} className={`dc-frow dc-frow-${f.state}${hi === f.id ? ' hi' : ''}`} onMouseEnter={() => setHi(f.id)}>
                <div className="dc-row-wrap"><span className="dc-fnum">{num(f)}</span><Tooth t={f} /><span className={`dc-conf dc-conf-${f.confidence}`}>{f.confidence}</span>
                  {f.state === 'draft' ? <Status s="draft" label="Draft · AI" /> : <Status s={f.state} label={`${f.state === 'accepted' ? 'Accepted' : 'Rejected'} by ${nameOf(people, f.decided_by)}${f.decided_at ? ` ${fmtDate(f.decided_at)} ${fmtTime(f.decided_at)}` : ''}`} />}
                  {f.seeded && <span className="dc-chip dc-seed" title="Set by the demo seed, not by a person in this session">demo seed</span>}</div>
                <div>{f.finding}</div>
                {f.location_note && <div className="dc-meta">{f.location_note}</div>}
                {f.reject_reason && <div className="dc-meta">Reason: {f.reject_reason}</div>}
                {f.state === 'draft' && <Decide reason onAccept={() => decide(f, true)} onReject={r => decide(f, false, r)} />}
              </li>
            ))}
          </ol>}
          {shown && shown.analysis.result.follow_ups.length > 0 && <><div className="dc-label">Follow-ups</div><MarkdownRenderer content={plainPaths(shown.analysis.result.follow_ups.map(x => `- ${x}`).join('\n'))} /></>}
          {findings.length > 0 && <p className="dc-disclaimer">{DISCLAIMER}</p>}
          {drafts === 0 && findings.length > 0 && d.patient_id && <Btn onClick={() => go(`#/patients/${d.patient_id}/notes`)}>Open chart notes</Btn>}
        </Card>
      </div>
    </>
  }}</Loaded>
}

export function ImagingPick({ pid }: { pid: string }) {
  const { api, go } = useApp()
  const s = useLoad(() => api.patient(pid), [pid])
  return <Loaded s={s} rows={3}>{d => d.images.length === 0 ? <Empty icon="🩻" title="No images for this patient yet." /> : <div className="dc-thumbs">{d.images.map(i => <Thumb key={i.image.id} img={i.image} drafts={i.findings_draft} onOpen={() => go(`#/imaging/${i.image.id}`)} />)}</div>}</Loaded>
}

const CLAIM_ST = ['draft', 'ready', 'sent', 'needs_info', 'paid']
export function Claims({ cid }: { cid: string | null }) {
  const { api, go } = useApp()
  const [st, setSt] = useState('all')
  const s = useLoad(() => api.claims(), [])
  return <>
    <div className="dc-img-head"><FactLine /></div>
    <div className={`dc-master${cid ? ' has-detail' : ''}`}>
      <div className="dc-master-list">
        <SegmentedControl ariaLabel="Claim status" wrap segments={[{ key: 'all', label: 'All' }, ...CLAIM_ST.map(x => ({ key: x, label: x === 'needs_info' ? 'Needs info' : x[0].toUpperCase() + x.slice(1) }))]} value={st} onChange={v => setSt(v as string)} />
        <Loaded s={s} rows={4}>{d => {
          const list = d.claims.filter(c => st === 'all' || c.status === st)
          return list.length === 0 ? <Empty icon="📄" title="Nothing here." /> : <ul className="dc-mlist">{list.map(c => (
            <li key={c.id}><button className={`dc-mrow${cid === c.id ? ' on' : ''}`} onClick={() => go(`#/claims/${c.id}`)}>
              <strong>{c.id}</strong> <span>{c.patient_name}</span> <Status s={c.status === 'paid' ? 'done' : c.status === 'needs_info' ? 'watch' : c.status === 'draft' ? 'draft' : 'healthy'} label={c.status.replace('_', ' ')} />
              {c.packet_state && <span className="dc-meta">packet {c.packet_state}</span>}
            </button></li>))}</ul>
        }}</Loaded>
      </div>
      {cid ? <ClaimDetail cid={cid} onChange={s.reload} /> : <div className="dc-wide-only"><Empty icon="📄" title="Pick a claim to see its packet." /></div>}
    </div>
  </>
}

function ClaimDetail({ cid, onChange }: { cid: string; onChange: () => void }) {
  const { api, user, notify, go } = useApp()
  const s = useLoad(() => api.claim(cid), [cid])
  const reload = () => { s.reload(); onChange() }
  const act = async (f: () => Promise<unknown>, ok: string) => { try { await f(); notify(ok, 'success'); reload() } catch (e) { notify(toApiError(e).message, 'error') } }
  return <Card className="dc-card dc-detail">
    <Btn className="dc-narrow-only" onClick={() => go('#/claims')}>← All claims</Btn>
    <Loaded s={s} rows={6}>{d => {
      const pending = d.drafts_pending ?? 0
      return <>
        <div className="dc-row-wrap"><h3 className="dc-h3">{d.claim.id} · {d.claim.carrier}</h3><Status s={d.claim.status === 'draft' ? 'draft' : 'healthy'} label={d.claim.status.replace('_', ' ')} /></div>
        <div className="dc-cdt">CDT code: from the office, not this tool</div>
        {d.claim.payer_note && <div className="dc-alerts">{d.claim.payer_note}</div>}
        <div className="dc-label">Items</div>
        {d.plan_items.length === 0 ? <p className="dc-muted">No plan items on this claim.</p> : <ul className="dc-plain">{d.plan_items.map(i => <li key={i.id}><Tooth t={i} /> {i.plain_language} <span className="dc-meta">[plan] {i.plan_wording}</span></li>)}</ul>}
        <div className="dc-meta">Accepted findings used: {d.accepted_findings.length} · Drafts left: {pending} {pending === 0 ? '✓' : ''}</div>
        {d.claim.status === 'draft' && (!d.packet || d.packet.state === 'rejected') && <>
          <RunFlow action="draft_claim_packet" label="Draft packet with Kiro" disabled={pending > 0} disabledReason={pending > 0 ? `The dentist must accept or reject ${pending} findings first.` : undefined}
            body={{ patient_id: d.claim.patient_id, claim_id: cid }} sends={['Accepted findings only', 'The treatment plan rows for these items']} askText={`Use the claim-packet skill for claim ${cid}. Use only accepted findings.`} onDone={reload} />
          {pending > 0 && <Btn onClick={() => go(`#/patients/${d.claim.patient_id}/images`)}>Go to Imaging</Btn>}
        </>}
        {d.packet && <div className={`dc-packet${d.packet.state === 'draft' ? ' dc-draft' : ''}`}>
          <div className="dc-row-wrap"><strong>Packet</strong><Status s={d.packet.state} label={d.packet.state === 'draft' ? 'Draft · AI' : d.packet.state} /></div>
          <FactLine compact />
          <MarkdownRenderer content={plainPaths(cleanPacket(d.packet.markdown))} />
        </div>}
        {d.packet?.state === 'draft' && pending > 0 && <div className="dc-row-wrap"><span className="dc-wait dc-pending-reason">The dentist must accept or reject {pending} findings first.</span><Btn onClick={() => go(`#/patients/${d.claim.patient_id}/images`)}>Go to Imaging</Btn></div>}
        {d.packet?.state === 'draft' && pending === 0 && <Decide onAccept={() => act(() => api.acceptClaim(cid, user.id), 'Packet accepted')} onReject={r => act(() => api.rejectClaim(cid, user.id, r), 'Packet rejected')} reason />}
        {d.claim.status === 'ready' && <Btn primary onClick={() => act(() => api.patchClaim(cid, { user_id: user.id, status: 'sent' }), 'Marked sent (label only)')}>Mark sent (label only)</Btn>}
        {d.claim.status === 'needs_info' && <Btn onClick={() => act(() => api.patchClaim(cid, { user_id: user.id, status: 'sent' }), 'Marked sent again')}>Mark sent again (label only)</Btn>}
      </>
    }}</Loaded>
  </Card>
}

const MSG_KIND: Record<string, string> = { recall: 'Recalls', confirm: 'Confirmations', post_op: 'Post-op' }
export function Messages({ mid, kind, setKind }: { mid: string | null; kind: string; setKind: (k: string) => void }) {
  const { api, go } = useApp()
  const s = useLoad(() => api.messages(), [])
  const midKind = s.data?.messages.find(m => m.id === mid)?.kind
  useEffect(() => { if (midKind && midKind !== kind) setKind(midKind) }, [midKind, kind, setKind])
  return <div className={`dc-master${mid ? ' has-detail' : ''}`}>
    <div className="dc-master-list">
      <Loaded s={s} rows={4}>{d => {
        const list = d.messages.filter(m => m.kind === kind)
        return list.length === 0 ? <Empty icon="✉️" title="No messages here." /> : <ul className="dc-mlist">{list.map(m => (
          <li key={m.id}><button className={`dc-mrow${mid === m.id ? ' on' : ''}`} onClick={() => { setKind(m.kind); go(`#/messages/${m.id}`) }}>
            <strong>{m.patient_name}</strong> <span className="dc-meta">due {fmtDate(m.due)}</span> <span className="dc-chip">{m.channel}</span> <Status s={m.status === 'draft' ? 'draft' : m.status === 'sent' || m.status === 'replied' ? 'done' : 'watch'} label={m.status.replace('_', ' ')} />
          </button></li>))}</ul>
      }}</Loaded>
    </div>
    {mid ? <MessageDetail mid={mid} onChange={s.reload} /> : <div className="dc-wide-only"><Empty icon="✉️" title={`Pick a message. ${MSG_KIND[kind] ?? ''}`} /></div>}
  </div>
}

function MessageDetail({ mid, onChange }: { mid: string; onChange: () => void }) {
  const { api, user, notify, go } = useApp()
  const s = useLoad(() => api.messages().then(r => r.messages.find(m => m.id === mid) ?? Promise.reject(Object.assign(new Error('x'), { status: 404, body: JSON.stringify({ error: 'We could not find that message.', code: 'not_found' }) }))), [mid])
  const [body, setBody] = useState<string | null>(null)
  const reload = () => { setBody(null); s.reload(); onChange() }
  const act = async (f: () => Promise<unknown>, ok: string) => { try { await f(); notify(ok, 'success'); reload() } catch (e) { notify(toApiError(e).message, 'error') } }
  return <Card className="dc-card dc-detail">
    <Btn className="dc-narrow-only" onClick={() => go('#/messages')}>← All messages</Btn>
    <Loaded s={s} rows={4}>{m => {
      const aiDraft = m.status === 'draft' && m.draft_from === 'agent' && !!m.body
      return <>
        <div className="dc-row-wrap"><h3 className="dc-h3">{m.patient_name}</h3><span className="dc-chip">{m.channel}</span><Status s={m.status === 'draft' ? 'draft' : 'healthy'} label={aiDraft ? 'Draft · AI' : m.status.replace('_', ' ')} /></div>
        <p className="dc-meta">Nothing really leaves this machine. “Mark sent” is a label.</p>
        {aiDraft && <FactLine compact />}
        <label className="dc-field"><span>Message</span>
          <textarea className={`dc-textarea${aiDraft ? ' dc-draft' : ''}`} maxLength={1000} value={body ?? m.body} onChange={e => setBody(e.target.value)} placeholder={m.kind === 'post_op' ? 'No text yet. Ask Kiro for a draft.' : ''} /></label>
        <div className="dc-actions">
          {body !== null && body !== m.body && <Btn onClick={() => act(() => api.patchMessage(mid, { user_id: user.id, body: body! }), 'Saved')}>Save text</Btn>}
          {m.status === 'to_send' && <Btn primary onClick={() => act(() => api.patchMessage(mid, { user_id: user.id, status: 'sent' }), 'Marked sent (label only)')}>Mark sent</Btn>}
        </div>
        {m.kind === 'post_op' && m.status === 'draft' && !m.body && <RunFlow action="draft_post_op" label="Draft with Kiro" body={{ patient_id: m.patient_id, message_id: mid }} sends={['Visit kind and the plan wording', 'Practice name']} askText={`Write a kind post-visit text for message ${mid}.`} onDone={reload} />}
        {aiDraft && <Decide who={['dentist', 'hygienist']} wait="Waiting for the dentist or hygienist" onAccept={() => act(() => api.acceptMessage(mid, user.id, body ?? undefined), 'Message accepted')} onReject={() => act(() => api.rejectMessage(mid, user.id), 'Draft cleared')} />}
      </>
    }}</Loaded>
  </Card>
}
