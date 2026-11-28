// Imaging: the review queue (#/imaging), one patient's images (#/imaging/{pid}) and the X-ray workspace
// (#/imaging/IMG-x): viewer with compare and filmstrip on the left, the AI findings to decide on the right.
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { toApiError } from './api'
import {
  Credit, DISCLAIMER, Decide, Decided, Empty, FactLine, Loaded, Loading, RunFlow, Tooth, fmtDate, fmtLong, fmtWhen, plainPaths,
  toneOf, toothLabel, useApp, useLoad, viewLabel,
} from './shared'
import { Icon } from './icons'
import { Avatar, Button, Chip, Confidence, IconButton, PageTitle, Panel, SearchField, SelectBox, cx } from './ui'
import { FIT, ImageGrid, Viewer, altOf, byNewest, partsCss, useImageUrl, useInView, viewKey, zoomIn, zoomOut, type View } from './imaging-parts'
import type * as T from './types'

const REASONS = ['Not visible on this image', 'Already treated', 'Image quality too low', 'Wrong tooth']
const base = (p: string) => p.split(/[\\/]/).pop() || p
const READERS = ['dentist', 'hygienist']

// ---------- #/imaging ----------
export function ImagingHome() {
  const { api, people } = useApp()
  const [q, setQ] = useState('')
  const all = useLoad(() => api.patients({}), [])
  const rows = all.data?.patients
  const waiting = rows?.filter(p => p.findings_draft > 0).map(p => p.id).join(',') ?? null
  // Which images wait for the dentist: one patient record per patient that has drafts (usually a few).
  const queue = useLoad(async () => {
    if (!waiting) return []
    const ds = await Promise.all(waiting.split(',').map(id => api.patient(id)))
    return ds.flatMap(d => d.images.filter(i => i.findings_draft > 0).map(i => ({ p: d.patient, img: i.image, n: i.findings_draft })))
      .sort((a, b) => b.n - a.n || b.img.taken_on.localeCompare(a.img.taken_on))
  }, [waiting])
  const ql = q.trim().toLowerCase()
  const shown = (rows ?? []).filter(p => !ql || p.name.toLowerCase().includes(ql) || p.id.toLowerCase().includes(ql) || (p.preferred_name ?? '').toLowerCase().includes(ql))
  return (
    <div className="dc-stack dc-img-home">
      <PageTitle eyebrow="Imaging" title="X-rays and photos" sub="AI reads wait here for the dentist. Pick a patient to see their images." />
      {all.error ? <Loaded s={all}>{() => null}</Loaded> : <>
        <Panel title="Waiting for the dentist" icon="sparkle" subtitle="Images with AI findings nobody has decided on yet, most findings first." className="dc-img-queue-p">
          {!rows || (waiting && !queue.data && !queue.error) ? <Loading rows={2} />
            : queue.error ? <Loaded s={queue}>{() => null}</Loaded>
            : !queue.data?.length ? <Empty icon="check" title="Nothing to review" sub="Every AI read on file has a dentist decision." />
            : <ul className="dc-img-queue">{queue.data.map(x => (
              <li key={x.img.id}><a className="dc-img-qrow" href={`#/imaging/${x.img.id}`}>
                <Avatar name={`${x.p.first_name} ${x.p.last_name}`} tone={toneOf(people, x.p.primary_provider_id)} size="sm" />
                <span className="dc-img-qmain"><b>{x.p.first_name} {x.p.last_name}</b><span className="dc-meta">{viewLabel(x.img)} · {fmtDate(x.img.taken_on)} · <span className="dc-num">{x.img.id}</span></span></span>
                <Chip tone="ai" dashed icon="sparkle">{x.n} to review</Chip>
                <Icon name="right" size={16} className="dc-img-qgo" />
              </a></li>))}</ul>}
        </Panel>
        <Panel title="Patients" icon="users" className="dc-img-pick-p" subtitle={rows?.length ? `${rows.length} patients. Each opens their images, newest first.` : undefined}>
          <SearchField className="dc-img-find" aria-label="Find a patient" placeholder="Find a patient by name or ID" value={q} onChange={e => setQ(e.target.value)} />
          {!rows ? <Loading rows={4} />
            : !rows.length ? <Empty icon="users" title="No patients yet." sub="Patients show here once the practice data is loaded." />
            : !shown.length ? <Empty icon="search" title="No patient matches" sub="Try part of the name or the patient ID." />
            : <ul className="dc-img-plist">{shown.map(p => (
              <li key={p.id}><a className="dc-img-prow" href={`#/imaging/${p.id}`}>
                <Avatar name={p.name} tone={toneOf(people, p.primary_provider_id)} size="sm" />
                <span className="dc-img-qmain"><b>{p.name}</b>
                  <span className="dc-img-pmeta"><span className="dc-meta"><span className="dc-num">{p.id}</span> · {p.images} {p.images === 1 ? 'image' : 'images'}</span>
                    {p.findings_draft > 0 && <Chip tone="ai" dashed>{p.findings_draft} to review</Chip>}</span></span>
                <Icon name="right" size={16} className="dc-img-qgo" />
              </a></li>))}</ul>}
        </Panel>
      </>}
    </div>
  )
}

// ---------- #/imaging/{pid} ----------
export function ImagingPatient({ pid }: { pid: string }) {
  const { api, setFocus } = useApp()
  const s = useLoad(() => api.patient(pid), [pid])
  useEffect(() => { setFocus({ patient_id: pid, image_id: null }) }, [pid, setFocus])
  // useLoad keeps the last answer while the next loads; never show one patient's record under another's id.
  const cur = s.data?.patient.id === pid ? s : { ...s, data: undefined }
  return (
    <div className="dc-stack dc-img-page">
      <Loaded s={cur} rows={4} image>{d => {
        const p = d.patient
        const drafts = d.images.reduce((n, i) => n + i.findings_draft, 0)
        return <>
          <PageTitle eyebrow={<a href="#/imaging">Imaging</a>} title={`${p.first_name} ${p.last_name}`}
            sub={`${d.images.length} ${d.images.length === 1 ? 'image' : 'images'}${drafts ? ` · ${drafts} AI ${drafts === 1 ? 'finding' : 'findings'} to review` : ''}`}
            actions={<a className="dc-btn dc-btn-secondary dc-btn-md" href={`#/patients/${pid}`}><Icon name="user" size={17} /><span className="dc-btn-l">Open chart</span></a>} />
          <AlertChips alerts={p.medical_alerts} />
          <ImageGrid images={d.images} />
        </>
      }}</Loaded>
    </div>
  )
}

function AlertChips({ alerts }: { alerts: T.Alert[] }) {
  if (!alerts.length) return null
  return <ul className="dc-img-alerts" aria-label="Medical alerts">{alerts.map(a => <li key={a.text}><Chip tone="alert" solid icon="alert">{a.text}</Chip></li>)}</ul>
}

// ---------- #/imaging/IMG-x ----------
export function Imaging({ imageId }: { imageId: string }) {
  const { api, user, notify, setFocus, people, refreshBadge } = useApp()
  const raw = useLoad(() => api.image(imageId), [imageId])
  const s = raw.data?.image.id === imageId ? raw : { ...raw, data: undefined }
  const histRaw = useLoad(() => api.analyses(imageId).then(r => ({ ...r, id: imageId })), [imageId])
  const hist = histRaw.data?.id === imageId ? histRaw : { ...histRaw, data: undefined }
  const pid = s.data?.patient_id ?? null
  const patRaw = useLoad(() => (pid ? api.patient(pid) : Promise.resolve(null)), [pid])
  const pat = { ...patRaw, data: patRaw.data && patRaw.data.patient.id === pid ? patRaw.data : null }
  const file = useImageUrl(imageId)
  const [view, setView] = useState<View>(FIT)
  const [compare, setCompare] = useState<string | null>(null)
  const [histIdx, setHistIdx] = useState(0)
  const [busy, setBusy] = useState<string | null>(null)
  const focusNext = useRef<string | null>(null)
  useEffect(() => { setView(FIT); setCompare(null); setHistIdx(0) }, [imageId])
  const cmpFile = useImageUrl(compare)
  const cmpInfo = useLoad(() => (compare ? api.image(compare) : Promise.resolve(null)), [compare])

  const analyses = hist.data?.analyses ?? []
  const shown = analyses[histIdx] ?? analyses[0]
  const findings = useMemo(() => shown?.findings ?? s.data?.findings ?? [], [shown, s.data])
  const fkey = findings.map(f => f.id + f.state).join()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (s.data) setFocus({ patient_id: s.data.patient_id, image_id: imageId, findings }) }, [s.data, imageId, fkey, setFocus])
  // After a decision, keep the dentist moving: focus the next finding that still waits.
  useEffect(() => {
    const id = focusNext.current
    if (!id) return
    const el = document.getElementById(`f-${id}`)
    if (el) { el.focus({ preventScroll: false }); focusNext.current = null }
  }, [fkey])

  const others = useMemo(() => (pat.data?.images ?? []).filter(i => i.image.id !== imageId).sort(byNewest), [pat.data, imageId])
  const me = s.data?.image
  // Compare picks the newest other image of the same view first (last year's panoramic next to this one).
  const toggleCompare = useCallback(() => setCompare(c => c ? null : (others.find(o => me && viewLabel(o.image) === viewLabel(me)) ?? others[0])?.image.id ?? null), [others, me])
  const onKey = (e: KeyboardEvent) => viewKey(e, setView, toggleCompare)
  const reloadAll = useCallback(() => { raw.reload(); histRaw.reload(); patRaw.reload(); refreshBadge() }, [raw.reload, histRaw.reload, patRaw.reload, refreshBadge])

  const decide = async (f: T.Finding, ok: boolean, reason?: string) => {
    const n = findings.indexOf(f) + 1
    const next = findings.slice(findings.indexOf(f) + 1).concat(findings.slice(0, findings.indexOf(f))).find(x => x.state === 'draft' && x.id !== f.id)
    setBusy(f.id)
    try {
      if (ok) await api.acceptFinding(f.id, user.id); else await api.rejectFinding(f.id, user.id, reason)
      notify(`${f.tooth ? toothLabel(f) : `Finding ${n}`} ${ok ? 'accepted' : 'rejected'}`, 'success')
      focusNext.current = next?.id ?? null
      reloadAll()
    } catch (e) { notify(toApiError(e).message, 'error') } finally { setBusy(null) }
  }

  return (
    <div className="dc-stack dc-img-page">
      <Loaded s={s} image rows={4}>{d => {
        const img = d.image
        const p = pat.data?.patient
        const series = [...(pat.data?.images ?? [])].sort(byNewest)
        const at = series.findIndex(i => i.image.id === imageId)
        const newer = at > 0 ? series[at - 1] : null, older = at >= 0 && at < series.length - 1 ? series[at + 1] : null
        return <>
          <PageTitle
            eyebrow={d.patient_id ? <a className="dc-tap" href={`#/imaging/${d.patient_id}`}>{p ? `${p.first_name} ${p.last_name}` : d.patient_id} · images</a> : 'Not linked to a patient'}
            title={viewLabel(img)}
            sub={<>{fmtLong(img.taken_on)} · <span className="dc-num">{img.id}</span>{p && <> · <a className="dc-tap" href={`#/patients/${p.id}`}>Open chart</a></>}</>}
            actions={series.length > 1 && <nav className="dc-img-step" aria-label="Other images of this patient">
              {older ? <a className="dc-btn dc-btn-secondary dc-btn-sm" href={`#/imaging/${older.image.id}`} title={`${viewLabel(older.image)}, ${fmtDate(older.image.taken_on)}`}><Icon name="left" size={15} /><span className="dc-btn-l">Older</span></a> : <span className="dc-btn dc-btn-secondary dc-btn-sm" aria-disabled="true"><Icon name="left" size={15} /><span className="dc-btn-l">Older</span></span>}
              {newer ? <a className="dc-btn dc-btn-secondary dc-btn-sm" href={`#/imaging/${newer.image.id}`} title={`${viewLabel(newer.image)}, ${fmtDate(newer.image.taken_on)}`}><span className="dc-btn-l">Newer</span><Icon name="right" size={15} /></a> : <span className="dc-btn dc-btn-secondary dc-btn-sm" aria-disabled="true"><span className="dc-btn-l">Newer</span><Icon name="right" size={15} /></span>}
            </nav>} />
          {p && <AlertChips alerts={p.medical_alerts} />}
          <div className="dc-img-layout">
            <section className="dc-img-main" aria-label="Image viewer">
              <Tools view={view} setView={setView} compare={compare} toggleCompare={toggleCompare} canCompare={others.length > 0} />
              <div className={cx('dc-img-stage', compare && 'is-compare')}>
                <Viewer url={file.url} alt={altOf(img, d.patient_id)} view={view} setView={setView} onKey={onKey} unset={file.unset}
                  loading={file.loading} failed={file.error && !file.unset ? `We could not load this image. ${file.error.code}` : null} retry={file.reload}
                  caption={compare ? `This image · ${fmtDate(img.taken_on)}` : undefined} />
                {compare && <div className="dc-img-cmp">
                  <Viewer url={cmpFile.url} alt={`Compare: ${cmpInfo.data ? altOf(cmpInfo.data.image, cmpInfo.data.patient_id) : compare}`} view={view} setView={setView} onKey={onKey} unset={cmpFile.unset}
                    loading={cmpFile.loading} failed={cmpFile.error && !cmpFile.unset ? `We could not load ${compare}. ${cmpFile.error.code}` : null} retry={cmpFile.reload} />
                  <CompareWith others={others} value={compare} onChange={setCompare} />
                </div>}
              </div>
              <p className="dc-img-keys dc-meta" aria-hidden="true">Click the image, then <kbd className="dc-kbd">+</kbd> <kbd className="dc-kbd">−</kbd> zoom · <kbd className="dc-kbd">←</kbd> <kbd className="dc-kbd">→</kbd> pan · <kbd className="dc-kbd">0</kbd> fit · <kbd className="dc-kbd">i</kbd> invert · <kbd className="dc-kbd">c</kbd> compare</p>
              <div className="dc-img-credit">
                {file.url && <Credit d={d} />}
                {compare && cmpFile.url && cmpInfo.data && <Credit d={cmpInfo.data} />}
                {d.pair_note_paths.length > 0 && <p className="dc-meta">Notes on file with this image: {d.pair_note_paths.map(x => <span key={x} className="dc-num">{base(x)} </span>)}</p>}
              </div>
              {series.length > 1 && <Filmstrip series={series} current={imageId} />}
            </section>
            <FindingsPanel d={d} findings={findings} analyses={analyses} histIdx={histIdx} setHistIdx={setHistIdx} histLoading={!hist.data && !hist.error}
              busy={busy} decide={decide} people={people} onRunDone={() => { setHistIdx(0); reloadAll() }} />
          </div>
        </>
      }}</Loaded>
    </div>
  )
}

function Tools({ view, setView, compare, toggleCompare, canCompare }: { view: View; setView: (f: (v: View) => View) => void; compare: string | null; toggleCompare: () => void; canCompare: boolean }) {
  const bid = useId(), cid = useId()
  return (
    <div className="dc-img-tools" role="group" aria-label="Viewer tools">
      <div className="dc-img-tgroup is-zoom">
        <IconButton icon="minus" label="Zoom out" size="sm" variant="secondary" onClick={() => setView(zoomOut)} />
        <span className="dc-img-zoomv dc-num" aria-live="polite" aria-label={`Zoom ${Math.round(view.z * 100)} percent`}>{Math.round(view.z * 100)}%</span>
        <IconButton icon="plus" label="Zoom in" size="sm" variant="secondary" onClick={() => setView(zoomIn)} />
        <IconButton icon="fit" label="Fit and reset" size="sm" variant="secondary" onClick={() => setView(() => FIT)} />
      </div>
      <div className="dc-img-tgroup is-adj">
        <label className="dc-img-range" htmlFor={bid} title="Brightness"><Icon name="sun" size={16} /><span className="dc-sr">Brightness</span>
          <input id={bid} type="range" min={40} max={200} value={view.b} onChange={e => { const b = Number(e.target.value); setView(v => ({ ...v, b })) }} /></label>
        <label className="dc-img-range" htmlFor={cid} title="Contrast"><Icon name="contrast" size={16} /><span className="dc-sr">Contrast</span>
          <input id={cid} type="range" min={40} max={250} value={view.c} onChange={e => { const c = Number(e.target.value); setView(v => ({ ...v, c })) }} /></label>
      </div>
      <div className="dc-img-tgroup is-btns">
        <Button size="sm" variant={view.inv ? 'quiet' : 'secondary'} icon="invert" className="dc-img-tbtn" aria-pressed={view.inv} onClick={() => setView(v => ({ ...v, inv: !v.inv }))}>Invert</Button>
        <Button size="sm" variant={compare ? 'quiet' : 'secondary'} icon="compare" className="dc-img-tbtn" aria-pressed={!!compare} disabled={!canCompare}
          title={canCompare ? 'Show another image of this patient beside this one' : 'This patient has one image.'} onClick={toggleCompare}>Compare</Button>
      </div>
    </div>
  )
}

function CompareWith({ others, value, onChange }: { others: { image: T.Img }[]; value: string; onChange: (id: string) => void }) {
  const id = useId()
  return (
    <div className="dc-img-cmpwith">
      <label htmlFor={id} className="dc-meta">Compare with</label>
      <SelectBox id={id} value={value} onChange={e => onChange(e.target.value)}>
        {others.map(o => <option key={o.image.id} value={o.image.id}>{viewLabel(o.image)} · {fmtDate(o.image.taken_on)} · {o.image.id}</option>)}
      </SelectBox>
      <span className="dc-meta">Zoom and pan move both images.</span>
    </div>
  )
}

function Filmstrip({ series, current }: { series: { image: T.Img; findings_draft: number }[]; current: string }) {
  const ref = useRef<HTMLUListElement>(null)
  // Bring the open image into the strip's view without scrolling the page.
  useEffect(() => {
    const ul = ref.current, li = ul?.querySelector<HTMLElement>('[aria-current="page"]')?.parentElement
    if (ul && li) ul.scrollLeft = li.offsetLeft - ul.clientWidth / 2 + li.clientWidth / 2
  }, [current])
  return (
    <nav className="dc-img-film" aria-label="This patient's images, newest first">
      <ul ref={ref}>{series.map(i => <FilmItem key={i.image.id} img={i.image} drafts={i.findings_draft} current={i.image.id === current} />)}</ul>
    </nav>
  )
}
function FilmItem({ img, drafts, current }: { img: T.Img; drafts: number; current: boolean }) {
  const [ref, seen] = useInView<HTMLLIElement>('80px')
  const f = useImageUrl(img.id, seen)
  return (
    <li ref={ref}>
      <a href={`#/imaging/${img.id}`} className="dc-img-film-a" aria-current={current ? 'page' : undefined} title={`${viewLabel(img)}, ${fmtDate(img.taken_on)}${drafts ? `, ${drafts} to review` : ''}`}>
        <span className="dc-img-film-pic">{f.url ? <img src={f.url} alt="" draggable={false} /> : <Icon name={img.type === 'photo' ? 'camera' : 'scan'} size={18} />}
          {drafts > 0 && <span className="dc-img-film-dot" aria-hidden="true" />}</span>
        <span className="dc-img-film-t"><span className="dc-sr">{viewLabel(img)}, </span>{fmtDate(img.taken_on)}{drafts > 0 && <span className="dc-sr">, {drafts} to review</span>}</span>
      </a>
    </li>
  )
}

function FindingsPanel({ d, findings, analyses, histIdx, setHistIdx, histLoading, busy, decide, people, onRunDone }: {
  d: T.ImageDetail; findings: T.Finding[]; analyses: { analysis: T.Analysis; findings: T.Finding[] }[]; histIdx: number; setHistIdx: (n: number) => void
  histLoading: boolean; busy: string | null; decide: (f: T.Finding, ok: boolean, reason?: string) => void; people: T.Person[]; onRunDone: () => void
}) {
  const { user } = useApp()
  const shown = analyses[histIdx] ?? analyses[0]
  const result = shown?.analysis.result ?? d.current_analysis?.result
  const drafts = findings.filter(f => f.state === 'draft').length
  const decided = findings.length - drafts
  const pct = findings.length ? Math.round((100 * decided) / findings.length) : 0
  const num = (f: T.Finding) => findings.indexOf(f) + 1
  const rejected = findings.filter(f => f.state === 'rejected')
  const live = findings.filter(f => f.state !== 'rejected')
  return (
    <aside className="dc-panel dc-findings" aria-labelledby="dc-img-fh">
      <header className="dc-img-fhead">
        <div className="dc-between">
          <h2 id="dc-img-fh" className="dc-h2 dc-img-ftitle"><Icon name="sparkle" size={18} />AI findings</h2>
          {findings.length > 0 && <span className={cx('dc-img-count dc-num', drafts === 0 && 'is-done')}>{decided} of {findings.length} reviewed</span>}
        </div>
        {findings.length > 0 && <div className="dc-img-bar" role="progressbar" aria-label="Findings reviewed" aria-valuemin={0} aria-valuemax={findings.length} aria-valuenow={decided}><span style={{ width: `${pct}%` }} /></div>}
        <FactLine compact />
      </header>
      {d.patient_id
        ? <RunFlow action="analyze_image" withQuestion label="Run AI read" body={{ patient_id: d.patient_id, image_id: d.image.id }}
            sends={[`${viewLabel(d.image)}: ${base(d.image.path)}`, ...d.pair_note_paths.map(x => `Note on file: ${base(x)}`)]} onDone={onRunDone}
            disabled={!READERS.includes(user.role)} disabledReason="Only the dentist or hygienist can start a read." />
        : <p className="dc-note"><Icon name="info" size={16} /><span>Link this image to a patient to run a read.</span></p>}
      {shown && <div className="dc-img-read">
        {histIdx === 0 ? <Chip tone="accent" icon="check">Current</Chip> : <Chip tone="muted" icon="history">Earlier</Chip>}
        <span className="dc-meta">AI read {fmtWhen(shown.analysis.created_at)}</span>
        {histIdx > 0 && <button type="button" className="dc-linkbtn dc-img-back" onClick={() => setHistIdx(0)}>Back to current</button>}
      </div>}
      {histLoading && !shown ? <div className="dc-loading" aria-busy="true" aria-label="Loading"><div className="dc-sk dc-sk-row" /><div className="dc-sk dc-sk-row" /></div>
        : findings.length === 0 ? <Empty icon="scan" title="No AI read yet." sub="Run an AI read to get draft findings for the dentist." />
        : <ol className="dc-img-flist">
          {live.map(f => <FindingRow key={f.id} f={f} n={num(f)} busy={busy === f.id} decide={decide} people={people} />)}
        </ol>}
      {rejected.length > 0 && <details className="dc-img-rej">
        <summary>{rejected.length} rejected</summary>
        <ol className="dc-img-flist">{rejected.map(f => <FindingRow key={f.id} f={f} n={num(f)} busy={false} decide={decide} people={people} />)}</ol>
      </details>}
      {result && result.follow_ups.length > 0 && <div className="dc-img-follow">
        <h3 className="dc-h3">Follow-ups</h3>
        <ul>{result.follow_ups.map(x => <li key={x}>{plainPaths(x)}</li>)}</ul>
      </div>}
      {analyses.length > 1 && <details className="dc-img-hist">
        <summary>Earlier AI reads ({analyses.length - 1})</summary>
        <ul>{analyses.slice(1).map((a, i) => (
          <li key={a.analysis.id}><button type="button" className="dc-img-hbtn" aria-pressed={histIdx === i + 1} onClick={() => setHistIdx(i + 1)}>
            <span>{fmtWhen(a.analysis.created_at)}</span><span className="dc-meta">{a.findings.length} items · {a.findings.some(f => f.state === 'draft') ? 'waiting' : 'reviewed'}</span>
          </button></li>))}</ul>
      </details>}
      {findings.length > 0 && <p className="dc-disclaimer">{DISCLAIMER}</p>}
      {drafts === 0 && findings.length > 0 && d.patient_id && <a className="dc-btn dc-btn-secondary dc-btn-md dc-img-notes" href={`#/patients/${d.patient_id}/notes`}><Icon name="notes" size={17} /><span className="dc-btn-l">Open chart notes</span></a>}
    </aside>
  )
}

function FindingRow({ f, n, busy, decide, people }: { f: T.Finding; n: number; busy: boolean; decide: (f: T.Finding, ok: boolean, reason?: string) => void; people: T.Person[] }) {
  return (
    <li id={`f-${f.id}`} tabIndex={-1} className={cx('dc-frow', `dc-frow-${f.state}`)}>
      <div className="dc-frow-h">
        <span className="dc-frow-n dc-num" aria-hidden="true">{n}</span>
        <Tooth t={f} />
        <Confidence level={f.confidence} />
      </div>
      <p className="dc-frow-t">{f.finding}</p>
      {f.location_note && <p className="dc-meta dc-frow-loc"><Icon name="pin" size={13} />{f.location_note}</p>}
      {f.state === 'draft'
        ? <Decide reason presets={REASONS} size="sm" busy={busy} about={`finding ${n}${f.tooth ? `, tooth ${toothLabel(f)}` : ''}`}
          onAccept={() => decide(f, true)} onReject={r => decide(f, false, r)} />
        : <div className="dc-frow-d"><Decided state={f.state} by={f.decided_by} at={f.decided_at} people={people} reason={f.reject_reason} />
          {f.seeded && <Chip tone="muted" className="dc-seed" title="Set by the demo seed, not by a person in this session">Demo seed</Chip>}</div>}
    </li>
  )
}

export const css = partsCss + `
.dc-img-page{gap:16px}
.dc-img-page a.dc-btn-secondary,.dc-img-page a.dc-btn-secondary:hover{color:var(--dc-text)}
.dc-img-alerts{display:flex;flex-wrap:wrap;gap:6px}
.dc-img-alerts .dc-chip{white-space:normal;text-align:left}
.dc-img-step{display:flex;gap:6px}
.dc-img-step [aria-disabled=true]{opacity:.45;pointer-events:none}
.dc-img-layout{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}
/* Findings sit beside the image once the image keeps about 670px: a 1100px window, Ask Kiro closed. */
@container dc-main (min-width:1051px){.dc-img-layout{grid-template-columns:minmax(0,1fr) 360px}}
.dc-img-main{display:flex;flex-direction:column;gap:10px;min-width:0}
.dc-img-tools{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:8px;border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);background:var(--dc-surface)}
.dc-img-tgroup{display:flex;gap:6px;align-items:center}
.dc-img-zoomv{min-width:3.6em;text-align:center;font-size:var(--dc-fs-xs);color:var(--dc-body)}
.dc-img-range{display:inline-flex;align-items:center;gap:6px;color:var(--dc-muted);min-height:32px}
.dc-img-range input{width:96px;accent-color:var(--dc-brand)}
.dc-img-keys{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:var(--dc-fs-xs)}
.dc-img-tools .dc-btn[aria-pressed=true]{border-color:var(--dc-brand);color:var(--dc-brand);background:var(--dc-brand-soft)}
.dc-img-stage{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.dc-img-stage.is-compare{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.dc-img-stage.is-compare .dc-viewer{height:clamp(240px,48vh,560px)}
.dc-img-cmp{display:flex;flex-direction:column;gap:8px;min-width:0}
.dc-img-cmpwith{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center}
.dc-img-cmpwith .dc-select{min-width:0;flex:1 1 220px}
.dc-img-credit{display:flex;flex-direction:column;gap:2px}
.dc-img-film ul{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 6px;scrollbar-width:thin;scroll-snap-type:x proximity}
.dc-img-film li{flex:none;scroll-snap-align:center}
.dc-img-film .dc-img-film-a{display:flex;flex-direction:column;gap:4px;width:92px;color:var(--dc-muted);text-decoration:none;font-size:.6875rem;text-align:center}
.dc-img-film-pic{position:relative;display:grid;place-items:center;height:64px;border-radius:8px;overflow:hidden;background:var(--dc-viewer);color:var(--dc-viewer-text);border:2px solid transparent}
.dc-img-film-pic img{width:100%;height:100%;object-fit:cover}
.dc-img-film .dc-img-film-a:hover .dc-img-film-pic{border-color:var(--dc-line-strong)}
.dc-img-film .dc-img-film-a[aria-current=page]{color:var(--dc-text);font-weight:700}
.dc-img-film .dc-img-film-a[aria-current=page] .dc-img-film-pic{border-color:var(--dc-brand)}
.dc-img-film-dot{position:absolute;top:4px;right:4px;width:9px;height:9px;border-radius:50%;background:var(--dc-ai);box-shadow:0 0 0 2px var(--dc-viewer)}
.dc-findings{gap:12px;min-width:0}
.dc-img-fhead{display:flex;flex-direction:column;gap:8px}
.dc-img-ftitle{display:flex;align-items:center;gap:8px}
.dc-img-ftitle .dc-icon{color:var(--dc-ai)}
.dc-img-count{font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-ai);background:var(--dc-ai-bg);border:1px solid var(--dc-ai-line);border-radius:999px;padding:1px 9px;white-space:nowrap}
.dc-img-count.is-done{color:var(--dc-ok);background:var(--dc-ok-bg);border-color:var(--dc-ok-line)}
.dc-img-bar{height:6px;border-radius:3px;background:var(--dc-sunk);overflow:hidden;border:1px solid var(--dc-line)}
.dc-img-bar span{display:block;height:100%;background:var(--dc-ok);border-radius:3px;transition:width .3s}
.dc-img-read{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}
.dc-img-back{font-family:inherit;font-size:var(--dc-fs-xs)}
.dc-img-flist{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}
.dc-frow{display:flex;flex-direction:column;gap:6px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);padding:10px 12px;background:var(--dc-surface);scroll-margin-top:4px}
.dc-frow:focus-visible{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-frow.dc-frow-draft{border:1.5px dashed var(--dc-ai-line);background:color-mix(in oklab,var(--dc-ai-bg) 55%,var(--dc-surface))}
.dc-frow.dc-frow-accepted{border-color:var(--dc-line)}
.dc-frow.dc-frow-rejected{background:var(--dc-sunk)}
.dc-frow.dc-frow-rejected .dc-frow-t{text-decoration:line-through;text-decoration-color:var(--dc-muted);color:var(--dc-muted)}
.dc-frow-h{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center}
.dc-frow-n{display:inline-grid;place-items:center;min-width:22px;height:22px;border-radius:6px;background:var(--dc-sunk);border:1px solid var(--dc-line);font-size:.6875rem;font-weight:700;color:var(--dc-text)}
.dc-frow-draft .dc-frow-n{background:var(--dc-ai-bg);border-color:var(--dc-ai-line);color:var(--dc-ai)}
.dc-frow-h .dc-conf{margin-left:auto}
.dc-frow-t{color:var(--dc-text);font-size:var(--dc-fs-sm);line-height:1.45;text-wrap:pretty}
.dc-frow-loc{display:flex;gap:5px;align-items:flex-start}
.dc-frow-loc .dc-icon{margin-top:3px}
.dc-frow-d{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}
.dc-frow .dc-decide .dc-demo-roles{flex-basis:100%}
.dc-img-rej,.dc-img-hist{border-top:1px solid var(--dc-line);padding-top:10px}
.dc-img-rej summary,.dc-img-hist summary{cursor:pointer;font-size:var(--dc-fs-sm);font-weight:700;color:var(--dc-text);min-height:32px;display:flex;align-items:center;gap:6px}
.dc-img-rej[open] summary,.dc-img-hist[open] summary{margin-bottom:8px}
.dc-img-hist ul{display:flex;flex-direction:column;gap:6px}
.dc-img-hbtn{display:flex;justify-content:space-between;gap:8px;width:100%;border:1px solid var(--dc-line);background:var(--dc-surface);border-radius:8px;padding:8px 10px;cursor:pointer;text-align:left;color:var(--dc-text);font-size:var(--dc-fs-sm);min-height:40px}
.dc-img-hbtn:hover{background:var(--dc-hover)}
.dc-img-hbtn[aria-pressed=true]{border-color:var(--dc-brand);background:var(--dc-brand-soft)}
.dc-img-follow{display:flex;flex-direction:column;gap:6px}
.dc-img-follow ul{display:flex;flex-direction:column;gap:4px;padding-left:18px;list-style:disc;font-size:var(--dc-fs-sm)}
.dc-img-notes{align-self:flex-start}
.dc-img-queue{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:8px}
.dc-img-plist{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,300px),1fr));gap:8px}
.dc-img-pmeta{display:flex;align-items:center;gap:8px;min-width:0}
.dc-img-pmeta .dc-meta{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-img-pmeta .dc-chip{flex:none;margin-left:auto}
.dc-img-find{max-width:480px}
.dc-img-home .dc-img-qrow,.dc-img-home .dc-img-prow{display:flex;align-items:center;gap:10px;padding:10px 12px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);color:inherit;text-decoration:none;min-height:52px;background:var(--dc-surface)}
.dc-img-home .dc-img-qrow:hover,.dc-img-home .dc-img-prow:hover{background:var(--dc-hover);color:inherit;border-color:var(--dc-line-strong)}
.dc-img-home .dc-img-qrow{border-style:dashed;border-color:var(--dc-ai-line)}
.dc-img-qmain{display:flex;flex-direction:column;min-width:0;flex:1}
.dc-img-qmain b{color:var(--dc-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-img-qgo{color:var(--dc-muted)}
@media (max-width:640px){
 .dc-img-stage.is-compare{grid-template-columns:minmax(0,1fr)}
 .dc-img-keys{display:none}
 .dc-viewer{height:clamp(220px,46vh,380px)}
 .dc-img-tgroup.is-adj{order:3;flex:1 1 100%;gap:14px}
 .dc-img-tgroup.is-adj .dc-img-range{flex:1}
 .dc-img-range input{width:100%;min-width:0}
 .dc-img-tools{gap:8px 10px;padding:6px}
 .dc-img-tbtn .dc-btn-l{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
 .dc-img-tbtn{min-width:44px;justify-content:center;padding-inline:9px}
}
@container dc-main (max-width:860px){.dc-img-stage.is-compare{grid-template-columns:minmax(0,1fr)}}
@media (pointer:coarse){.dc-img-range,.dc-img-rej summary,.dc-img-hist summary,.dc-img-hbtn{min-height:44px}}
`
