// Patients: find a chart fast. Search by name or ID, filter by provider or medical alert, one row per patient
// with the facts the front desk and the dentist scan for (alerts, next visit, recall, AI drafts to review).
// The table turns into stacked rows when its box is narrow (container query), with each cell's label shown.
import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { Icon } from './icons'
import { Avatar, Button, Chip, PageTitle, SearchField, SelectBox, Switch, cx } from './ui'
import { Empty, Loaded, cleanName, fmtDate, fmtShort, fmtTime, nameOf, toneOf, useApp, useLoad } from './shared'
import type * as T from './types'

function useDebounced<V>(v: V, ms: number) {
  const [d, setD] = useState(v)
  useEffect(() => { const h = setTimeout(() => setD(v), ms); return () => clearTimeout(h) }, [v, ms])
  return d
}
// "/" puts the cursor in the search box, as in most list screens.
function useSlashFocus(ref: RefObject<HTMLInputElement>) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || t?.closest('input,textarea,select,[contenteditable=true]')) return
      e.preventDefault(); ref.current?.focus()
    }
    document.addEventListener('keydown', f); return () => document.removeEventListener('keydown', f)
  }, [ref])
}

export function Patients() {
  const { api, practice, people, go } = useApp()
  const [q, setQ] = useState('')
  const dq = useDebounced(q.trim(), 180)
  const [prov, setProv] = useState('')
  const [alerts, setAlerts] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  useSlashFocus(search)
  const s = useLoad(() => api.patients({ q: dq, provider_id: prov || undefined, has_alert: alerts }), [dq, prov, alerts], { keep: true })
  const filtered = !!dq || !!prov || alerts
  const n = s.data?.patients.length
  const capId = useId()
  return (
    <div className="dc-pts">
      <PageTitle title="Patients" sub={n === undefined ? ' ' : filtered ? `${n} ${n === 1 ? 'patient matches' : 'patients match'}` : `${n} ${n === 1 ? 'patient' : 'patients'}, all synthetic`} />
      <div className="dc-pts-filters" role="search" aria-label="Find a patient">
        <SearchField ref={search} className="dc-pts-q" aria-label="Find a patient by name or ID" placeholder="Search by name or ID" value={q} onChange={e => setQ(e.target.value)} aria-keyshortcuts="/" />
        <SelectBox aria-label="Provider" value={prov} onChange={e => setProv(e.target.value)} className="dc-pts-prov">
          <option value="">All providers</option>
          {practice.providers.map(p => <option key={p.id} value={p.id}>{cleanName(p.name)}</option>)}
        </SelectBox>
        <Switch checked={alerts} onChange={setAlerts} label="Has medical alert" />
      </div>
      <Loaded s={s} rows={8}>{d => d.patients.length === 0 ? <div className="dc-panel">
        {filtered ? <Empty icon="search" title={dq ? `No patient matches “${dq}”.` : 'No patient matches these filters.'} sub="Check the spelling, or search by patient ID (for example P-001)."
          action={<Button onClick={() => { setQ(''); setProv(''); setAlerts(false); search.current?.focus() }}>Clear search and filters</Button>} />
          : <Empty icon="users" title="No patients yet." sub={people.length ? 'Patients appear here once they are added.' : 'This practice has no data yet. The owner can load the test practice from the debug view.'} />}
      </div> : (
        <div className="dc-table-wrap dc-pts-wrap" tabIndex={0} role="region" aria-labelledby={capId}>
          <table className="dc-table dc-pts-table">
            <caption id={capId} className="dc-sr">Patients{filtered ? ', filtered' : ''}</caption>
            <thead><tr>
              <th scope="col">Patient</th><th scope="col">Age</th><th scope="col">Provider</th><th scope="col">Medical alerts</th>
              <th scope="col">Next visit</th><th scope="col">Recall due</th><th scope="col" className="dc-pts-numh">Images</th><th scope="col">AI review</th>
            </tr></thead>
            <tbody>
              {d.patients.map(p => <Row key={p.id} p={p} today={practice.today} people={people} open={() => go(`#/patients/${p.id}`)} />)}
            </tbody>
          </table>
        </div>
      )}</Loaded>
    </div>
  )
}

function Row({ p, today, people, open }: { p: T.PatientRow; today: string; people: T.Person[]; open: () => void }) {
  const overdue = !!p.recall_due && p.recall_due < today
  const tone = toneOf(people, p.primary_provider_id)
  // The preferred name only when it is not simply the first name.
  const nick = p.preferred_name && !cleanName(p.name).startsWith(`${p.preferred_name} `) ? p.preferred_name : null
  return (
    <tr className="is-link" onClick={e => { if (!(e.target as HTMLElement).closest('a,button')) open() }}>
      <th scope="row" className="dc-pts-name">
        <a href={`#/patients/${p.id}`}>{cleanName(p.name)}</a>
        <span className="dc-pts-sub">{nick && <span>“{nick}”</span>}<span className="dc-id">{p.id}</span></span>
      </th>
      <td data-label="Age" className="dc-num">{p.age}</td>
      <td data-label="Provider"><span className="dc-pts-prov-c"><span className={cx('dc-pdot', tone && `dc-prov-${tone}`)} aria-hidden="true" />{nameOf(people, p.primary_provider_id) || 'Not set'}</span></td>
      <td data-label="Medical alerts">{p.alerts ? <Chip tone="alert" icon="alert" solid>{p.alerts} {p.alerts === 1 ? 'alert' : 'alerts'}</Chip> : <span className="dc-meta">None</span>}</td>
      <td data-label="Next visit">{p.next_appointment ? <span className="dc-pts-when"><span>{fmtDate(p.next_appointment.start)}</span> <span className="dc-time">{fmtTime(p.next_appointment.start)}</span></span> : <span className="dc-meta">None booked</span>}</td>
      <td data-label="Recall due">{p.recall_due ? <span className={cx('dc-pts-recall', overdue && 'is-over')}>{overdue && <Icon name="clock" size={14} />}{fmtShort(p.recall_due)}{overdue && <span> · overdue</span>}</span> : <span className="dc-meta">Not set</span>}</td>
      <td data-label="Images" className="dc-num dc-pts-numc">{p.images}</td>
      <td data-label="AI review" className={cx(!p.findings_draft && 'dc-pts-none')}>{p.findings_draft ? <Chip tone="ai" icon="sparkle" dashed>{p.findings_draft} to review</Chip> : <span className="dc-meta">None</span>}</td>
    </tr>
  )
}

// A patient chooser for screens that need one patient first (plans, imaging). Links, so Back works.
export function PatientPicker({ title, sub, to }: { title: string; sub?: string; to: (pid: string) => string }) {
  const { api, people } = useApp()
  const [q, setQ] = useState('')
  const dq = useDebounced(q.trim(), 180)
  const search = useRef<HTMLInputElement>(null)
  useSlashFocus(search)
  const s = useLoad(() => api.patients({ q: dq }), [dq], { keep: true })
  return (
    <div className="dc-pts dc-pts-pick">
      <PageTitle title={title} sub={sub ?? 'Pick a patient.'} />
      <div className="dc-pts-filters" role="search" aria-label="Find a patient">
        <SearchField ref={search} className="dc-pts-q" aria-label="Find a patient by name or ID" placeholder="Search by name or ID" value={q} onChange={e => setQ(e.target.value)} aria-keyshortcuts="/" />
      </div>
      <Loaded s={s} rows={4}>{d => d.patients.length === 0 ? <div className="dc-panel">
        <Empty icon={dq ? 'search' : 'users'} title={dq ? `No patient matches “${dq}”.` : 'No patients yet.'} sub={dq ? 'Check the spelling, or search by patient ID.' : people.length ? undefined : 'This practice has no data yet.'} />
      </div> : <ul className="dc-pts-cards">
        {d.patients.map(p => <li key={p.id}><a className="dc-pts-card" href={to(p.id)}>
          <Avatar name={cleanName(p.name)} tone={toneOf(people, p.primary_provider_id)} />
          <span className="dc-pts-card-t"><b>{cleanName(p.name)}</b><span className="dc-meta"><span className="dc-num">{p.id}</span> · {p.age} · {nameOf(people, p.primary_provider_id) || 'No provider'}</span></span>
          <span className="dc-pts-card-c">
            {p.alerts > 0 && <Chip tone="alert" icon="alert">{p.alerts} {p.alerts === 1 ? 'alert' : 'alerts'}</Chip>}
            {p.findings_draft > 0 && <Chip tone="ai" icon="sparkle" dashed>{p.findings_draft} to review</Chip>}
          </span>
          <Icon name="right" size={18} className="dc-pts-card-go" />
        </a></li>)}
      </ul>}</Loaded>
    </div>
  )
}

export const css = `
.dc-pts{display:flex;flex-direction:column;gap:16px}
.dc-pts-filters{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center}
.dc-pts-q{flex:1 1 18rem;max-width:34rem}
.dc-pts-prov{flex:1 1 12rem;max-width:16rem}
.dc-pts-wrap{container:dc-pts/inline-size}
.dc-pts-table tbody th{font-weight:400;text-align:left}
.dc-pts-name a{color:var(--dc-text);font-weight:700;text-decoration:none;font-size:var(--dc-fs-md)}
.dc-pts-name a:hover{text-decoration:underline;color:var(--dc-text)}
.dc-pts-sub{display:flex;flex-wrap:wrap;gap:2px 8px;font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-pts-table td,.dc-pts-table th{white-space:nowrap}
.dc-pts-numh,.dc-pts-numc{text-align:right!important}
.dc-pts-prov-c{display:inline-flex;align-items:center;gap:7px}
.dc-pts-when{display:inline-flex;flex-wrap:wrap;gap:0 6px;align-items:baseline}
.dc-pts-when>span{white-space:nowrap}
.dc-pts-recall{display:inline-flex;align-items:center;gap:5px}
.dc-pts-recall.is-over{color:var(--dc-warn);font-weight:700}
.dc-pts-table tbody tr.is-link:focus-within>*{background:var(--dc-hover)}
@container dc-pts (width < 760px){
 .dc-pts-table,.dc-pts-table thead,.dc-pts-table tbody,.dc-pts-table tr,.dc-pts-table th,.dc-pts-table td{display:block}
 .dc-pts-table thead{display:none}
 .dc-pts-table tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px;padding:12px 14px;border-bottom:1px solid var(--dc-line)}
 .dc-pts-table tbody tr:last-child{border-bottom:0}
 .dc-pts-table tr>*{padding:0;border:0!important;white-space:normal;text-align:left!important}
 .dc-pts-table th{grid-column:1/-1}
 .dc-pts-table td.dc-pts-none{display:none}
 .dc-pts-table td::before{content:attr(data-label);display:block;font-family:var(--dc-font);font-size:.6875rem;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted);margin-bottom:2px}
}
.dc-pts-cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,22rem),1fr));gap:10px;margin:0;padding:0;list-style:none}
.dc-pts-card{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"a t g" "a c g";align-items:center;gap:4px 12px;padding:12px 14px;border:1px solid var(--dc-line);
 border-radius:12px;background:var(--dc-surface);color:var(--dc-body);text-decoration:none;box-shadow:var(--dc-shadow-sm);min-height:64px}
.dc-root a.dc-pts-card{color:var(--dc-body)}
.dc-pts-card:hover{border-color:var(--dc-brand-line);background:var(--dc-hover)}
.dc-pts-card .dc-avatar{grid-area:a}
.dc-pts-card-t{grid-area:t;display:flex;flex-direction:column;min-width:0}
.dc-pts-card-t b{color:var(--dc-text);overflow-wrap:anywhere}
.dc-pts-card-c{grid-area:c;display:flex;flex-wrap:wrap;gap:4px}
.dc-pts-card-c:empty{display:none}
.dc-pts-card-go{grid-area:g;color:var(--dc-muted)}
`
