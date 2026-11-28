// Today: the morning huddle. Medical alerts first, then what needs a person (ordered for their role), then the
// day by chair, then a look at the next open day. Research: a huddle checks alerts, unconfirmed visits and open
// work before the first patient sits down.
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { toApiError } from './api'
import { Icon, type IconName } from './icons'
import { Button, Chip, Count, Dot, IconButton, PageTitle, Panel, cx, type Tone } from './ui'
import { Empty, Loaded, Shape, addDays, errText, fmtDate, fmtLong, fmtTime, nameOf, toneOf, useApp, useLoad } from './shared'
import type * as T from './types'

// Visit kinds and appointment states, shared with the schedule.
const KIND: Record<string, string> = { hygiene: 'Hygiene', exam: 'Exam', restorative: 'Restorative', consult: 'Consult', perio: 'Gum care', post_op: 'Post-op check', surgery: 'Surgery' }
export const kindLabel = (k: string) => KIND[k] ?? k.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase())
export interface ApptLook { label: string; shape: string; tone: Tone }
const APPT: Record<string, ApptLook> = {
  scheduled: { label: 'Not confirmed', shape: 'watch', tone: 'warn' },
  unconfirmed: { label: 'Not confirmed', shape: 'watch', tone: 'warn' },
  confirmed: { label: 'Confirmed', shape: 'accepted', tone: 'ok' },
  checked_in: { label: 'Checked in', shape: 'done', tone: 'info' },
  in_chair: { label: 'In chair', shape: 'done', tone: 'done' },
  done: { label: 'Done', shape: 'done', tone: 'muted' },
  no_show: { label: 'No show', shape: 'rejected', tone: 'alert' },
  cancelled: { label: 'Cancelled', shape: 'rejected', tone: 'muted' },
}
export const apptOf = (s: string): ApptLook => APPT[s] ?? { label: s.replace(/_/g, ' '), shape: 'dot', tone: 'neutral' }
export const ApptChip = ({ s }: { s: string }) => { const a = apptOf(s); return <span className={`dc-chip dc-tone-${a.tone}`}><Shape s={a.shape} /><span>{a.label}</span></span> }

// Days: weekends and the practice's closed dates have no visits.
const weekend = (d: string) => { const w = new Date(`${d}T12:00:00Z`).getUTCDay(); return w === 0 || w === 6 }
export const isClosed = (d: string, closed: string[]) => weekend(d) || closed.includes(d)
export const nextOpen = (d: string, closed: string[]) => { let x = addDays(d, 1); for (let i = 0; i < 14 && isClosed(x, closed); i++) x = addDays(x, 1); return x }

// The day lives in the address (#/today/2026-11-24), so Back from a chart returns to the same day.
// replaceState keeps one history entry per screen; a nav click to #/today resets to the practice's today.
export function useDayRoute(screen: 'today' | 'schedule', today: string): [string, (d: string) => void] {
  const read = useCallback(() => window.location.hash.match(new RegExp(`^#/${screen}/(\\d{4}-\\d{2}-\\d{2})`))?.[1] ?? today, [screen, today])
  const [day, setDay] = useState(read)
  useEffect(() => {
    const f = () => { if (new RegExp(`^#/${screen}(/|$|\\?)`).test(window.location.hash)) setDay(read()) }
    window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f)
  }, [screen, read])
  const set = useCallback((d: string) => {
    setDay(d)
    const h = d === today ? `#/${screen}` : `#/${screen}/${d}`
    if (window.location.hash !== h) history.replaceState(history.state, '', h)
  }, [screen, today])
  return [day, set]
}

export function DayStepper({ day, today, set }: { day: string; today: string; set: (d: string) => void }) {
  return (
    <div className="dc-hud-step" role="group" aria-label="Change day">
      <IconButton icon="left" label="Previous day" variant="secondary" onClick={() => set(addDays(day, -1))} />
      <Button variant={day === today ? 'quiet' : 'secondary'} aria-pressed={day === today} onClick={() => set(today)}>Today</Button>
      <IconButton icon="right" label="Next day" variant="secondary" onClick={() => set(addDays(day, 1))} />
    </div>
  )
}

const FLAG: Record<string, { label: string; tone: Tone; icon: IconName; dashed?: boolean }> = {
  new_image: { label: 'New X-ray', tone: 'info', icon: 'image' },
  ai_draft: { label: 'AI read to review', tone: 'ai', icon: 'sparkle', dashed: true },
  plan_today: { label: 'Open treatment plan', tone: 'treat', icon: 'clipboard' },
  recall_due: { label: 'Recall due', tone: 'info', icon: 'history' },
}

export function Today() {
  const { api, practice } = useApp()
  const [date, setDate] = useDayRoute('today', practice.today)
  const s = useLoad(() => api.huddle(date), [date])
  const h = s.data && s.data.date === date ? s.data : null
  const stale = !!s.data && !h
  const first = h && !h.closed && h.appointments.length ? h.appointments[0].appointment.start : null
  const sub = !h ? ' ' : h.closed ? 'No visits. The office is closed.'
    : h.appointments.length ? `${h.appointments.length} ${h.appointments.length === 1 ? 'visit' : 'visits'}, first at ${fmtTime(first!)}` : 'No visits booked.'
  return (
    <div className="dc-hud">
      <PageTitle eyebrow={date === practice.today ? 'Morning huddle · Today' : 'Huddle'} title={fmtLong(date)} sub={sub}
        actions={<DayStepper day={date} today={practice.today} set={setDate} />} />
      <Loaded s={s} rows={6}>{d => {
        const data = h ?? d
        if (data.closed) return <Panel><Empty icon="calendar" title={date === practice.today ? 'The office is closed today.' : `The office is closed on ${fmtLong(date)}.`}
          sub="Pick another day to see its visits."
          action={<div className="dc-actions">
            {date !== practice.today && <Button onClick={() => setDate(practice.today)}>Back to today</Button>}
            <Button variant="secondary" iconRight="right" onClick={() => setDate(nextOpen(date, practice.practice.closed_dates))}>Next open day</Button>
          </div>} /></Panel>
        return <div className={cx('dc-hud-body', stale && 'is-stale')} aria-busy={stale || undefined}>
          <Huddle h={data} date={date} setDate={setDate} reload={s.reload} />
        </div>
      }}</Loaded>
    </div>
  )
}

function Huddle({ h, date, setDate, reload }: { h: T.Huddle; date: string; setDate: (d: string) => void; reload: () => void }) {
  const { api, practice, people, user, notify } = useApp()
  const [busy, setBusy] = useState<string | null>(null)
  const rows = h.appointments
  const names = new Map(rows.map(r => [r.patient.id, r.patient.name]))
  const alerts = rows.filter(r => r.alerts.length > 0)
  const unconfirmed = rows.filter(r => ['unconfirmed', 'scheduled'].includes(r.appointment.status))
  const today = date === practice.today
  const toAlerts = () => {
    const el = document.getElementById('dc-hud-alerts')
    el?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    el?.focus({ preventScroll: true })
  }

  const confirm = async (a: T.Appointment, name: string) => {
    setBusy(a.id)
    try { await api.patchAppointment(a.id, { user_id: user.id, status: 'confirmed' }); notify(`${name}: visit confirmed`, 'success'); reload() }
    catch (e) { const x = toApiError(e); notify(errText(x.code, x.message), 'error') }
    finally { setBusy(null) }
  }

  // Needs you: every open item, ordered for the person's role.
  const ai = h.needs_you.filter(n => n.kind === 'ai_draft')
  const claims = h.needs_you.filter(n => n.kind === 'claim_draft')
  const msgs = h.needs_you.filter(n => n.kind === 'message_draft')
  const blocks: Record<string, ReactNode[]> = {
    ai: ai.map(n => <Need key={`ai-${n.image_id}`} icon="sparkle" tone="ai"
      text={<><strong>{n.patient_name ?? n.patient_id}</strong> · {n.count} {n.count === 1 ? 'finding' : 'findings'} to review on the {n.image_type === 'photo' ? 'photo' : 'X-ray'}{n.taken_on ? ` from ${fmtDate(n.taken_on)}` : ''}</>}
      ids={`${n.patient_id} · ${n.image_id}`} action={<a className="dc-btn dc-btn-secondary dc-btn-sm" href={`#/imaging/${n.image_id}`}>Review</a>} />),
    claim: claims.map(n => <Need key={`cl-${n.claim_id}`} icon="claim" tone="ai"
      text={<>Claim <span className="dc-num">{n.claim_id}</span> packet draft{n.patient_id && names.get(n.patient_id) ? <> for <strong>{names.get(n.patient_id)}</strong></> : null}</>}
      sub="The dentist accepts it before it can be sent." action={<a className="dc-btn dc-btn-secondary dc-btn-sm" href={`#/claims/${n.claim_id}`}>Open</a>} />),
    message: msgs.map(n => <Need key={`m-${n.message_id}`} icon="message" tone="info"
      text={<>Post-op message <span className="dc-num">{n.message_id}</span>{n.patient_id && names.get(n.patient_id) ? <> for <strong>{names.get(n.patient_id)}</strong></> : null}</>}
      sub="Needs a draft or a decision." action={<a className="dc-btn dc-btn-secondary dc-btn-sm" href={`#/messages/${n.message_id}`}>Open</a>} />),
    confirm: unconfirmed.map(r => <Need key={`c-${r.appointment.id}`} icon="clock" tone="warn"
      text={<><strong>{r.patient.name}</strong> · {fmtTime(r.appointment.start)} visit not confirmed</>}
      action={<Button size="sm" busy={busy === r.appointment.id} onClick={() => confirm(r.appointment, r.patient.name)}>Confirm</Button>} />),
  }
  const order = user.role === 'dentist' ? ['ai', 'claim', 'message', 'confirm'] : user.role === 'hygienist' ? ['ai', 'message', 'confirm', 'claim'] : ['confirm', 'claim', 'message', 'ai']
  const needs = order.flatMap(k => blocks[k])

  const chairs: T.Chair[] = [...practice.chairs]
  if (rows.some(r => !practice.chairs.some(c => c.id === r.appointment.chair_id))) chairs.push({ id: '', name: 'Other', kind: '' })
  const stats: { n: number; label: string; icon: IconName; tone: Tone; href?: string; onClick?: () => void; cls?: string; title?: string }[] = [
    { n: h.stats.appointments, label: h.stats.appointments === 1 ? 'Visit' : 'Visits', icon: 'calendar', tone: 'accent', href: today ? '#/schedule' : `#/schedule/${date}` },
    { n: h.stats.unconfirmed, label: 'Not confirmed', icon: 'clock', tone: 'warn', href: today ? '#/schedule' : `#/schedule/${date}` },
    { n: h.stats.alerts, label: h.stats.alerts === 1 ? 'Medical alert' : 'Medical alerts', icon: 'alert', tone: 'alert', onClick: alerts.length ? toAlerts : undefined },
    { n: h.stats.ai_drafts, label: 'Findings to review', icon: 'sparkle', tone: 'ai', href: '#/imaging', cls: 'dc-stat-review', title: 'AI findings the dentist has not accepted or rejected yet, for patients seen this day.' },
    { n: h.stats.claims_to_review, label: 'Claims to review', icon: 'claim', tone: 'ai', href: '#/claims' },
    { n: h.stats.recalls_due, label: 'Recalls due', icon: 'history', tone: 'info', href: '#/messages' },
  ]

  // A day with nothing to count (a fresh install, an empty day) skips the row of zeros.
  return <>
    {stats.some(x => x.n > 0) && <ul className="dc-hud-sum" aria-label="Day summary">
      {stats.map(x => {
        const inner = <><Icon name={x.icon} size={17} /><b className="dc-num">{x.n}</b><span>{x.label}</span></>
        const cls = cx('dc-hud-stat', x.cls, x.n === 0 && 'is-zero')
        return <li key={x.label}>{x.href ? <a className={cls} data-tone={x.tone} href={x.href} title={x.title}>{inner}</a>
          : x.onClick ? <button type="button" className={cls} data-tone={x.tone} onClick={x.onClick} title={x.title}>{inner}</button>
          : <span className={cls} data-tone={x.tone} title={x.title}>{inner}</span>}</li>
      })}
    </ul>}
    <div className="dc-hud-grid">
      <div className="dc-stack">
        {alerts.length > 0 && <section className="dc-panel dc-hud-alerts" id="dc-hud-alerts" tabIndex={-1} aria-labelledby="dc-hud-alerts-h">
          <header className="dc-panel-h"><div className="dc-panel-t"><span className="dc-panel-i"><Icon name="alert" size={17} /></span>
            <div><h2 id="dc-hud-alerts-h" className="dc-h2">Medical alerts</h2><p className="dc-panel-sub">Read these before each patient sits down.</p></div></div></header>
          <ul className="dc-hud-alist">
            {alerts.map(r => <li key={r.appointment.id}>
              <span className="dc-time">{fmtTime(r.appointment.start)}</span>
              <a className="dc-hud-aname" href={`#/patients/${r.patient.id}`}>{r.patient.name}</a>
              <span className="dc-hud-atexts">{r.alerts.map(x => <span key={x.text} className={cx('dc-hud-alert', x.severity === 'high' && 'is-high')}><Icon name="alert" size={14} />{x.text}</span>)}</span>
            </li>)}
          </ul>
        </section>}
        <Panel title="Visits by chair" icon="chair" subtitle={rows.length ? `${rows.length} ${rows.length === 1 ? 'visit' : 'visits'} across ${practice.chairs.length} ${practice.chairs.length === 1 ? 'chair' : 'chairs'}` : undefined} className="dc-hud-day">
          {rows.length === 0 ? <Empty icon="calendar" title={today ? 'No visits today.' : `No visits on ${fmtLong(date)}.`}
            sub={people.length ? 'Nothing is booked for this day.' : 'This practice has no patients or staff yet.'} /> :
            <div className="dc-hud-chairs">
              {chairs.map(c => {
                const list = rows.filter(r => c.id ? r.appointment.chair_id === c.id : !practice.chairs.some(x => x.id === r.appointment.chair_id))
                return <section key={c.id || 'other'} className="dc-hud-chair" aria-label={`${c.name}, ${list.length} ${list.length === 1 ? 'visit' : 'visits'}`}>
                  <h3 className="dc-hud-chair-h"><span>{c.name}</span>{c.kind && <span className="dc-meta">{c.kind === 'hygiene' ? 'Hygiene' : 'Operatory'}</span>}<Count n={list.length} /></h3>
                  {list.length ? <ol className="dc-hud-visits">{list.map(r => <Visit key={r.appointment.id} r={r} />)}</ol> : <p className="dc-meta dc-hud-free">No visits in this chair.</p>}
                </section>
              })}
            </div>}
        </Panel>
      </div>
      <div className="dc-stack">
        <Panel title="Needs you" icon="flag" subtitle={`Ordered for ${user.role === 'dentist' ? 'a dentist' : user.role === 'hygienist' ? 'a hygienist' : 'the front office'}.`}
          actions={needs.length ? <Count n={needs.length} tone="accent" label={`${needs.length} open items`} /> : undefined} className="dc-hud-needp">
          <div className="dc-needs">
            {needs.length ? <ul className="dc-hud-needs">{needs}</ul> : <p className="dc-meta">Nothing waiting. Nice work.</p>}
          </div>
        </Panel>
        <NextDay date={date} setDate={setDate} />
      </div>
    </div>
  </>
}

function Need({ icon, tone, text, sub, ids, action }: { icon: IconName; tone: Tone; text: ReactNode; sub?: ReactNode; ids?: string; action: ReactNode }) {
  return <li className="dc-hud-need">
    <span className="dc-hud-need-i" data-tone={tone}><Icon name={icon} size={16} /></span>
    <span className="dc-hud-need-b">
      <span className="dc-hud-need-t">{text}</span>
      {ids && <span className="dc-meta dc-need-ids">{ids}</span>}
      {sub && <span className="dc-meta">{sub}</span>}
    </span>
    {action}
  </li>
}

function Visit({ r }: { r: T.Huddle['appointments'][number] }) {
  const { people } = useApp()
  const a = r.appointment
  const flags = r.flags.filter(f => f !== 'unconfirmed' && FLAG[f])
  return <li className="dc-hud-visit" data-tone={toneOf(people, a.provider_id) ?? 'grey'}>
    <div className="dc-hud-vtop"><span className="dc-time">{fmtTime(a.start)}</span><span className="dc-meta dc-num">{a.minutes} min</span><ApptChip s={a.status} /></div>
    <div className="dc-hud-vname"><a href={`#/patients/${r.patient.id}`}>{r.patient.name}</a> <span className="dc-meta">{r.patient.age}</span></div>
    <div className="dc-meta dc-hud-vmeta">{kindLabel(a.kind)}<Dot />{nameOf(people, a.provider_id)}</div>
    {a.note && <div className="dc-meta dc-hud-vnote">{a.note}</div>}
    {(r.alerts.length > 0 || flags.length > 0) && <div className="dc-hud-flags">
      {r.alerts.map(x => <Chip key={x.text} tone="alert" icon="alert" solid={x.severity === 'high'}>{x.text}</Chip>)}
      {flags.map(f => <Chip key={f} tone={FLAG[f].tone} icon={FLAG[f].icon} dashed={FLAG[f].dashed}>{FLAG[f].label}</Chip>)}
    </div>}
  </li>
}

// The next open day at a glance, so the front desk can confirm tomorrow before closing.
function NextDay({ date, setDate }: { date: string; setDate: (d: string) => void }) {
  const { api, practice } = useApp()
  const next = nextOpen(date, practice.practice.closed_dates)
  const s = useLoad(() => api.huddle(next), [next])
  const d = s.data && s.data.date === next ? s.data : null
  return <Panel title={next === addDays(date, 1) ? 'Tomorrow' : 'Next open day'} subtitle={fmtLong(next)} icon="calendar" className="dc-hud-next">
    {s.error ? <p className="dc-meta">Could not load that day. {errText(s.error.code, s.error.message)}</p>
      : !d ? <div className="dc-loading" aria-busy="true" aria-label="Loading"><div className="dc-sk dc-sk-row" /></div>
      : d.stats.appointments === 0 ? <p className="dc-meta">No visits booked yet.</p>
      : <ul className="dc-hud-nlist">
        <li><b className="dc-num">{d.stats.appointments}</b> {d.stats.appointments === 1 ? 'visit' : 'visits'}</li>
        <li className={cx(d.stats.unconfirmed > 0 && 'is-warn')}><b className="dc-num">{d.stats.unconfirmed}</b> not confirmed</li>
        <li className={cx(d.stats.alerts > 0 && 'is-alert')}><b className="dc-num">{d.stats.alerts}</b> {d.stats.alerts === 1 ? 'medical alert' : 'medical alerts'}</li>
      </ul>}
    <div className="dc-actions">
      <Button size="sm" iconRight="right" onClick={() => setDate(next)}>Open that huddle</Button>
      <a className="dc-btn dc-btn-sm" href={`#/schedule/${next}`}><Icon name="calendar" size={15} />Schedule</a>
    </div>
  </Panel>
}

export const css = `
.dc-hud{display:flex;flex-direction:column;gap:18px;container:dc-hud/inline-size}
.dc-hud-step{display:inline-flex;gap:6px;align-items:center}
.dc-hud-body{display:flex;flex-direction:column;gap:18px;transition:opacity .15s}
.dc-hud-body.is-stale{opacity:.55}
.dc-hud-sum{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
.dc-hud-stat{display:inline-flex;align-items:center;gap:8px;min-height:42px;padding:6px 14px 6px 11px;border:1px solid var(--dc-line);border-radius:999px;
 background:var(--dc-surface);color:var(--dc-body);text-decoration:none;font:inherit;font-size:var(--dc-fs-sm);font-weight:600;line-height:1.2;cursor:pointer;box-shadow:var(--dc-shadow-sm)}
span.dc-hud-stat{cursor:default}
.dc-root a.dc-hud-stat{color:var(--dc-body)}
.dc-hud-stat:is(a,button):hover{border-color:var(--dc-line-strong);background:var(--dc-hover);color:var(--dc-text)}
.dc-hud-stat b{font-size:var(--dc-fs-lg);line-height:1;color:var(--dc-text)}
.dc-hud-stat .dc-icon{color:var(--dc-hud-c,var(--dc-muted))}
.dc-hud-stat[data-tone=accent]{--dc-hud-c:var(--dc-brand)}
.dc-hud-stat[data-tone=warn]{--dc-hud-c:var(--dc-warn)}
.dc-hud-stat[data-tone=alert]{--dc-hud-c:var(--dc-alert)}
.dc-hud-stat[data-tone=ai]{--dc-hud-c:var(--dc-ai)}
.dc-hud-stat[data-tone=info]{--dc-hud-c:var(--dc-info)}
.dc-hud-stat:not(.is-zero)[data-tone=alert]{border-color:var(--dc-alert-line);background:var(--dc-alert-bg)}
.dc-hud-stat:not(.is-zero)[data-tone=warn]{border-color:var(--dc-warn-line)}
.dc-hud-stat:not(.is-zero)[data-tone=ai]{border-color:var(--dc-ai-line);border-style:dashed}
.dc-hud-stat.is-zero{box-shadow:none;background:transparent}
.dc-hud-stat.is-zero b,.dc-hud-stat.is-zero .dc-icon{color:var(--dc-muted)}
.dc-hud-grid{display:grid;grid-template-columns:minmax(0,2fr) minmax(300px,1fr);gap:18px;align-items:start}
@container dc-hud (width < 900px){.dc-hud-grid{grid-template-columns:minmax(0,1fr)}}
.dc-hud-alerts{border-color:var(--dc-alert-line);background:linear-gradient(180deg,var(--dc-alert-bg),var(--dc-surface) 80%)}
.dc-hud-alerts .dc-panel-i{background:var(--dc-alert);color:var(--dc-surface)}
.dc-hud-alerts:focus{outline:none}
.dc-hud-alerts:focus-visible{outline:2px solid var(--dc-alert);outline-offset:2px}
.dc-hud-alist{display:flex;flex-direction:column;margin:0;padding:0;list-style:none}
.dc-hud-alist li{display:grid;grid-template-columns:5.5rem minmax(0,12rem) minmax(0,1fr);gap:6px 12px;align-items:baseline;padding:9px 0;border-top:1px solid var(--dc-alert-line)}
.dc-hud-alist li:first-child{border-top:0;padding-top:0}
.dc-hud-alist .dc-time{font-weight:700;color:var(--dc-text)}
.dc-hud-aname{font-weight:700;color:var(--dc-text)!important}
.dc-hud-atexts{display:flex;flex-wrap:wrap;gap:4px 14px}
.dc-hud-alert{display:inline-flex;gap:6px;align-items:flex-start;color:var(--dc-text);font-weight:600}
.dc-hud-alert .dc-icon{color:var(--dc-alert);margin-top:3px}
.dc-hud-alert.is-high{color:var(--dc-alert)}
@container dc-hud (width < 560px){.dc-hud-alist li{grid-template-columns:auto minmax(0,1fr)}.dc-hud-atexts{grid-column:1/-1}}
.dc-hud-chairs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:14px;align-items:start}
.dc-hud-chair{display:flex;flex-direction:column;gap:8px;min-width:0}
.dc-hud-chair-h{display:flex;align-items:center;gap:8px;font-size:var(--dc-fs-sm);font-weight:700;color:var(--dc-text);margin:0;padding-bottom:6px;border-bottom:1px solid var(--dc-line)}
.dc-hud-chair-h .dc-count{margin-left:auto}
.dc-hud-visits{display:flex;flex-direction:column;gap:8px;margin:0;padding:0;list-style:none}
.dc-hud-free{padding:8px 0}
.dc-hud-visit{--dc-hud-p:var(--dc-p-grey);display:flex;flex-direction:column;gap:4px;padding:10px 12px;border:1px solid var(--dc-line);border-left:4px solid var(--dc-hud-p);border-radius:10px;background:var(--dc-surface);min-width:0}
.dc-hud-visit[data-tone=teal]{--dc-hud-p:var(--dc-p-teal)}
.dc-hud-visit[data-tone=violet]{--dc-hud-p:var(--dc-p-violet)}
.dc-hud-visit[data-tone=amber]{--dc-hud-p:var(--dc-p-amber)}
.dc-hud-vtop{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}
.dc-hud-vtop .dc-time{font-weight:700;color:var(--dc-text)}
.dc-hud-vtop .dc-chip{margin-left:auto}
.dc-hud-vname{font-weight:700;font-size:var(--dc-fs-md);line-height:1.3;overflow-wrap:anywhere}
.dc-hud-vname a{color:var(--dc-text);text-decoration:none}
.dc-hud-vname a:hover{text-decoration:underline;color:var(--dc-text)}
.dc-hud-vmeta{display:flex;flex-wrap:wrap;align-items:center}
.dc-hud-vnote{font-style:italic}
.dc-hud-flags{display:flex;flex-wrap:wrap;gap:4px;margin-top:2px}
.dc-hud-flags .dc-chip{white-space:normal;text-align:left}
.dc-hud-needs{display:flex;flex-direction:column;margin:0;padding:0;list-style:none}
.dc-hud-need{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:10px 0;border-top:1px solid var(--dc-line)}
.dc-hud-need:first-child{border-top:0;padding-top:0}
.dc-hud-need-i{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:var(--dc-sunk);color:var(--dc-muted);border:1px solid var(--dc-line)}
.dc-hud-need-i[data-tone=ai]{background:var(--dc-ai-bg);color:var(--dc-ai);border:1px dashed var(--dc-ai-line)}
.dc-hud-need-i[data-tone=warn]{background:var(--dc-warn-bg);color:var(--dc-warn);border-color:var(--dc-warn-line)}
.dc-hud-need-i[data-tone=info]{background:var(--dc-info-bg);color:var(--dc-info);border-color:var(--dc-info-line)}
.dc-hud-need-b{display:flex;flex-direction:column;gap:2px;min-width:0}
.dc-hud-need-t{color:var(--dc-text);font-size:var(--dc-fs-sm);line-height:1.4;overflow-wrap:anywhere}
.dc-need-ids{font-family:var(--dc-num);font-size:var(--dc-fs-xs)}
.dc-hud-nlist{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0;padding:0;list-style:none;font-size:var(--dc-fs-sm)}
.dc-hud-nlist b{font-size:var(--dc-fs-lg);color:var(--dc-text);margin-right:2px}
.dc-hud-nlist .is-warn b{color:var(--dc-warn)}
.dc-hud-nlist .is-alert b{color:var(--dc-alert)}
@media (max-width:640px){.dc-hud-sum{gap:6px}.dc-hud-stat{min-height:44px;padding:6px 12px 6px 10px}}
@container dc-hud (width < 560px){.dc-hud-sum{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.dc-hud-sum>li{display:flex;min-width:0}.dc-hud-sum .dc-hud-stat{flex:1;min-width:0;border-radius:12px}}
`
