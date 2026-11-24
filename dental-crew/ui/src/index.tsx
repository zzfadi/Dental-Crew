// Dental Crew UI v2: app shell (banner, rail, header, assistant, footer) and hash router.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAppApi, useChatLauncher, useNavBadge, useNotify, useTheme } from '@kirocrew/app-sdk'
import { Btn, Card, Input, PageHeader } from '@kirocrew/app-sdk/ui'
import { flag, makeClient, realTransport, toApiError, ApiError, type Client } from './api'
import { mockTransport } from './mock'
import { AGENT, AppCtx, ErrorCard, Loading, NOTICE, toothLabel, type Ctx } from './shared'
import { About, Patients, Picker, Plan, Schedule, Today } from './screens-front'
import { Chart, Claims, Imaging, ImagingPick, Messages } from './screens-clinical'
import { HalloweenCorner } from './halloween'
import { CSS } from './styles'
import type * as T from './types'

const NAV = [
  { key: 'today', label: 'Today', icon: '☀' }, { key: 'schedule', label: 'Schedule', icon: '🗓' }, { key: 'patients', label: 'Patients', icon: '👥' },
  { key: 'imaging', label: 'Imaging', icon: '🩻' }, { key: 'plans', label: 'Plans', icon: '📋' }, { key: 'claims', label: 'Claims', icon: '📄' },
  { key: 'messages', label: 'Messages', icon: '✉' }, { key: 'about', label: 'About', icon: 'ⓘ' },
]
const TITLE: Record<string, string> = { today: 'Today', schedule: 'Schedule', patients: 'Patients', chart: 'Patient chart', imaging: 'Imaging', plans: 'Treatment plan', claims: 'Claims', messages: 'Messages', halloween: 'Messages', about: 'About' }
const SUBTITLE: Record<string, string> = { today: 'Morning huddle: who is coming and what needs you', schedule: 'Chairs by hour', patients: 'Find a chart', chart: 'Alerts, teeth, gums and notes', imaging: 'Look, run the AI read, decide each finding', plans: 'The plan in plain words', claims: 'Paperwork for planned work. No codes, no picking procedures.', messages: 'Recalls, confirmations and post-op notes', halloween: 'Just for fun', about: 'What this is, what it is not, and settings' }
const QUESTIONS: Record<string, string[]> = {
  today: ['Who needs extra care today?', 'Summarize the alerts for today', 'Which AI drafts should the dentist see first?'],
  schedule: ['Which visits are not confirmed?', 'Where are the open chair hours?', 'Who has a medical alert this week?'],
  patients: ['Which patients are due for a recall?', 'Who has the most AI drafts?', 'Who has a medical alert?'],
  chart: ['Summarize this chart in plain words', 'What changed since the last visit?', 'Which teeth need a closer look?'],
  imaging: ['Explain finding 2 in plain words', 'What should I look at next on this film?', 'Compare with the last image'],
  plans: ['Explain this plan in plain words for the patient', 'What should be done first, and why?', 'What questions might the patient ask?'],
  claims: ['What does this packet still need?', 'Explain the attachments checklist', 'Which findings were used?'],
  messages: ['Make this message shorter and kinder', 'Write a recall reminder', 'What should a post-op text say?'],
  halloween: ['Give me a fun costume idea', 'Write a short spooky smile poem', 'Make a not-scary caption'],
  about: ['What does this app do?', 'What is the fact label?', 'Where do images go when I run a read?'],
}

interface Route { screen: string; id: string | null; sub: string | null }
function parse(hash: string): Route {
  const [path] = hash.replace(/^#\/?/, '').split('?')
  const [a = 'today', b = null, c = null] = path.split('/').filter(Boolean)
  if (a === 'patients' && b) return { screen: 'chart', id: b, sub: c }
  return { screen: TITLE[a] ? a : 'today', id: b, sub: c }
}
const useHash = () => {
  const [h, setH] = useState(window.location.hash)
  useEffect(() => { const f = () => setH(window.location.hash); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  return h
}

export default function DentalPage() {
  const appApi = useAppApi()
  const theme = useTheme()
  const notifyHost = useNotify()
  const setBadge = useNavBadge()
  const { openChat } = useChatLauncher()
  const hash = useHash()
  const route = parse(hash)
  const [boot, setBoot] = useState<{ api: Client; mock: boolean; practice: T.Practice; health: { ok: boolean; test_data_root_ok?: boolean; degraded?: string | null } | null } | { error: ApiError } | null>(null)
  const [userId, setUserId] = useState(() => flag('as') ?? localStorage.getItem('dc-user') ?? 'prov-1')
  const [focus, setFocusState] = useState<{ patient_id: string | null; image_id: string | null; age?: number; image_path?: string; findings?: T.Finding[] }>({ patient_id: null, image_id: null })
  const [asst, setAsst] = useState(false)
  // Wide screens show the assistant panel, except on Imaging, where it starts collapsed (UX review point 3).
  const [asstOff, setAsstOff] = useState(false)
  const [more, setMore] = useState(false)
  const [live, setLive] = useState('')
  const [n, setN] = useState(0)
  const [rootOk, setRootOk] = useState(true)

  // Mock only with ?mock=1 (build review point 2). A 404 on /health means the backend routes
  // did not load (the gateway answers 404 for every path then), so say that instead of faking data.
  useEffect(() => {
    let off = false
    ;(async () => {
      const mock = flag('mock') === '1'
      const api = mock ? makeClient(mockTransport) : makeClient(realTransport(appApi))
      let health: { ok: boolean; test_data_root_ok?: boolean; degraded?: string | null } | null = null
      try { health = await api.health() } catch (e) {
        const x = toApiError(e)
        if (!off) setBoot({ error: x.status === 404 ? new ApiError(404, 'The Dental backend did not answer. Ask the owner to update and enable the app in Apps > Library, then reload. (Add ?mock=1 to the address to see mock data.)', 'backend_missing') : x })
        return
      }
      try { const practice = await api.practice(); if (!off) { setRootOk(health?.test_data_root_ok !== false); setBoot({ api, mock, practice, health }) } } catch (e) { if (!off) setBoot({ error: toApiError(e) }) }
    })()
    return () => { off = true }
    // appApi is read once per boot; a host that returns a new object per render must not loop this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n])

  const ready = boot && 'api' in boot ? boot : null
  const people = useMemo(() => ready ? [...ready.practice.providers, ...ready.practice.staff] : [], [ready])
  const user = people.find(p => p.id === userId) ?? people[0]
  const notify = useCallback((m: string, type?: 'info' | 'success' | 'error') => { notifyHost(m, { type }); setLive(m) }, [notifyHost])
  const refreshBadge = useCallback(() => { ready?.api.counts().then(c => setBadge(c.findings_draft + c.claims_draft + c.messages_draft), () => undefined) }, [ready, setBadge])
  useEffect(() => { refreshBadge(); const h = setInterval(refreshBadge, 30000); return () => clearInterval(h) }, [refreshBadge, hash])

  const setFocus = useCallback<Ctx['setFocus']>(f => {
    setFocusState(prev => prev.patient_id === f.patient_id && prev.image_id === f.image_id && prev.findings === f.findings ? prev : { ...prev, ...f })
  }, [])
  // Fill age and image path, and tell the Patient panel tab (PUT /context).
  const lastCtx = useRef('')
  useEffect(() => {
    if (!ready) return
    const k = `${focus.patient_id}|${focus.image_id}|${route.screen}`
    if (k === lastCtx.current) return
    lastCtx.current = k
    ready.api.putContext({ patient_id: focus.patient_id, image_id: focus.image_id, screen: route.screen }).catch(() => undefined)
    if (focus.patient_id) ready.api.patient(focus.patient_id).then(d => setFocusState(f => ({ ...f, age: d.patient.age, image_path: d.images.find(i => i.image.id === f.image_id)?.image.path })), () => undefined)
  }, [ready, focus.patient_id, focus.image_id, route.screen])
  useEffect(() => { if (['today', 'schedule', 'patients', 'claims', 'messages', 'about', 'halloween'].includes(route.screen)) setFocus({ patient_id: null, image_id: null }) }, [route.screen, setFocus])

  // Context block for chat: patient id, age, image path and finding states. No name, phone or birth year.
  const ask = useCallback((question: string) => {
    const lines = ['[Dental Crew context, SYNTHETIC demo]']
    if (focus.patient_id) lines.push(`Patient: ${focus.patient_id} (synthetic)${focus.age ? `, age ${focus.age}` : ''}`)
    if (focus.image_path) lines.push(`Image: ${focus.image_path}`)
    if (focus.findings?.length) lines.push('Findings:', ...focus.findings.map((f, i) => `${i + 1}. ${toothLabel(f)} ${f.confidence}: ${f.finding} [${f.state}]`))
    lines.push('Findings are for dentist review only.', '', question)
    openChat({ agent: AGENT, message: lines.join('\n'), autoSend: false })
  }, [focus, openChat])

  const go = useCallback((h: string) => { window.location.hash = h; setMore(false) }, [])
  const pickUser = (id: string) => { setUserId(id); localStorage.setItem('dc-user', id) }
  const dark = theme.mode === 'dark'
  useEffect(() => { setAsstOff(route.screen === 'imaging') }, [route.screen])
  const openAsst = () => { setAsst(true); setAsstOff(false); setMore(false) }
  const closeAsst = () => { setAsst(false); setAsstOff(true) }
  const navKey = route.screen === 'chart' ? 'patients' : route.screen === 'halloween' ? 'messages' : route.screen

  if (!ready) return <div className={`dc-root${dark ? ' dc-dark' : ''}`}><style>{CSS}</style><Banner />
    <div className="dc-boot">{boot && 'error' in boot ? <ErrorCard e={boot.error} retry={() => { setBoot(null); setN(n + 1) }} /> : <Loading rows={6} />}</div></div>

  const recheckRoot = () => { ready.api.health().then(h => setRootOk(h.test_data_root_ok !== false), () => undefined) }
  const ctx: Ctx = { api: ready.api, mock: ready.mock, practice: ready.practice, user, people, go, notify, setFocus, ask, refreshBadge, rootOk, recheckRoot }
  return (
    <AppCtx.Provider value={ctx}>
      <div className={`dc-root${dark ? ' dc-dark' : ''}${asstOff ? ' dc-asst-off' : ''}`}>
        <style>{CSS}</style>
        <Banner />
        {ready.health && !ready.health.ok && <div className="dc-degraded" role="alert">
          <strong>The Dental backend is not fully ready.</strong> {ready.health.degraded ?? 'The demo data is not loaded yet.'} AI runs may fail. Ask the owner to check the app in Apps &gt; Library.
        </div>}
        <div className="dc-body">
          <nav className="dc-rail" aria-label="Dental screens">
            <div className="dc-brand" aria-hidden="true">🦷<span> Dental</span></div>
            {NAV.map(x => <a key={x.key} href={`#/${x.key}`} className={`dc-nav${navKey === x.key ? ' on' : ''}`} aria-current={navKey === x.key ? 'page' : undefined}><span className="dc-nav-i" aria-hidden="true">{x.icon}</span><span className="dc-nav-l">{x.label}</span></a>)}
          </nav>
          <main className="dc-main">
            <div className="dc-header">
              <PageHeader title={TITLE[route.screen]} subtitle={SUBTITLE[route.screen]} actions={
                <div className="dc-head-actions">
                  {focus.patient_id && <a className="dc-pchip" href={`#/patients/${focus.patient_id}`}>{focus.patient_id} (synthetic)</a>}
                  <label className="dc-you dc-you-head"><span>You are</span>
                    <select value={user.id} onChange={e => pickUser(e.target.value)} aria-describedby="dc-demo-roles">
                      {people.map(p => <option key={p.id} value={p.id}>{p.name.replace(' (SYNTHETIC)', '')} · {p.role.replace('_', ' ')}</option>)}
                    </select>
                  </label>
                  <span id="dc-demo-roles" className="dc-demo-roles">Demo roles, not access control</span>
                </div>} />
            </div>
            <div className="dc-screen"><Screen r={route} /></div>
            <footer className="dc-foot">
              <a href="#/about">Fact label</a><a href="#/about">Data notice</a>
              {ready.mock && <span className="dc-mockchip">Mock data</span>}
              <span className="dc-meta">{ready.practice.practice.name}</span>
            </footer>
          </main>
          <aside className={`dc-asst${asst ? ' open' : ''}`} aria-label="Assistant">
            <div className="dc-asst-h"><strong>Ask Kiro</strong><Btn className="dc-asst-x" aria-label="Close assistant" onClick={closeAsst}>✕</Btn></div>
            <Assistant screen={route.screen} focus={focus} ask={ask} />
          </aside>
        </div>
        <button className="dc-fab" onClick={openAsst}>Ask Kiro</button>
        <nav className="dc-bottom" aria-label="Dental screens">
          {NAV.slice(0, 4).map(x => <a key={x.key} href={`#/${x.key}`} className={`dc-nav${navKey === x.key ? ' on' : ''}`}><span aria-hidden="true">{x.icon}</span><span>{x.label}</span></a>)}
          <button className={`dc-nav${more ? ' on' : ''}`} aria-expanded={more} onClick={() => setMore(!more)}><span aria-hidden="true">⋯</span><span>More</span></button>
          <button className="dc-nav dc-bottom-ask" onClick={openAsst}><span aria-hidden="true">💬</span><span>Ask Kiro</span></button>
        </nav>
        {more && <div className="dc-sheet" role="dialog" aria-label="More screens">{NAV.slice(4).map(x => <a key={x.key} href={`#/${x.key}`} onClick={() => setMore(false)} className="dc-nav">{x.icon} {x.label}</a>)}
          <label className="dc-you dc-you-sheet"><span>You are</span>
            <select value={user.id} onChange={e => pickUser(e.target.value)}>
              {people.map(p => <option key={p.id} value={p.id}>{p.name.replace(' (SYNTHETIC)', '')} · {p.role.replace('_', ' ')}</option>)}
            </select>
          </label>
          <span className="dc-demo-roles">Demo roles, not access control</span>
        </div>}
        <div className="dc-sr" aria-live="polite">{live}</div>
      </div>
    </AppCtx.Provider>
  )
}

function Banner() {
  return <div className="dc-synth" role="note"><strong>SYNTHETIC DEMO</strong> — made-up patients, public test images</div>
}

function Assistant({ screen, focus, ask }: { screen: string; focus: { patient_id: string | null; image_id: string | null }; ask: (q: string) => void }) {
  const [q, setQ] = useState('')
  return <div className="dc-asst-b">
    <div className="dc-meta">{focus.patient_id ? `Patient ${focus.patient_id} (synthetic)` : 'No patient open'}{focus.image_id ? ` · ${focus.image_id}` : ''}</div>
    <div className="dc-label">Try asking</div>
    {(QUESTIONS[screen] ?? QUESTIONS.today).map(x => <button key={x} className="dc-sugg" onClick={() => setQ(x)}>{x}</button>)}
    <Card className="dc-card dc-notice-card"><span aria-hidden="true">ⓘ</span> {NOTICE}</Card>
    <Input aria-label="Your question" placeholder="Ask about this patient or image" value={q} onChange={e => setQ(e.target.value)} />
    <Btn primary disabled={!q} onClick={() => ask(q)}>Ask in chat</Btn>
    {!q && <div className="dc-meta dc-ask-hint">Type a question first.</div>}
    <div className="dc-meta">Opens a chat with your question ready. You press send.</div>
  </div>
}

function Screen({ r }: { r: Route }) {
  const [kind, setKind] = useState('recall')
  switch (r.screen) {
    case 'today': return <Today />
    case 'schedule': return <Schedule />
    case 'patients': return <Patients />
    case 'chart': return <Chart pid={r.id!} tab={(r.sub as 'chart') ?? 'chart'} />
    case 'imaging':
      if (r.id?.startsWith('IMG-')) return <Imaging imageId={r.id} />
      if (r.id) return <ImagingPick pid={r.id} />
      return <Picker title="Pick a patient to see their images." onPick={pid => { window.location.hash = `#/imaging/${pid}` }} />
    case 'plans': return r.id ? <Plan pid={r.id} /> : <Picker title="Pick a patient to see their plan." onPick={pid => { window.location.hash = `#/plans/${pid}` }} />
    case 'claims': return <Claims cid={r.id} />
    case 'messages': case 'halloween': return <MessagesScreen r={r} kind={kind} setKind={setKind} />
    default: return <About />
  }
}

function MessagesScreen({ r, kind, setKind }: { r: Route; kind: string; setKind: (k: string) => void }) {
  const tab = r.screen === 'halloween' ? 'halloween' : kind
  const tabs = [['recall', 'Recalls'], ['confirm', 'Confirmations'], ['post_op', 'Post-op'], ['halloween', '🎃 Halloween corner']]
  return <>
    <div className="dc-tabs-scroll" role="tablist" aria-label="Message kind">
      {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} className={`dc-tab${tab === k ? ' on' : ''}`} onClick={() => { if (k === 'halloween') window.location.hash = '#/halloween'; else { setKind(k); window.location.hash = '#/messages' } }}>{l}</button>)}
    </div>
    {tab === 'halloween' ? <HalloweenCorner /> : <Messages mid={r.id} kind={kind} setKind={setKind} />}
  </>
}
