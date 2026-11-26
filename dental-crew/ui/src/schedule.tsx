// Schedule: one day as a time grid, one column per chair, 15-minute rows (research: front desks read the day by
// operatory). Narrow panes get a list by hour. A visit opens a detail panel beside the grid, or a dialog on
// smaller screens, with the next status step and the chart link.
import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent } from 'react'
import { toApiError } from './api'
import { Icon } from './icons'
import { Avatar, Button, IconButton, PageTitle, Panel, Segmented, cx } from './ui'
import { Empty, ErrorCard, Loading, Shape, addDays, cleanName, errText, fmtDate, fmtLong, fmtTime, nameOf, toneOf, useApp, useLoad } from './shared'
import { ApptChip, DayStepper, apptOf, isClosed, kindLabel, nextOpen, useDayRoute } from './today'
import type * as T from './types'

const SLOT = 15
const clock = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Los_Angeles' })
const minOf = (d: Date | string) => {
  const p = clock.formatToParts(typeof d === 'string' ? new Date(d) : d)
  return Number(p.find(x => x.type === 'hour')?.value ?? 0) % 24 * 60 + Number(p.find(x => x.type === 'minute')?.value ?? 0)
}
const hm = (s: string | undefined, dflt: number) => { const m = s?.match(/^(\d{1,2}):(\d{2})/); return m ? Number(m[1]) * 60 + Number(m[2]) : dflt }
const hourLabel = (min: number) => { const h = Math.floor(min / 60) % 24; return `${((h + 11) % 12) + 1} ${h < 12 ? 'AM' : 'PM'}` }
const weekOf = (d: string): [string, string] => { const w = new Date(`${d}T12:00:00Z`).getUTCDay(); const mon = addDays(d, -((w + 6) % 7)); return [mon, addDays(mon, 6)] }
const endOf = (a: T.Appointment) => new Date(Date.parse(a.start) + a.minutes * 60000).toISOString()
const dayLabel = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' })
const dayNum = (d: string) => Number(d.slice(8, 10))

// Status steps the backend allows (PATCH /appointments/{id}); the forward step is the main button.
const NEXT: Record<string, { to: string; label: string }> = {
  scheduled: { to: 'confirmed', label: 'Confirm' }, unconfirmed: { to: 'confirmed', label: 'Confirm' },
  confirmed: { to: 'checked_in', label: 'Check in' }, checked_in: { to: 'in_chair', label: 'Seat in chair' }, in_chair: { to: 'done', label: 'Mark done' },
}
const SIDE: Record<string, { to: string; label: string; ask: string }[]> = {
  scheduled: [{ to: 'cancelled', label: 'Cancel visit', ask: 'Cancel this visit?' }],
  unconfirmed: [{ to: 'cancelled', label: 'Cancel visit', ask: 'Cancel this visit?' }],
  confirmed: [{ to: 'no_show', label: 'No show', ask: 'Mark this visit as a no show?' }, { to: 'cancelled', label: 'Cancel visit', ask: 'Cancel this visit?' }],
}

function useMedia(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => { const mq = window.matchMedia(q); const f = () => setM(mq.matches); mq.addEventListener('change', f); return () => mq.removeEventListener('change', f) }, [q])
  return m
}

export function Schedule() {
  const { api, practice, people } = useApp()
  const [day, setDay] = useDayRoute('schedule', practice.today)
  const [from, to] = weekOf(day)
  const s = useLoad(() => api.appointments(from, to).then(r => ({ from, list: r.appointments })), [from, to])
  const [sel, setSel] = useState<string | null>(null)
  useEffect(() => setSel(null), [day])
  const data = s.data && s.data.from === from ? s.data : null
  const visits = data ? data.list.filter(a => a.start.startsWith(day)) : []
  const live = visits.filter(a => a.status !== 'cancelled')
  const closed = isClosed(day, practice.practice.closed_dates) && live.length === 0
  const sub = !data ? ' ' : closed ? 'The office is closed.' : `${live.length} ${live.length === 1 ? 'visit' : 'visits'} · ${practice.chairs.length} ${practice.chairs.length === 1 ? 'chair' : 'chairs'}`
  const days = data ? Array.from({ length: 7 }, (_, i) => addDays(from, i)).filter((x, i) => i < 5 || x === day || data.list.some(a => a.start.startsWith(x))) : []
  return (
    <div className="dc-sch">
      <PageTitle eyebrow={day === practice.today ? 'Schedule · Today' : 'Schedule'} title={fmtLong(day)} sub={sub} actions={<DayStepper day={day} today={practice.today} set={setDay} />} />
      {s.error ? <ErrorCard e={s.error} retry={s.reload} /> : !data ? <Loading rows={8} /> : <>
        <div className="dc-sch-bar">
          <Segmented label="Day of the week" size="sm" value={day} onChange={setDay} options={days.map(x => {
            const n = data.list.filter(a => a.start.startsWith(x) && a.status !== 'cancelled').length
            const shut = isClosed(x, practice.practice.closed_dates) && n === 0
            return { key: x, label: <span className="dc-sch-dk">{dayLabel(x)} <span className="dc-num">{dayNum(x)}</span>{shut && <span className="dc-sch-shut"> · closed</span>}</span>, count: shut ? undefined : n, title: shut ? 'Closed' : `${n} ${n === 1 ? 'visit' : 'visits'}` }
          })} />
          {practice.providers.length > 0 && <ul className="dc-sch-legend" aria-label="Legend">
            {practice.providers.map(p => <li key={p.id}><span className={cx('dc-pdot', p.color && `dc-prov-${p.color}`)} aria-hidden="true" />{cleanName(p.name)}</li>)}
            <li><Shape s="accepted" />Confirmed</li><li><Shape s="watch" />Not confirmed</li><li><Icon name="alert" size={13} className="dc-sch-alert" />Medical alert</li>
          </ul>}
        </div>
        {closed ? <Panel><Empty icon="calendar" title={`The office is closed on ${fmtLong(day)}.`} sub="No visits are booked on closed days."
          action={<Button iconRight="right" onClick={() => setDay(nextOpen(day, practice.practice.closed_dates))}>Next open day</Button>} /></Panel>
          : practice.chairs.length === 0 ? <Panel><Empty icon="chair" title="No chairs set up yet." sub={people.length ? 'Add chairs to the practice to see the day by chair.' : 'This practice has no data yet. The owner can load the test practice from the debug view.'} /></Panel>
          : <DayView day={day} visits={visits} sel={sel} setSel={setSel} reload={s.reload} />}
      </>}
    </div>
  )
}

function DayView({ day, visits, sel, setSel, reload }: { day: string; visits: T.Appointment[]; sel: string | null; setSel: (id: string | null) => void; reload: () => void }) {
  const { practice, people } = useApp()
  const narrow = useMedia('(max-width: 1023px)')
  const hours = (practice.practice as { hours?: { open?: string; close?: string } }).hours
  const open = hm(hours?.open, 8 * 60), close = hm(hours?.close, 17 * 60)
  const start = Math.floor(Math.min(open, ...visits.map(a => minOf(a.start))) / 60) * 60
  const end = Math.ceil(Math.max(close, ...visits.map(a => minOf(a.start) + a.minutes)) / 60) * 60
  const rows = Math.max(1, (end - start) / SLOT)
  const chairs: T.Chair[] = [...practice.chairs]
  if (visits.some(a => !practice.chairs.some(c => c.id === a.chair_id))) chairs.push({ id: '', name: 'Other', kind: '' })
  const col = (a: T.Appointment) => Math.max(0, chairs.findIndex(c => c.id === a.chair_id || (!c.id && !practice.chairs.some(x => x.id === a.chair_id))))
  const [now, setNow] = useState(() => minOf(new Date()))
  useEffect(() => { const h = setInterval(() => setNow(minOf(new Date())), 60000); return () => clearInterval(h) }, [])
  const showNow = day === practice.today && now >= start && now < end
  const selA = visits.find(a => a.id === sel) ?? null
  const detailId = useId()
  const hourList = Array.from({ length: (end - start) / 60 }, (_, i) => start + i * 60)
  const byHour = hourList.map(h => [h, visits.filter(a => { const m = minOf(a.start); return m >= h && m < h + 60 })] as const).filter(([, l]) => l.length > 0)
  const early = visits.filter(a => minOf(a.start) < start)

  const block = (a: T.Appointment, list = false) => {
    const st = apptOf(a.status)
    const chair = chairs[col(a)]?.name ?? ''
    return <button key={a.id} type="button" className={cx(list ? 'dc-sch-item' : 'dc-sch-block', `is-${a.status}`, a.minutes <= SLOT && 'is-short', sel === a.id && 'is-sel')}
      data-tone={toneOf(people, a.provider_id) ?? 'grey'} aria-expanded={sel === a.id} aria-controls={sel === a.id ? detailId : undefined}
      style={list ? undefined : { gridColumn: col(a) + 2, gridRow: `${2 + Math.max(0, Math.floor((minOf(a.start) - start) / SLOT))} / span ${Math.max(1, Math.round(a.minutes / SLOT))}` }}
      onClick={() => setSel(sel === a.id ? null : a.id)}>
      <span className="dc-sch-b1"><span className="dc-time">{fmtTime(a.start)}</span><span className="dc-sch-st"><Shape s={st.shape} size={11} />{st.label}</span></span>
      <span className="dc-sch-b2"><span>{a.patient_name ?? a.patient_id}</span>{a.alerts ? <Icon name="alert" size={13} className="dc-sch-alert" /> : null}</span>
      <span className="dc-sch-b3">{kindLabel(a.kind)} · {a.minutes} min{list && chair ? ` · ${chair}` : ''}</span>
      <span className="dc-sr">{list ? '' : `, ${chair}`}{a.alerts ? `, ${a.alerts} medical ${a.alerts === 1 ? 'alert' : 'alerts'}` : ''}</span>
    </button>
  }

  return <div className={cx('dc-sch-day', selA && !narrow && 'has-sel')}>
    <section className="dc-sch-board" aria-label={`Visits on ${fmtLong(day)}`}>
      {visits.length === 0 && <div className="dc-sch-none"><Empty icon="calendar" title="No visits on this day." sub="Nothing is booked yet." /></div>}
      <div className="dc-sch-grid" style={{ '--dc-sch-cols': chairs.length, '--dc-sch-rows': rows } as CSSProperties}>
        <div className="dc-sch-corner" aria-hidden="true" />
        {chairs.map((c, i) => <div key={c.id || 'other'} className="dc-sch-ch" style={{ gridColumn: i + 2 }}><b>{c.name}</b>{c.kind && <span>{c.kind === 'hygiene' ? 'Hygiene' : 'Operatory'}</span>}</div>)}
        {hourList.map(h => <div key={h} className="dc-sch-hour" aria-hidden="true" style={{ gridRow: `${2 + (h - start) / SLOT} / span ${60 / SLOT}` }}><span className="dc-time">{hourLabel(h)}</span></div>)}
        {chairs.map((c, i) => <div key={`l-${c.id || 'other'}`} className="dc-sch-col" aria-hidden="true" style={{ gridColumn: i + 2, gridRow: `2 / span ${rows}` }} />)}
        {visits.map(a => block(a))}
        {showNow && <div className="dc-sch-now" aria-hidden="true" style={{ gridRow: 2 + Math.floor((now - start) / SLOT), marginTop: `calc(var(--dc-sch-row) * ${((now - start) % SLOT) / SLOT})` }}><span /></div>}
      </div>
      {visits.length > 0 && <ol className="dc-sch-list" aria-label="Visits by hour">
        {early.length > 0 && <li><h3 className="dc-sch-lh">Earlier</h3><div className="dc-sch-litems">{early.map(a => block(a, true))}</div></li>}
        {byHour.map(([h, list]) => <li key={h}><h3 className="dc-sch-lh">{hourLabel(h)}</h3><div className="dc-sch-litems">{list.map(a => block(a, true))}</div></li>)}
      </ol>}
    </section>
    {selA && !narrow && <aside className="dc-panel dc-sch-side" id={detailId} aria-label={`Visit: ${selA.patient_name ?? selA.patient_id}`}>
      <Detail a={selA} chair={chairs[col(selA)]?.name ?? ''} close={() => setSel(null)} reload={reload} />
    </aside>}
    {selA && narrow && <DetailDialog id={detailId} a={selA} chair={chairs[col(selA)]?.name ?? ''} close={() => setSel(null)} reload={reload} />}
  </div>
}

function Detail({ a, chair, close, reload, headingId, modal }: { a: T.Appointment; chair: string; close: () => void; reload: () => void; headingId?: string; modal?: boolean }) {
  const { api, user, notify, people } = useApp()
  const [busy, setBusy] = useState<string | null>(null)
  const [ask, setAsk] = useState<{ to: string; label: string; ask: string } | null>(null)
  useEffect(() => setAsk(null), [a.id, a.status])
  const next = NEXT[a.status]
  const name = a.patient_name ?? a.patient_id
  const move = async (to: string) => {
    setBusy(to)
    try { await api.patchAppointment(a.id, { user_id: user.id, status: to }); notify(`${name}: ${apptOf(to).label.toLowerCase()}`, 'success'); setAsk(null); reload() }
    catch (e) { const x = toApiError(e); notify(errText(x.code, x.message), 'error') }
    finally { setBusy(null) }
  }
  const H = modal ? 'h1' : 'h2'
  return <div className="dc-sch-detail">
    <div className="dc-sch-dh">
      <div><div className="dc-eyebrow">Visit</div><H id={headingId} className="dc-h2">{name}</H></div>
      <IconButton icon="x" label="Close visit details" size="sm" onClick={close} />
    </div>
    <dl className="dc-sch-dl">
      <div><dt>When</dt><dd><span className="dc-sch-nw">{fmtDate(a.start)}</span> · <span className="dc-time dc-sch-nw">{fmtTime(a.start)}–{fmtTime(endOf(a))}</span> <span className="dc-meta dc-sch-nw">({a.minutes} min)</span></dd></div>
      <div><dt>Chair</dt><dd>{chair || a.chair_id}</dd></div>
      <div><dt>Provider</dt><dd className="dc-sch-prov"><Avatar name={nameOf(people, a.provider_id)} tone={toneOf(people, a.provider_id)} size="sm" />{nameOf(people, a.provider_id)}</dd></div>
      <div><dt>Visit</dt><dd>{kindLabel(a.kind)}</dd></div>
      <div><dt>Status</dt><dd><ApptChip s={a.status} /></dd></div>
    </dl>
    {a.alerts ? <a className="dc-sch-alertlink" href={`#/patients/${a.patient_id}`}><Icon name="alert" size={16} /><span>{a.alerts} medical {a.alerts === 1 ? 'alert' : 'alerts'}. Read {a.alerts === 1 ? 'it' : 'them'} in the chart.</span></a> : null}
    {a.note && <p className="dc-note"><Icon name="notes" size={16} /><span>{a.note}</span></p>}
    <div className="dc-actions">
      {next && <Button variant="primary" icon="check" busy={busy === next.to} data-autofocus={modal || undefined} onClick={() => move(next.to)}>{next.label}</Button>}
      <a className="dc-btn dc-btn-secondary dc-btn-md" href={`#/patients/${a.patient_id}`}><Icon name="user" size={17} /><span className="dc-btn-l">Open chart</span></a>
    </div>
    {SIDE[a.status] && <div className="dc-sch-side-acts">
      {ask ? <div className="dc-sch-ask" role="group" aria-label={ask.ask}>
        <span>{ask.ask}</span>
        <div className="dc-actions">
          <Button size="sm" variant="secondary" autoFocus onClick={() => setAsk(null)}>Keep visit</Button>
          <Button size="sm" variant="danger" busy={busy === ask.to} onClick={() => move(ask.to)}>{ask.label}</Button>
        </div>
      </div> : <div className="dc-actions">{SIDE[a.status].map(x => <Button key={x.to} size="sm" variant="ghost" onClick={() => setAsk(x)}>{x.label}</Button>)}</div>}
    </div>}
  </div>
}

// Phones and narrow panes: the same detail in a native modal dialog (Esc, back gesture and click outside close it).
function DetailDialog({ id, a, chair, close, reload }: { id: string; a: T.Appointment; chair: string; close: () => void; reload: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const hid = useId()
  const down = useRef(false)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) { d.showModal(); d.querySelector<HTMLElement>('[data-autofocus]')?.focus() }
    return () => { if (d?.open) d.close() }
  }, [])
  // closedby="any" light-dismisses where supported; elsewhere a press and release outside the box closes it.
  const outside = (e: RPointerEvent) => { const r = ref.current!.getBoundingClientRect(); return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom }
  return <dialog ref={ref} id={id} className="dc-sch-dialog" aria-labelledby={hid} {...({ closedby: 'any' } as Record<string, string>)} onClose={close}
    onPointerDown={e => { down.current = outside(e) }} onPointerUp={e => { if (down.current && outside(e) && !('closedBy' in HTMLDialogElement.prototype)) ref.current?.close() }}>
    <Detail a={a} chair={chair} close={() => ref.current?.close()} reload={reload} headingId={hid} modal />
  </dialog>
}

export const css = `
.dc-sch-nw{white-space:nowrap}
.dc-sch{display:flex;flex-direction:column;gap:16px}
.dc-sch-bar{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;justify-content:space-between}
.dc-sch-dk{white-space:nowrap}
.dc-sch-shut{color:var(--dc-muted);font-weight:500}
.dc-sch-legend{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0;padding:0;list-style:none;font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-sch-legend li{display:inline-flex;align-items:center;gap:6px}
.dc-sch-legend .dc-shape{color:var(--dc-text)}
.dc-sch-alert{color:var(--dc-alert);flex:none}
.dc-sch-day{display:grid;grid-template-columns:minmax(0,1fr);gap:16px;align-items:start}
.dc-sch-day.has-sel{grid-template-columns:minmax(0,1fr) minmax(280px,320px)}
.dc-sch-board{container:dc-sch/inline-size;min-width:0;background:var(--dc-surface);border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);box-shadow:var(--dc-shadow-sm);overflow:clip}
.dc-sch-none{border-bottom:1px solid var(--dc-line)}
.dc-sch-grid{--dc-sch-row:1.375rem;display:grid;grid-template-columns:3.75rem repeat(var(--dc-sch-cols),minmax(0,1fr));
 grid-template-rows:auto repeat(var(--dc-sch-rows),var(--dc-sch-row));position:relative}
.dc-sch-corner{grid-row:1;grid-column:1;border-bottom:1px solid var(--dc-line);background:var(--dc-sunk)}
.dc-sch-ch{grid-row:1;display:flex;flex-direction:column;gap:1px;padding:8px 10px;border-bottom:1px solid var(--dc-line);border-left:1px solid var(--dc-line);background:var(--dc-sunk);position:sticky;top:var(--dc-top-h,0px);z-index:2;min-width:0}
.dc-sch-ch b{color:var(--dc-text);font-size:var(--dc-fs-sm)}
.dc-sch-ch span{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-sch-hour{grid-column:1/-1;border-top:1px solid var(--dc-line);padding:2px 8px 0 0;pointer-events:none;
 background:linear-gradient(transparent calc(50% - .5px),color-mix(in oklab,var(--dc-line) 55%,transparent) calc(50% - .5px),color-mix(in oklab,var(--dc-line) 55%,transparent) calc(50% + .5px),transparent calc(50% + .5px)) no-repeat 3.75rem 0/calc(100% - 3.75rem) 100%}
.dc-sch-hour .dc-time{display:block;width:3.75rem;text-align:right;padding-right:8px;font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-sch-col{border-left:1px solid var(--dc-line);pointer-events:none}
.dc-sch-block{--dc-sch-p:var(--dc-p-grey);position:relative;z-index:1;margin:2px 4px;min-width:0;overflow:hidden;display:flex;flex-direction:column;align-items:stretch;gap:1px;text-align:left;
 padding:4px 8px 4px 9px;border:1px solid color-mix(in oklab,var(--dc-sch-p) 38%,transparent);border-left:4px solid var(--dc-sch-p);border-radius:8px;cursor:pointer;
 background:color-mix(in oklab,var(--dc-sch-p) 11%,var(--dc-surface));color:var(--dc-text);font-size:var(--dc-fs-xs);line-height:1.3}
.dc-sch-block:hover{background:color-mix(in oklab,var(--dc-sch-p) 18%,var(--dc-surface))}
.dc-sch-block.is-sel{box-shadow:0 0 0 2px var(--dc-surface),0 0 0 4px var(--dc-sch-p)}
:is(.dc-sch-block,.dc-sch-item)[data-tone=teal]{--dc-sch-p:var(--dc-p-teal)}
:is(.dc-sch-block,.dc-sch-item)[data-tone=violet]{--dc-sch-p:var(--dc-p-violet)}
:is(.dc-sch-block,.dc-sch-item)[data-tone=amber]{--dc-sch-p:var(--dc-p-amber)}
:is(.dc-sch-block,.dc-sch-item):is(.is-cancelled,.is-no_show){border-style:dashed;background:var(--dc-sunk);color:var(--dc-muted)}
:is(.dc-sch-block,.dc-sch-item):is(.is-cancelled,.is-no_show) .dc-sch-b2>span:first-child{text-decoration:line-through}
.dc-sch-b1{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.dc-sch-b1 .dc-time{font-weight:700}
.dc-sch-st{display:inline-flex;align-items:center;gap:4px;color:var(--dc-muted);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.dc-sch-b2{display:flex;align-items:center;gap:5px;font-weight:700;font-size:var(--dc-fs-sm);min-width:0}
.dc-sch-b2>span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dc-sch-b3{color:var(--dc-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dc-sch-block.is-short .dc-sch-b3{display:none}
.dc-sch-now{grid-column:2/-1;align-self:start;height:2px;background:var(--dc-alert);position:relative;z-index:3;pointer-events:none}
.dc-sch-now span{position:absolute;left:-5px;top:-4px;width:10px;height:10px;border-radius:50%;background:var(--dc-alert)}
.dc-sch-list{display:none;margin:0;padding:6px 14px 14px;list-style:none;flex-direction:column;gap:12px}
.dc-sch-lh{margin:8px 0 6px;font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--dc-muted)}
.dc-sch-litems{display:flex;flex-direction:column;gap:8px}
.dc-sch-item{--dc-sch-p:var(--dc-p-grey);display:flex;flex-direction:column;gap:2px;width:100%;text-align:left;padding:10px 12px;border:1px solid var(--dc-line);border-left:4px solid var(--dc-sch-p);
 border-radius:10px;background:var(--dc-surface);color:var(--dc-text);cursor:pointer;font-size:var(--dc-fs-sm);line-height:1.35}
.dc-sch-item:hover{background:var(--dc-hover)}
.dc-sch-item .dc-sch-b2{font-size:var(--dc-fs-md)}
@container dc-sch (width < 520px){.dc-sch-grid{display:none}.dc-sch-list{display:flex}}
.dc-sch-side{position:sticky;top:calc(var(--dc-top-h,86px) + 12px);padding:16px}
.dc-sch-detail{display:flex;flex-direction:column;gap:14px}
.dc-sch-dh{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.dc-sch-dh .dc-h2{margin:0;overflow-wrap:anywhere}
.dc-sch-dl{display:flex;flex-direction:column;gap:8px;margin:0;font-size:var(--dc-fs-sm)}
.dc-sch-dl>div{display:grid;grid-template-columns:5.5rem minmax(0,1fr);gap:8px;align-items:baseline}
.dc-sch-dl dt{color:var(--dc-muted);font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.dc-sch-dl dd{margin:0;color:var(--dc-text)}
.dc-sch-prov{display:flex;align-items:center;gap:6px}
.dc-sch-alertlink{display:flex;gap:8px;align-items:flex-start;padding:9px 11px;border-radius:10px;background:var(--dc-alert-bg);border:1px solid var(--dc-alert-line);font-size:var(--dc-fs-sm);font-weight:600}
.dc-root a.dc-sch-alertlink{color:var(--dc-alert)}
.dc-sch-alertlink .dc-icon{margin-top:2px}
.dc-sch-side-acts{border-top:1px dashed var(--dc-line);padding-top:10px}
.dc-sch-ask{display:flex;flex-direction:column;gap:8px;font-size:var(--dc-fs-sm);font-weight:600;color:var(--dc-text)}
.dc-sch-dialog{width:min(30rem,calc(100% - 24px));max-height:calc(100dvh - 32px);border:1px solid var(--dc-line);border-radius:16px;padding:18px;background:var(--dc-raised);color:var(--dc-body);box-shadow:var(--dc-shadow-lg)}
.dc-sch-dialog:modal{overscroll-behavior:contain}
.dc-sch-dialog::backdrop{background:color-mix(in oklab,var(--dc-text,black) 55%,transparent);overflow:hidden;overscroll-behavior:contain}
.dc-dark .dc-sch-dialog::backdrop{background:color-mix(in oklab,var(--dc-bg,black) 75%,transparent)}
@media (max-width:640px){.dc-sch-bar{flex-direction:column;align-items:stretch}.dc-sch-bar .dc-seg{align-self:flex-start}}
`
