// Front-office screens: Today, Schedule, Patients, Treatment plan, About.
import { useState } from 'react'
import { useAppInfo } from '@kirocrew/app-sdk'
import { Btn, Card, InfoTip, Input, MarkdownRenderer, SearchInput, SegmentedControl, StatCard, Toggle } from '@kirocrew/app-sdk/ui'
import factLabelMd from '../../../docs/FACT-LABEL.md?raw'
import manifestMd from '../../../test-data/MANIFEST.md?raw'
import { plainPaths, DEMO_ROLES, LibraryButton, SUPPORTED_BACKENDS, healthNotes, authorOf, errText, Empty, FactLine, Loaded, NOTICE, Status, Tooth, fmtDate, fmtTime, money, nameOf, toothLabel, useApp, useLoad } from './shared'
import { toApiError } from './api'
import type * as T from './types'

const addDays = (d: string, n: number) => { const x = new Date(`${d}T12:00:00`); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10) }
const FLAG: Record<string, string> = { unconfirmed: 'Not confirmed', new_image: 'New X-ray', ai_draft: 'To review', plan_today: 'Plan', recall_due: 'Recall due' }

export function Today() {
  const { api, practice, go } = useApp()
  const [date, setDate] = useState(practice.today)
  const s = useLoad(() => api.huddle(date), [date])
  return (
    <>
      <div className="dc-toolbar">
        <h2 className="dc-h2">{fmtDate(date)}</h2>
        <div className="dc-actions">
          <Btn aria-label="Day before" onClick={() => setDate(addDays(date, -1))}>◀</Btn>
          <Btn onClick={() => setDate(practice.today)}>Today</Btn>
          <Btn aria-label="Next day" onClick={() => setDate(addDays(date, 1))}>▶</Btn>
        </div>
      </div>
      <Loaded s={s} rows={6}>{h => h.closed ? <Empty icon="🌙" title="The office is closed today." action={<Btn onClick={() => setDate(practice.today)}>Back to Monday</Btn>} /> : <>
        <div className="dc-stats">
          <StatCard label="Visits" value={h.stats.appointments} />
          <StatCard label="Not confirmed" value={h.stats.unconfirmed} onClick={() => go('#/schedule')} />
          <StatCard label="Medical alerts" value={h.stats.alerts} />
          <div className="dc-stat-tip dc-stat-review"><StatCard label="Findings to review" value={h.stats.ai_drafts} accent /><InfoTip text="AI findings the dentist has not accepted or rejected yet, for patients seen today." /></div>
          <StatCard label="Claims to review" value={h.stats.claims_to_review} onClick={() => go('#/claims')} />
        </div>
        {h.appointments.length === 0 ? <Empty title="No visits today. Enjoy the quiet." /> : (
          <div className="dc-split">
            <Card className="dc-card">
              <h3 className="dc-h3">Visits</h3>
              <ul className="dc-visits">
                {h.appointments.map(r => (
                  <li key={r.appointment.id}>
                    <button className="dc-visit" onClick={() => go(`#/patients/${r.patient.id}`)}>
                      <span className="dc-time">{fmtTime(r.appointment.start)}</span>
                      <span className="dc-visit-main">
                        <strong>{r.patient.name}</strong> <span className="dc-meta">· {r.patient.age} · {r.appointment.kind.replace('_', ' ')} · {practice.chairs.find(c => c.id === r.appointment.chair_id)?.name}</span>
                        <span className="dc-chips">
                          {r.alerts.map(a => <span key={a.text} className="dc-alert-chip">⚠ {a.text}</span>)}
                          {r.flags.map(f => <span key={f} className={`dc-flag dc-flag-${f}`}>{FLAG[f] ?? f}</span>)}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="dc-card">
              <h3 className="dc-h3">Needs you</h3>
              {h.needs_you.length === 0 ? <p className="dc-muted">Nothing waiting. Nice work.</p> : (
                <ul className="dc-needs">
                  {h.needs_you.map((n, i) => (
                    <li key={i}>
                      {n.kind === 'ai_draft' && <><span className="dc-need-main"><span><strong>{n.patient_name ?? n.patient_id}</strong> · {n.count} {n.count === 1 ? 'finding' : 'findings'} to review on the {n.image_type === 'photo' ? 'photo' : 'X-ray'}{n.taken_on ? ` from ${fmtDate(n.taken_on)}` : ''}</span>
                        <span className="dc-meta dc-need-ids">{n.patient_id} · {n.image_id}</span></span><Btn onClick={() => go(`#/imaging/${n.image_id}`)}>Review</Btn></>}
                      {n.kind === 'claim_draft' && <><span>Claim {n.claim_id} packet draft</span><Btn onClick={() => go(`#/claims/${n.claim_id}`)}>Open</Btn></>}
                      {n.kind === 'message_draft' && <><span>Post-op text {n.message_id}</span><Btn onClick={() => go(`#/messages/${n.message_id}`)}>Draft</Btn></>}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}
      </>}</Loaded>
    </>
  )
}

const ST_NEXT: Record<string, [string, string][]> = { scheduled: [['confirmed', 'Confirm']], unconfirmed: [['confirmed', 'Confirm']], confirmed: [['checked_in', 'Check in']], checked_in: [['in_chair', 'Seat']], in_chair: [['done', 'Done']] }

export function Schedule() {
  const { api, practice, user, notify, go } = useApp()
  const [view, setView] = useState<'day' | 'week'>('day')
  const [day, setDay] = useState(practice.today)
  const [chair, setChair] = useState(practice.chairs[0]?.id ?? "")
  const [open, setOpen] = useState<string | null>(null)
  const s = useLoad(() => api.appointments(practice.week.start, practice.week.end), [])
  const days = Array.from({ length: 5 }, (_, i) => addDays(practice.week.start, i))
  const color = (pid: string) => practice.providers.find(p => p.id === pid)?.color ?? 'grey'
  const move = async (a: T.Appointment, status: string) => {
    try { await api.patchAppointment(a.id, { user_id: user.id, status }); notify(`${a.patient_name}: ${status.replace('_', ' ')}`, 'success'); s.reload() }
    catch (e) { notify(toApiError(e).message, 'error') }
  }
  const Block = ({ a }: { a: T.Appointment }) => (
    <div className={`dc-block dc-prov-${color(a.provider_id)}${a.status === 'cancelled' ? ' dc-cancel' : ''}`}>
      <button className="dc-block-h" aria-expanded={open === a.id} onClick={() => setOpen(open === a.id ? null : a.id)}>
        <strong>{fmtTime(a.start)} {a.patient_name}</strong>
        <span className="dc-meta">{a.minutes}m · {a.kind.replace('_', ' ')} {a.alerts ? '· ⚠' : ''} {['unconfirmed', 'scheduled'].includes(a.status) ? '· ?' : ''}</span>
        <Status s={a.status === 'done' ? 'done' : a.status === 'unconfirmed' ? 'watch' : 'healthy'} label={a.status.replace('_', ' ')} />
      </button>
      {open === a.id && <div className="dc-block-d">
        {a.note && <div className="dc-meta">{a.note}</div>}
        <div className="dc-actions">
          {(ST_NEXT[a.status] ?? []).map(([st, l]) => <Btn key={st} primary onClick={() => move(a, st)}>{l}</Btn>)}
          <Btn onClick={() => go(`#/patients/${a.patient_id}`)}>Open chart</Btn>
        </div>
      </div>}
    </div>
  )
  return (
    <>
      <div className="dc-toolbar">
        <h2 className="dc-h2">Week of {fmtDate(practice.week.start)}</h2>
        <div className="dc-wide-only"><SegmentedControl ariaLabel="View" segments={[{ key: 'day', label: 'Day' }, { key: 'week', label: 'Week' }]} value={view} onChange={v => setView(v as 'day' | 'week')} /></div>
      </div>
      <div className="dc-legend">{practice.providers.map(p => <span key={p.id} className={`dc-leg dc-prov-${p.color}`}>{p.name.replace(' (SYNTHETIC)', '')}</span>)}<span className="dc-meta">? not confirmed · ⚠ medical alert</span></div>
      <Loaded s={s} rows={8}>{d => {
        const list = d.appointments
        if (list.length === 0) return <Empty title="No visits this week." />
        if (view === 'week') return (
          <div className="dc-scroll-x" tabIndex={0} aria-label="Week grid, scrolls sideways">
            <div className="dc-week">
              {days.map(dd => <div key={dd} className="dc-week-col">
                <div className="dc-week-h">{fmtDate(dd)}</div>
                {practice.practice.closed_dates.includes(dd) ? <div className="dc-closed">Closed</div> :
                  list.filter(a => a.start.startsWith(dd)).map(a => <Block key={a.id} a={a} />)}
              </div>)}
            </div>
          </div>
        )
        return <>
          <div className="dc-row-wrap">
            <SegmentedControl ariaLabel="Day" segments={days.map(dd => ({ key: dd, label: fmtDate(dd).split(',')[0] }))} value={day} onChange={v => setDay(v as string)} />
            <div className="dc-narrow-only"><SegmentedControl ariaLabel="Chair" segments={practice.chairs.map(c => ({ key: c.id, label: c.name }))} value={chair} onChange={v => setChair(v as string)} /></div>
          </div>
          {practice.practice.closed_dates.includes(day) ? <Empty icon="🦃" title="Closed for the holiday." /> : <>
            <div className="dc-chairs dc-wide-only">
              {practice.chairs.map(c => <div key={c.id} className="dc-chair-col"><div className="dc-week-h">{c.name}</div>
                {list.filter(a => a.start.startsWith(day) && a.chair_id === c.id).map(a => <Block key={a.id} a={a} />)}</div>)}
            </div>
            <div className="dc-narrow-only dc-stack">
              {list.filter(a => a.start.startsWith(day) && a.chair_id === chair).map(a => <Block key={a.id} a={a} />)}
            </div>
          </>}
        </>
      }}</Loaded>
    </>
  )
}

export function Patients() {
  const { api, practice, go } = useApp()
  const [q, setQ] = useState('')
  const [prov, setProv] = useState('all')
  const [alerts, setAlerts] = useState(false)
  const s = useLoad(() => api.patients({ q, provider_id: prov === 'all' ? undefined : prov, has_alert: alerts }), [q, prov, alerts])
  return (
    <>
      <div className="dc-filters">
        <SearchInput aria-label="Find a patient" placeholder="Find a patient by name or ID" value={q} onChange={e => setQ(e.target.value)} />
        <SegmentedControl ariaLabel="Provider" wrap segments={[{ key: 'all', label: 'All' }, ...practice.providers.map(p => ({ key: p.id, label: p.name.replace(' (SYNTHETIC)', '').split(',')[0] }))]} value={prov} onChange={v => setProv(v as string)} />
        <Toggle checked={alerts} onChange={setAlerts} label="Only with alerts" />
      </div>
      <Loaded s={s} rows={8}>{d => d.patients.length === 0 ? <Empty icon="🔎" title={q ? `No patient matches “${q}”.` : 'No patients yet.'} action={q ? <Btn onClick={() => setQ('')}>Clear search</Btn> : undefined} /> : (
        <div className="dc-ptable" role="table" aria-label="Patients">
          <div className="dc-prow dc-prow-h" role="row"><span role="columnheader">Name</span><span role="columnheader">Age</span><span role="columnheader">Next visit</span><span role="columnheader">Alerts</span><span role="columnheader">AI drafts</span><span role="columnheader">Recall due</span></div>
          {d.patients.map(p => (
            <button key={p.id} className="dc-prow" role="row" onClick={() => go(`#/patients/${p.id}`)}>
              <span role="cell"><strong>{p.name}</strong> <span className="dc-meta">{p.id}</span></span>
              <span role="cell"><span className="dc-lbl">Age </span>{p.age}</span>
              <span role="cell"><span className="dc-lbl">Next </span>{p.next_appointment ? `${fmtDate(p.next_appointment.start)} ${fmtTime(p.next_appointment.start)}` : '—'}</span>
              <span role="cell">{p.alerts ? <span className="dc-alert-chip">⚠ {p.alerts}</span> : <span className="dc-meta">none</span>}</span>
              <span role="cell">{p.findings_draft ? <Status s="draft" label={`${p.findings_draft} drafts`} /> : <span className="dc-meta">0</span>}</span>
              <span role="cell"><span className="dc-lbl">Recall </span>{p.recall_due ? fmtDate(p.recall_due) : '—'}</span>
            </button>
          ))}
        </div>
      )}</Loaded>
    </>
  )
}

export function Plan({ pid }: { pid: string }) {
  const { api, go, user, notify } = useApp()
  const s = useLoad(() => api.plans(pid), [pid])
  const startClaim = async (it: T.PlanItem) => {
    try { const c = (await api.createClaim({ user_id: user.id, patient_id: pid, plan_item_ids: [it.id] })).claim; notify(`Claim ${c.id} started`, 'success'); go(`#/claims/${c.id}`) }
    catch (e) { notify(toApiError(e).message, 'error') }
  }
  return (
    <Loaded s={s} rows={6}>{d => d.treatment_plans.length === 0 ? <Empty icon="📋" title="No treatment plan on file." /> : <>
      {d.treatment_plans.map(tp => {
        const items = tp.phases.flatMap(p => p.items).filter(i => i.status !== 'existing' && i.estimate)
        const tot = (k: 'fee' | 'insurance' | 'patient') => items.reduce((n, i) => n + (i.estimate?.[k] ?? 0), 0)
        return <div key={tp.id} className="dc-stack">
          <div className="dc-meta">{tp.id} · {tp.status} · made {fmtDate(tp.created_on)}</div>
          {tp.phases.map(ph => (
            <Card key={ph.n} className="dc-card">
              <h3 className="dc-h3">{ph.n} · {ph.name}</h3>
              {ph.items.map(it => (
                <div key={it.id} className={`dc-plan-row${it.status === 'existing' ? ' dc-grey' : ''}`}>
                  <Tooth t={it} />
                  <div className="dc-plan-main"><div className="dc-plain-l">{it.plain_language}</div><div className="dc-meta">[plan] {it.plan_wording}{it.surface ? `, ${it.surface}` : ''}</div></div>
                  <Status s={it.status === 'existing' ? 'done' : it.status === 'done' ? 'done' : 'treat'} label={it.status} />
                  {it.estimate ? <div className="dc-est"><span>Fee {money(it.estimate.fee)}</span><span>Insurance est. {money(it.estimate.insurance)}</span><span><strong>You pay est. {money(it.estimate.patient)}</strong></span></div> : <div className="dc-est dc-meta">no estimate</div>}
                  {['planned', 'scheduled'].includes(it.status) && <Btn aria-label={`Start a claim for ${toothLabel(it)}`} onClick={() => startClaim(it)}>Start a claim</Btn>}
                </div>
              ))}
            </Card>
          ))}
          <div className="dc-stats">
            <StatCard label="Fee total" value={money(tot('fee'))} />
            <StatCard label="Insurance est." value={money(tot('insurance'))} />
            <div className="dc-stat-tip"><StatCard label="You pay est." value={money(tot('patient'))} accent /><InfoTip text="Estimate: the office's own numbers, synthetic here" /></div>
          </div>
          <p className="dc-note-line">{d.estimate_note}</p>
        </div>
      })}
    </>}</Loaded>
  )
}

// Credits section only; the file table stays in test-data/MANIFEST.md.
const credits = manifestMd.slice(manifestMd.indexOf('Attribution (CC-BY):'), manifestMd.indexOf('## Not downloaded'))

export function About() {
  const { api, user, notify, mock, rootOk, recheckRoot, health } = useApp()
  const info = useAppInfo()
  const notes = healthNotes(health)
  // V0.4-SPEC section 7: the folder lives in the gateway config route; {} means not set.
  const s = useLoad(() => api.config(), [])
  const cr = useLoad(() => rootOk ? api.credits() : Promise.resolve(null), [rootOk])
  const [root, setRoot] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [confirm, setConfirm] = useState('')
  const save = async (value: string) => {
    const v = value.trim()
    if (!v) return setMsg({ ok: false, t: 'Paste the full path of the test-data folder first.' })
    if (!v.startsWith('/')) return setMsg({ ok: false, t: 'Use a full path that starts with /.' })
    try {
      await api.putConfig({ test_data_root: v })
      s.reload(); setRoot(null)
      const h = await recheckRoot()
      setMsg(h?.test_data_root_ok ? { ok: true, t: 'Saved. The folder passed the check.' } : { ok: false, t: 'Saved, but this folder did not pass the check. Pick the folder named test-data from this repo.' })
    } catch (e) { const x = toApiError(e); setMsg({ ok: false, t: x.code === 'owner_only' || x.status === 403 ? 'Only the Kiro Crew owner can change settings.' : `${errText(x.code, x.message)} (${x.code})` }) }
  }
  return (
    <div className="dc-stack dc-about">
      <Card className="dc-card">
        <h3 className="dc-h3">What this is</h3>
        <p>A front office demo that holds your practice's data. It starts empty; any test data is synthetic. Kiro reads images and drafts notes. People decide. The app only shows, asks and records who accepted what.</p>
        <FactLine />
        <p className="dc-demo-roles-p"><strong>{DEMO_ROLES}.</strong> “You are” in the header is a picker for the demo. Anyone can pick any person. There is no login.</p>
      </Card>
      <Card className="dc-card dc-version">
        <h3 className="dc-h3">Version</h3>
        <p>Dental Crew {info?.version ?? '—'}{info?.update?.available ? ` · version ${info.update.latestVersion} is ready in Apps > Library` : ''}</p>
        {health && !health.ok && <p className="dc-inline-err" role="status">Backend not fully ready: {health.degraded ?? 'the demo data is not loaded yet.'}</p>}
        {notes.map(t => <p key={t} className="dc-inline-err" role="status">{t}</p>)}
        <p className="dc-meta">AI runs are built for the {SUPPORTED_BACKENDS} agent backends.</p>
        <LibraryButton />
      </Card>
      <Card className="dc-card"><h3 className="dc-h3">Fact label</h3><MarkdownRenderer readOnlyCode content={plainPaths(factLabelMd)} /></Card>
      <Card className="dc-card"><h3 className="dc-h3">Data notice</h3><p>{NOTICE}</p><p>Every patient here is SYNTHETIC. Test images are public test images. A face photo you add in the Halloween corner is your own. No message is ever really sent.</p></Card>
      <Card className="dc-card">
        <h3 className="dc-h3">Settings</h3>
        {mock && <p className="dc-meta">Mock data: changes stay in this browser tab.</p>}
        <Loaded s={s} rows={3}>{st => { const saved = typeof st.test_data_root === 'string' ? st.test_data_root : ''; return <>
          <label className="dc-field"><span>Test-data folder (full path)</span>
            <div className="dc-row-wrap"><Input className="dc-root-input" value={root ?? saved} placeholder="/Users/you/Developer/kiroween2026/test-data" onChange={e => setRoot(e.target.value)} /><Btn onClick={() => save(root ?? saved)}>Save</Btn></div>
          </label>
          {msg && <div className={msg.ok ? 'dc-ok' : 'dc-inline-err'} role="status">{msg.t}</div>}
          {!saved ? <div className="dc-unset-note dc-root-unset" role="note">Not set yet. Images and AI runs wait for this folder.</div>
            : !rootOk && <div className="dc-unset-note dc-root-bad" role="note">This folder did not pass the check. Images and AI runs wait for a good folder.</div>}
          <p className="dc-meta dc-root-rule">Only a folder named test-data with this app's manifest.json is accepted. The app reads, attaches and sends only files inside it. Only the Kiro Crew owner can save this.</p>
          <label className="dc-field"><span>Reset demo data: type RESEED</span>
            <div className="dc-row-wrap"><Input value={confirm} onChange={e => setConfirm(e.target.value)} aria-label="Type RESEED" /><Btn danger disabled={confirm !== 'RESEED'} onClick={async () => { try { await api.reseed(user.id); notify('Demo data reset', 'success'); setConfirm('') } catch (e) { notify(errText(toApiError(e).code, toApiError(e).message), 'error') } }}>Reset demo data</Btn></div>
          </label>
        </> }}</Loaded>
      </Card>
      {cr.data && <Card className="dc-card dc-credits"><h3 className="dc-h3">Credits</h3>
        <p className="dc-meta">From manifest.json in your test-data folder. {cr.data.note}</p>
        <ul className="dc-plain">{cr.data.credits.map(c => <li key={`${c.author}|${c.license}`}>{authorOf(c.author) || 'Author not given'} · {c.license_url ? <a href={c.license_url} target="_blank" rel="noreferrer">{c.license}</a> : c.license} · {c.images} {c.images === 1 ? 'image' : 'images'}</li>)}</ul></Card>}
      <Card className="dc-card"><h3 className="dc-h3">Test image credits</h3><MarkdownRenderer readOnlyCode content={plainPaths(credits)} /><p className="dc-meta">Mock mode shows 480 px copies of these images.</p></Card>
      <p className="dc-debug-link"><a href="#/debug">Debug view (owner only)</a></p>
    </div>
  )
}

export function Picker({ title, onPick }: { title: string; onPick: (pid: string) => void }) {
  const { api } = useApp()
  const [q, setQ] = useState('')
  const s = useLoad(() => api.patients({ q }), [q])
  return (
    <div className="dc-stack">
      <Empty icon="🧑‍⚕️" title={title} />
      <SearchInput aria-label="Find a patient" placeholder="Find a patient" value={q} onChange={e => setQ(e.target.value)} />
      <Loaded s={s} rows={4}>{d => <div className="dc-pick">{d.patients.map(p => <Btn key={p.id} onClick={() => onPick(p.id)}>{p.name} · {p.id}</Btn>)}</div>}</Loaded>
    </div>
  )
}
