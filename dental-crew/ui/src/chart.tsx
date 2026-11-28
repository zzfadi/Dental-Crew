// Patient chart (#/patients/{pid}[/{section}], and #/plans/{pid} for the plan): the patient banner with medical
// alerts on every section, the section links, then the tooth chart, perio, notes, images or plan.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { MarkdownRenderer } from '@kirocrew/app-sdk/ui'
import { toApiError } from './api'
import {
  AiTag, Decide, Decided, Empty, FactLine, Loaded, RunFlow, cleanName, fmtDate, fmtTime, nameOf, plainPaths, useApp, useLoad, viewLabel,
} from './shared'
import { Icon } from './icons'
import { Avatar, Button, Chip, Field, Panel, Segmented, SelectBox, SubNav, Switch, TextArea, TextInput, cx, useFieldCheck } from './ui'
import { ImageGrid, byNewest } from './imaging-parts'
import { TeethSection, teethCss, type PatientData } from './chart-teeth'
import { PerioSection, perioCss } from './chart-perio'
import { PlanSection, planCss } from './chart-plan'
import type * as T from './types'

export type Section = 'chart' | 'perio' | 'notes' | 'images' | 'plan'

const VISIT: Record<string, string> = { consult: 'Consult', exam: 'Exam', hygiene: 'Hygiene', perio: 'Perio care', post_op: 'Post-op check', restorative: 'Restorative', surgery: 'Surgery' }
const NOTE_KIND: Record<string, string> = { admin: 'Admin', clinical: 'Clinical', plan: 'Plan' }
const WRITERS = ['dentist', 'hygienist']
const base = (p: string) => p.split(/[\\/]/).pop() || p
const NEW_NOTE = 'dc-ch-newnote'

export function Chart({ pid, section }: { pid: string; section: Section }) {
  const { api, setFocus } = useApp()
  const s = useLoad(() => api.patient(pid), [pid])
  useEffect(() => { setFocus({ patient_id: pid, image_id: null }) }, [pid, setFocus])
  // useLoad keeps the last answer while the next loads; never show one patient's chart under another's id.
  const cur = s.data?.patient.id === pid ? s : { ...s, data: undefined }
  return (
    <div className="dc-ch">
      <Loaded s={cur} rows={7}>{d => <>
        <Banner d={d} />
        <Sections d={d} pid={pid} section={section} />
        <div className="dc-ch-body" key={pid}>
          {section === 'chart' && <TeethSection d={d} pid={pid} />}
          {section === 'perio' && <PerioSection pc={d.patient.perio_chart} />}
          {section === 'notes' && <Notes d={d} pid={pid} reload={s.reload} />}
          {section === 'images' && <ImageGrid images={d.images} />}
          {section === 'plan' && <PlanSection pid={pid} />}
        </div>
      </>}</Loaded>
    </div>
  )
}

function Banner({ d }: { d: PatientData }) {
  const { practice, people } = useApp()
  const p = d.patient
  const prov = people.find(x => x.id === p.primary_provider_id)
  const next = d.appointments.filter(a => a.start.slice(0, 10) >= practice.today && !['done', 'cancelled', 'no_show'].includes(a.status))
    .sort((a, b) => a.start.localeCompare(b.start))[0]
  const overdue = !!p.recall_due && p.recall_due < practice.today
  const pref = p.preferred_name && p.preferred_name !== p.first_name ? p.preferred_name : null
  return (
    <header className="dc-ch-banner">
      <div className="dc-ch-id">
        <Avatar name={`${p.first_name} ${p.last_name}`} tone={prov?.color} size="lg" />
        <div className="dc-ch-who">
          <div className="dc-eyebrow">Patient chart</div>
          <h1 className="dc-h1">{p.first_name} {p.last_name}{pref && <span className="dc-ch-pref"> goes by {pref}</span>}</h1>
        </div>
      </div>
      <dl className="dc-ch-facts">
        <div><dt>Age</dt><dd className="dc-num">{p.age}</dd></div>
        <div><dt>Patient ID</dt><dd className="dc-id">{p.id}</dd></div>
        <div><dt>Provider</dt><dd>{prov ? cleanName(prov.name) : 'Not set'}</dd></div>
        <div><dt>Insurance</dt><dd>{p.insurance ? cleanName(p.insurance.carrier) : 'None on file'}</dd></div>
        <div><dt>Next visit</dt><dd>{next ? <>{next.start.slice(0, 10) === practice.today ? 'Today' : fmtDate(next.start)} {fmtTime(next.start)} · {VISIT[next.kind] ?? next.kind}</> : 'Not booked'}</dd></div>
        <div className={cx(overdue && 'is-warn')}><dt>Recall due</dt><dd>{p.recall_due ? <>{fmtDate(p.recall_due)}{overdue && <b> · overdue</b>}</> : 'Not set'}</dd></div>
      </dl>
      <ul className="dc-ch-alerts" aria-label="Medical alerts">
        {p.medical_alerts.length ? p.medical_alerts.map(a => <li key={a.text}><Chip tone="alert" solid icon="alert">{a.text}</Chip></li>)
          : <li><Chip tone="muted" icon="check">No medical alerts on file</Chip></li>}
      </ul>
    </header>
  )
}

function Sections({ d, pid, section }: { d: PatientData; pid: string; section: Section }) {
  const noteDrafts = d.patient.notes.filter(n => n.state === 'draft').length
  const imgDrafts = d.images.reduce((n, i) => n + i.findings_draft, 0)
  const wait = (label: string, n: number) => <>{label}{n > 0 && <><span className="dc-sr">, {n} to review</span><span className="dc-count dc-tone-ai" aria-hidden="true">{n}</span></>}</>
  return (
    <SubNav label="Chart sections" className="dc-ch-nav" current={section} items={[
      { key: 'chart', label: 'Chart', href: `#/patients/${pid}`, icon: 'tooth' },
      { key: 'perio', label: 'Perio', href: `#/patients/${pid}/perio`, icon: 'grid' },
      { key: 'notes', label: wait('Notes', noteDrafts), href: `#/patients/${pid}/notes`, icon: 'notes' },
      { key: 'images', label: wait('Images', imgDrafts), href: `#/patients/${pid}/images`, icon: 'image' },
      { key: 'plan', label: 'Plan', href: `#/patients/${pid}/plan`, icon: 'clipboard' },
    ]} />
  )
}

// ---------- notes ----------
function Notes({ d, pid, reload }: { d: PatientData; pid: string; reload: () => void }) {
  const [showRej, setShowRej] = useState(false)
  const notes = useMemo(() => [...d.patient.notes].sort((a, b) => b.date.localeCompare(a.date) || Number(b.state === 'draft') - Number(a.state === 'draft')), [d])
  const rej = notes.filter(n => n.state === 'rejected').length
  const shown = notes.filter(n => showRej || n.state !== 'rejected')
  const files = d.files ?? []
  return (
    <div className="dc-ch-notes">
      <section className="dc-ch-nlist" aria-labelledby="dc-ch-nh">
        <div className="dc-between dc-ch-nbar">
          <h2 id="dc-ch-nh" className="dc-h2">Notes <span className="dc-meta dc-num">{notes.length - rej}</span></h2>
          <div className="dc-row">
            {rej > 0 && <Switch checked={showRej} onChange={setShowRej} label={`Show rejected (${rej})`} />}
            <Button size="sm" variant="ghost" icon="plus" className="dc-ch-jump" onClick={() => document.getElementById(NEW_NOTE)?.focus()}>Write a note</Button>
          </div>
        </div>
        {shown.length === 0 ? <Empty icon="notes" title="No notes yet." sub="Notes the team writes, and drafts Kiro writes, show here newest first." />
          : <ol className="dc-ch-tl">{shown.map(n => <NoteCard key={n.id} n={n} reload={reload} />)}</ol>}
      </section>
      <div className="dc-ch-nside">
        <DraftNote d={d} pid={pid} onDone={reload} />
        <NewNote pid={pid} onSaved={reload} />
      </div>
      {files.length > 0 && <Panel title="Synthetic files on record" icon="notes" className="dc-ch-files" subtitle="Notes and results filed with this patient.">
        <ul className="dc-ch-flist">{files.map(f => <li key={f.path}><span className="dc-num dc-ch-fname">{base(f.path)}</span><span className="dc-meta">{f.type === 'result' ? 'Result' : 'Note'} · {f.labels.replace(/;?\s*patient: P-\d+\s*$/, '')}</span></li>)}</ul>
      </Panel>}
    </div>
  )
}

function NoteCard({ n, reload }: { n: T.Note; reload: () => void }) {
  const { api, user, people, notify } = useApp()
  const [edit, setEdit] = useState(false)
  const [text, setText] = useState(n.text ?? '')
  const [busy, setBusy] = useState(false)
  const x = n as T.Note & { accepted_by?: string | null; accepted_at?: string | null; edited?: boolean }
  const draft = n.state === 'draft', rejected = n.state === 'rejected'
  const ai = n.source === 'agent' || (!n.author_id && draft)
  const who = n.author_id ? nameOf(people, n.author_id) : ai ? 'Kiro' : 'Not recorded'
  const act = async (ok: boolean) => {
    setBusy(true)
    try {
      if (ok) await api.acceptNote(n.id, user.id, edit && text.trim() && text !== n.text ? text : undefined); else await api.rejectNote(n.id, user.id)
      notify(ok ? 'Note accepted' : 'Note rejected', 'success'); setEdit(false); reload()
    } catch (e) { notify(toApiError(e).message, 'error') } finally { setBusy(false) }
  }
  return (
    <li className="dc-ch-tli">
      <article className={cx('dc-panel dc-ch-note', draft && 'dc-draft', rejected && 'is-rejected')} aria-labelledby={`dc-note-${n.id}`}>
        <header className="dc-ch-nhead">
          <span className={cx('dc-ch-kind', `is-${n.kind}`)}>{NOTE_KIND[n.kind] ?? n.kind}</span>
          <h3 id={`dc-note-${n.id}`} className="dc-h3">{n.title}</h3>
          <span className="dc-meta dc-ch-nwhen">{fmtDate(n.date)} · {who}</span>
        </header>
        {draft && <div className="dc-ch-ndraft"><AiTag /><FactLine compact /></div>}
        {edit && draft ? <Field label="Edit the note, then accept it"><TextArea rows={8} value={text} onChange={e => setText(e.target.value)} /></Field>
          : n.text ? <div className="dc-ch-md"><MarkdownRenderer content={plainPaths(n.text)} readOnlyCode /></div>
          : n.path ? <p className="dc-ch-file"><Icon name="notes" size={15} /><span>File on record:</span><span className="dc-num dc-ch-fname">{base(n.path)}</span></p> : null}
        {draft && <div className="dc-ch-nfoot">
          <Decide who={WRITERS} wait="Waiting for the dentist or hygienist" onAccept={() => act(true)} onReject={() => act(false)} busy={busy} size="sm" acceptLabel={edit ? 'Accept edited note' : 'Accept'} about={n.title} />
          {WRITERS.includes(user.role) && (edit ? <Button size="sm" variant="ghost" onClick={() => { setEdit(false); setText(n.text ?? '') }}>Undo edits</Button>
            : n.text && <Button size="sm" variant="ghost" icon="edit" onClick={() => setEdit(true)}>Edit first</Button>)}
        </div>}
        {x.accepted_by && <div className="dc-row"><Decided state="accepted" by={x.accepted_by} at={x.accepted_at} people={people} />{x.edited && <span className="dc-meta">edited before accepting</span>}</div>}
        {rejected && <div className="dc-row"><Chip tone="muted" icon="x">Rejected</Chip><span className="dc-meta">Kept for the record, not part of the chart.</span></div>}
      </article>
    </li>
  )
}

function NewNote({ pid, onSaved }: { pid: string; onSaved: () => void }) {
  const { api, user, notify } = useApp()
  const front = user.role === 'front_desk' || user.role === 'office_manager'
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [kind, setKind] = useState<'clinical' | 'admin'>('clinical')
  const [busy, setBusy] = useState(false)
  const titleRef = useRef<HTMLInputElement>(null), textRef = useRef<HTMLTextAreaElement>(null)
  const titleCheck = useFieldCheck(titleRef, v => (v.trim() ? '' : 'Add a title.'))
  const textCheck = useFieldCheck(textRef, v => (v.trim() ? '' : 'Write the note.'))
  const save = async (e: FormEvent) => {
    e.preventDefault()
    if (!titleCheck.ok() || !textCheck.ok()) return
    setBusy(true)
    try {
      await api.addNote(pid, { user_id: user.id, kind: front ? 'admin' : kind, title: title.trim(), text: text.trim() })
      setTitle(''); setText(''); notify('Note saved', 'success'); onSaved()
    } catch (err) { notify(toApiError(err).message, 'error') } finally { setBusy(false) }
  }
  return (
    <Panel title="New note" icon="edit" className="dc-ch-new">
      <form className="dc-stack dc-ch-form" onSubmit={save}>
        <Field label="Title"><TextInput ref={titleRef} id={NEW_NOTE} value={title} maxLength={120} required aria-invalid={titleCheck.bad} onInvalid={titleCheck.onInvalid}
          onChange={e => { titleCheck.changed(e.target); setTitle(e.target.value) }} placeholder="For example: Called about Thursday" /></Field>
        <Field label="Note"><TextArea ref={textRef} rows={4} value={text} maxLength={4000} required aria-invalid={textCheck.bad} onInvalid={textCheck.onInvalid}
          onChange={e => { textCheck.changed(e.target); setText(e.target.value) }} placeholder="What happened, in a few plain lines" /></Field>
        {front ? <p className="dc-meta">Front office notes are saved as admin notes.</p>
          : <div className="dc-field"><span className="dc-field-l">Type</span><Segmented<'clinical' | 'admin'> label="Note type" size="sm" value={kind} onChange={setKind}
            options={[{ key: 'clinical', label: 'Clinical' }, { key: 'admin', label: 'Admin' }]} /></div>}
        <div className="dc-actions"><Button type="submit" variant="primary" icon="check" busy={busy}>Save note</Button></div>
      </form>
    </Panel>
  )
}

function DraftNote({ d, pid, onDone }: { d: PatientData; pid: string; onDone: () => void }) {
  const { user } = useApp()
  const reads = useMemo(() => d.images.filter(i => i.current_analysis_id).sort(byNewest), [d])
  const [pick, setPick] = useState<string | null>(null)
  const img = reads.find(r => r.image.id === pick) ?? reads[0]
  return (
    <Panel title="Draft with Kiro" icon="sparkle" className="dc-ch-kiro" subtitle="Kiro writes a chart note from an AI read. It stays a draft until the dentist or hygienist accepts it.">
      {!img ? <p className="dc-meta">No AI read on file for this patient yet. Run one in Imaging first.</p> : <>
        {reads.length > 1 ? <Field label="From the AI read of"><SelectBox value={img.image.id} onChange={e => setPick(e.target.value)}>
          {reads.map(r => <option key={r.image.id} value={r.image.id}>{viewLabel(r.image)} · {fmtDate(r.image.taken_on)} · {r.image.id}</option>)}
        </SelectBox></Field> : <p className="dc-meta">From the AI read of the <a href={`#/imaging/${img.image.id}`}>{viewLabel(img.image).replace(/^\w/, c => c.toLowerCase())}, {fmtDate(img.image.taken_on)}</a>.</p>}
        <RunFlow action="draft_note" label="Draft a chart note from the AI read" body={{ patient_id: pid, image_id: img.image.id }}
          sends={[`AI read of ${img.image.id} (result JSON)`]} onDone={onDone}
          disabled={!WRITERS.includes(user.role)} disabledReason="Only the dentist or hygienist can start a draft." />
      </>}
    </Panel>
  )
}

export const css = teethCss + perioCss + planCss + `
.dc-ch{container:dcch/inline-size;display:flex;flex-direction:column;gap:18px;min-width:0}
.dc-ch-body{min-width:0}
.dc-ch-banner{display:grid;grid-template-columns:minmax(0,auto) minmax(0,1fr);grid-template-areas:"id facts" "alerts alerts";gap:12px 28px;align-items:center;
 background:var(--dc-surface);border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);padding:16px 18px;box-shadow:var(--dc-shadow-sm)}
.dc-ch-id{grid-area:id;display:flex;align-items:center;gap:14px;min-width:0}
.dc-ch-who{display:flex;flex-direction:column;gap:2px;min-width:0}
.dc-ch-who .dc-h1{overflow-wrap:anywhere}
.dc-ch-pref{font-size:var(--dc-fs-md);font-weight:500;color:var(--dc-muted);letter-spacing:0}
.dc-ch-facts{grid-area:facts;display:flex;flex-wrap:wrap;gap:8px 24px;justify-content:flex-end}
.dc-ch-facts>div{display:flex;flex-direction:column;gap:0;min-width:0}
.dc-ch-facts dt{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-ch-facts dd{font-size:var(--dc-fs-sm);font-weight:600;color:var(--dc-text)}
.dc-ch-facts .is-warn dd{color:var(--dc-warn)}
.dc-ch-alerts{grid-area:alerts;display:flex;flex-wrap:wrap;gap:6px;border-top:1px solid var(--dc-line);padding-top:12px}
.dc-ch-alerts .dc-chip{font-size:var(--dc-fs-sm);padding-block:3px;white-space:normal;text-align:left}
@container dcch (max-width:860px){
 .dc-ch-banner{grid-template-columns:minmax(0,1fr);grid-template-areas:"id" "alerts" "facts"}
 .dc-ch-alerts{border-top:0;padding-top:0}
 .dc-ch-facts{justify-content:flex-start;gap:8px 20px;border-top:1px solid var(--dc-line);padding-top:12px}
}
@container dcch (max-width:480px){
 .dc-ch-banner{padding:14px;gap:10px}
 .dc-ch-facts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px}
 .dc-ch-id .dc-avatar-lg{width:44px;height:44px;font-size:var(--dc-fs-md)}
}
.dc-ch-nav{margin-top:-4px}
.dc-ch-nav .dc-subnav-a{color:var(--dc-muted)}
.dc-ch-nav .dc-subnav-a:hover,.dc-ch-nav .dc-subnav-a[aria-current=page]{color:var(--dc-text)}
.dc-ch-nav .dc-subnav-a[aria-current=page] .dc-icon{color:var(--dc-brand)}
@container dcch (max-width:396px){
 .dc-ch-nav .dc-subnav-row{gap:0}
 .dc-ch-nav .dc-subnav-a{padding:10px 7px 12px;font-size:var(--dc-fs-xs);gap:4px}
 .dc-ch-nav .dc-subnav-a .dc-icon{display:none}
 .dc-ch-nav .dc-count{min-width:18px;height:18px;padding:0 5px}
}
.dc-ch-notes{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}
@container dcch (min-width:940px){
 .dc-ch-notes{grid-template-columns:minmax(0,1fr) 340px;grid-template-areas:"list side" "list files"}
 .dc-ch-nside{grid-area:side}
 .dc-ch-nlist{grid-area:list}
 .dc-ch-files{grid-area:files}
 .dc-ch-jump{display:none}
}
.dc-ch-nside{display:flex;flex-direction:column;gap:16px;min-width:0}
.dc-ch-nlist{display:flex;flex-direction:column;gap:12px;min-width:0}
.dc-ch-nbar{flex-wrap:wrap;gap:8px}
.dc-ch-nbar .dc-h2 .dc-meta{font-weight:600;margin-left:4px}
.dc-ch-tl{display:flex;flex-direction:column;gap:12px}
.dc-ch-note{gap:10px}
.dc-ch-note.is-rejected{background:var(--dc-sunk);opacity:.85}
.dc-ch-note.is-rejected .dc-ch-md{text-decoration:line-through;text-decoration-color:var(--dc-muted)}
.dc-ch-nhead{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px}
.dc-ch-nhead .dc-h3{flex:1 1 12em;min-width:0}
.dc-ch-nwhen{white-space:nowrap}
.dc-ch-kind{font-size:.6875rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--dc-muted);border:1px solid var(--dc-line-strong);border-radius:5px;padding:0 6px;align-self:center}
.dc-ch-kind.is-clinical{color:var(--dc-info);border-color:var(--dc-info-line);background:var(--dc-info-bg)}
.dc-ch-kind.is-plan{color:var(--dc-brand);border-color:var(--dc-brand-line);background:var(--dc-brand-soft)}
.dc-ch-ndraft{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center}
.dc-ch-md{font-size:var(--dc-fs-sm);color:var(--dc-body);line-height:1.55;min-width:0;overflow-wrap:anywhere}
.dc-ch-md :where(ul,ol){padding-left:1.2em;list-style:disc}
.dc-ch-md :where(p,ul,ol){margin:0 0 .5em}
.dc-ch-file{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;font-size:var(--dc-fs-sm);color:var(--dc-body)}
.dc-ch-file .dc-ch-fname{min-width:0}
.dc-ch-nfoot{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:flex-start;border-top:1px dashed var(--dc-line);padding-top:10px}
.dc-ch-nfoot .dc-decide{flex:1 1 auto}
.dc-ch-form{gap:12px}
.dc-ch-form .dc-seg{align-self:flex-start}
.dc-ch-kiro .dc-runbtn{display:flex;flex-direction:column;align-items:flex-start;gap:6px}
.dc-ch-flist{display:flex;flex-direction:column;gap:8px}
.dc-ch-flist li{display:flex;flex-direction:column;gap:1px;min-width:0}
.dc-ch-fname{font-size:var(--dc-fs-sm);color:var(--dc-text);overflow-wrap:anywhere}
.dc-ch-flist .dc-meta{font-size:var(--dc-fs-xs)}
`
