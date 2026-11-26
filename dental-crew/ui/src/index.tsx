// Dental Crew UI 0.4: app shell (banner, rail, header, Ask Kiro, footer), hash router and the app-level run store.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAppApi, useAppInfo, useNavBadge, useNotify, useTheme } from '@kirocrew/app-sdk'
import { Btn, PageHeader } from '@kirocrew/app-sdk/ui'
import { flag, makeClient, realRaw, realTransport, toApiError, ApiError, type Client } from './api'
import { mockRaw, mockTransport } from './mock'
import { ACTION_LABEL, AppCtx, ErrorCard, FactLine, LibraryButton, Loading, errText, isLive, type Ctx, type RunStore } from './shared'
import { AskKiro } from './ask'
import { DebugView } from './debug'
import { About, Patients, Picker, Plan, Schedule, Today } from './screens-front'
import { Chart, Claims, Imaging, ImagingPick, Messages } from './screens-clinical'
import { HalloweenCorner } from './halloween'
import { CSS } from './styles'
import type * as T from './types'

// Rail icons: line icons in the Lucide style, drawn inline. The SDK ships no icon set and the page adds no
// dependency. shortcut: hand-drawn paths, swap for the kit's icons if the SDK starts exporting them.
const ICON: Record<string, string> = {
  today: 'M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8',
  schedule: 'M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2',
  patients: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
  imaging: 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 7v10M12 7v10M16 7v10',
  plans: 'M9 2h6v4H9zM16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2M9 12h6M9 16h6',
  claims: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h8',
  messages: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M22 6l-10 7L2 6',
  about: 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M12 16v-4M12 8h.01',
}
const NavIcon = ({ k }: { k: string }) => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICON[k]} /></svg>
const NAV = [
  { key: 'today', label: 'Today' }, { key: 'schedule', label: 'Schedule' }, { key: 'patients', label: 'Patients' },
  { key: 'imaging', label: 'Imaging' }, { key: 'plans', label: 'Plans' }, { key: 'claims', label: 'Claims' },
  { key: 'messages', label: 'Messages' }, { key: 'about', label: 'About' },
]
const TITLE: Record<string, string> = { today: 'Today', schedule: 'Schedule', patients: 'Patients', chart: 'Patient chart', imaging: 'Imaging', plans: 'Treatment plan', claims: 'Claims', messages: 'Messages', halloween: 'Messages', about: 'About', debug: 'Debug view' }
const SUBTITLE: Record<string, string> = { today: 'Morning huddle: who is coming and what needs you', schedule: 'Chairs by hour', patients: 'Find a chart', chart: 'Alerts, teeth, gums and notes', imaging: 'Look, run the AI read, decide each finding', plans: 'The plan in plain words', claims: 'Paperwork for planned work. No codes, no picking procedures.', messages: 'Recalls, confirmations and post-op notes', halloween: 'Just for fun', about: 'What this is, what it is not, and settings', debug: 'Owner only. Read-only list of AI runs.' }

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
  const hash = useHash()
  const route = parse(hash)
  const [boot, setBoot] = useState<{ api: Client; mock: boolean; practice: T.Practice; health: T.Health | null } | { error: ApiError } | null>(null)
  const [userId, setUserId] = useState(() => flag('as') ?? localStorage.getItem('dc-user') ?? 'prov-1')
  const [focus, setFocusState] = useState<{ patient_id: string | null; image_id: string | null }>({ patient_id: null, image_id: null })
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
      const api = mock ? makeClient(mockTransport, mockRaw) : makeClient(realTransport(appApi), realRaw(appApi))
      let health: T.Health | null = null
      try { health = await api.health() } catch (e) {
        const x = toApiError(e)
        if (!off) setBoot({ error: x.status === 404 ? new ApiError(404, 'The Dental backend did not answer. Ask the owner to update and enable the app in Apps > Library, then press Try again. (Add ?mock=1 to the address to see mock data.)', 'backend_missing') : x })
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
  // 0.4 empty start: no staff yet, so a stand-in person (every write needs a real one and is refused).
  const user: T.Person = people.find(p => p.id === userId) ?? people[0] ?? { id: '', name: 'No staff yet', role: 'office_manager' }
  const notify = useCallback((m: string, type?: 'info' | 'success' | 'error') => { notifyHost(m, { type }); setLive(m) }, [notifyHost])
  const refreshBadge = useCallback(() => { ready?.api.counts().then(c => setBadge(c.findings_draft + c.claims_draft + c.messages_draft), () => undefined) }, [ready, setBadge])
  // Polls run only while the host says the page is the active surface (useAppInfo().active; absent on older
  // hosts = active) and the tab is visible. 0.13.1 has no host event path to the page, so polling stays.
  const appActive = useAppInfo()?.active !== false
  const [visible, setVisible] = useState(() => document.visibilityState !== 'hidden')
  useEffect(() => { const f = () => setVisible(document.visibilityState !== 'hidden'); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [])
  const polling = appActive && visible
  useEffect(() => {
    if (!polling) return
    refreshBadge(); const h = setInterval(refreshBadge, 30000); return () => clearInterval(h)
  }, [refreshBadge, hash, polling])

  // Run store (V0.4-SPEC section 2): GET /runs?limit=50 on mount, on window focus, on every route change and
  // once when polling turns back on; every 30 s while polling. While a run is queued, running or saving, only
  // those runs are asked for, every 3 s, by GET /runs/{id} (GET /runs filters by one state, so it would lose
  // a run the moment it finishes).
  const [runList, setRunList] = useState<T.Run[]>([])
  const [runsLoaded, setRunsLoaded] = useState(false)
  const [runsErr, setRunsErr] = useState<ApiError | null>(null)
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set(JSON.parse(sessionStorage.getItem('dc-dismissed') ?? '[]') as string[]))
  const seq = useRef(0)
  const seen = useRef(new Map<string, string>())
  const fetchRuns = useCallback(async () => {
    if (!ready) return
    const id = ++seq.current
    try {
      const list = (await ready.api.runs(50)).runs
      if (id !== seq.current) return
      setRunList([...list].sort((a, b) => b.created_at.localeCompare(a.created_at))); setRunsErr(null); setRunsLoaded(true)
    } catch (e) { if (id === seq.current) setRunsErr(toApiError(e)) }
  }, [ready])
  useEffect(() => { fetchRuns() }, [fetchRuns, hash])
  useEffect(() => { const f = () => { fetchRuns() }; window.addEventListener('focus', f); return () => window.removeEventListener('focus', f) }, [fetchRuns])
  const liveIds = runList.filter(isLive).map(r => r.id).join(' ')
  const fetchLive = useCallback(async () => {
    if (!ready || !liveIds) return
    const id = ++seq.current
    try {
      const got = await Promise.all(liveIds.split(' ').map(rid => ready.api.run(rid).then(x => x.run)))
      if (id !== seq.current) return
      setRunList(l => l.map(x => got.find(g => g.id === x.id) ?? x)); setRunsErr(null)
    } catch (e) { if (id === seq.current) setRunsErr(toApiError(e)) }
  }, [ready, liveIds])
  const wasPolling = useRef(polling)
  useEffect(() => { if (polling && !wasPolling.current) fetchRuns(); wasPolling.current = polling }, [polling, fetchRuns])
  useEffect(() => {
    if (!polling) return
    const h = setInterval(() => { if (liveIds) fetchLive(); else fetchRuns() }, liveIds ? 3000 : 30000)
    return () => clearInterval(h)
  }, [polling, liveIds, fetchLive, fetchRuns])
  // Tell the person once when a run they watched live ends, whatever screen they are on.
  useEffect(() => {
    let changed = false
    for (const r of runList) {
      const was = seen.current.get(r.id)
      if (was && was !== r.state && ['queued', 'running', 'saving'].includes(was)) {
        changed = true
        if (r.state === 'succeeded') notify(r.action === 'ask' ? 'Kiro answered your question.' : `${ACTION_LABEL[r.action]} saved as a draft. The dentist decides.`, 'success')
        else if (r.state === 'failed') notify(`${ACTION_LABEL[r.action]}: ${errText(r.error?.code, r.error?.message)}`, 'error')
      }
      seen.current.set(r.id, r.state)
    }
    if (changed) refreshBadge()
  }, [runList, notify, refreshBadge])
  const putRun = useCallback((r: T.Run) => {
    seq.current++ // a poll already in flight must not overwrite this newer record
    setRunList(l => [r, ...l.filter(x => x.id !== r.id)].sort((a, b) => b.created_at.localeCompare(a.created_at)))
  }, [])
  const dismiss = useCallback((id: string) => setDismissed(d => { const x = new Set(d); x.add(id); sessionStorage.setItem('dc-dismissed', JSON.stringify([...x].slice(-200))); return x }), [])
  const runs: RunStore = useMemo(() => ({ list: runList, loaded: runsLoaded, error: runsErr, refresh: () => { fetchRuns() }, put: putRun, dismissed, dismiss }), [runList, runsLoaded, runsErr, fetchRuns, putRun, dismissed, dismiss])

  const setFocus = useCallback<Ctx['setFocus']>(f => {
    setFocusState(prev => prev.patient_id === f.patient_id && prev.image_id === f.image_id ? prev : { patient_id: f.patient_id, image_id: f.image_id })
  }, [])
  useEffect(() => { if (['today', 'schedule', 'patients', 'claims', 'messages', 'about', 'halloween', 'debug'].includes(route.screen)) setFocus({ patient_id: null, image_id: null }) }, [route.screen, setFocus])

  const go = useCallback((h: string) => { window.location.hash = h; setMore(false) }, [])
  const pickUser = (id: string) => { setUserId(id); localStorage.setItem('dc-user', id) }
  const dark = theme.mode === 'dark'
  useEffect(() => { setAsstOff(route.screen === 'imaging') }, [route.screen])
  const openAsst = () => { setAsst(true); setAsstOff(false); setMore(false) }
  const closeAsst = () => { setAsst(false); setAsstOff(true) }
  const navKey = route.screen === 'chart' ? 'patients' : route.screen === 'halloween' ? 'messages' : route.screen === 'debug' ? 'about' : route.screen

  if (!ready) return <div className={`dc-root${dark ? ' dc-dark' : ''}`}><style>{CSS}</style><Banner />
    <div className="dc-boot">{boot && 'error' in boot ? <><ErrorCard e={boot.error} retry={() => { setBoot(null); setN(n + 1) }} />{boot.error.code === 'backend_missing' && <LibraryButton />}</> : <Loading rows={6} />}</div><FactLine compact /></div>

  const recheckRoot = () => ready.api.health().then(h => { setRootOk(h.test_data_root_ok !== false); return h }, () => null)
  // Run the boot again (same as the error card's retry) instead of reloading the dashboard window.
  const reboot = () => { setBoot(null); setN(x => x + 1) }
  const ctx: Ctx = { api: ready.api, mock: ready.mock, practice: ready.practice, user, people, go, notify, setFocus, refreshBadge, rootOk, recheckRoot, focus, runs, health: ready.health, reboot }
  return (
    <AppCtx.Provider value={ctx}>
      <div className={`dc-root${dark ? ' dc-dark' : ''}${asstOff ? ' dc-asst-off' : ''}`}>
        <style>{CSS}</style>
        <Banner booth={route.screen === 'halloween'} />
        {ready.health && !ready.health.ok && <div className="dc-degraded" role="alert">
          <strong>The Dental backend is not fully ready.</strong> {ready.health.degraded ?? 'The demo data is not loaded yet.'} AI runs may fail. <a href="#/about">See the reason in About</a>.
        </div>}
        <div className="dc-body">
          <nav className="dc-rail" aria-label="Dental screens">
            <div className="dc-brand" aria-hidden="true">🦷<span> Dental</span></div>
            {NAV.map(x => <a key={x.key} href={`#/${x.key}`} className={`dc-nav${navKey === x.key ? ' on' : ''}`} aria-current={navKey === x.key ? 'page' : undefined}><span className="dc-nav-i" aria-hidden="true"><NavIcon k={x.key} /></span><span className="dc-nav-l">{x.label}</span></a>)}
          </nav>
          <main className="dc-main">
            <div className="dc-header">
              <PageHeader title={TITLE[route.screen]} subtitle={SUBTITLE[route.screen]} actions={
                <div className="dc-head-actions">
                  {focus.patient_id && <a className="dc-pchip" href={`#/patients/${focus.patient_id}`}>{focus.patient_id} (synthetic)</a>}
                  <label className="dc-you dc-you-head"><span>You are</span>
                    <select value={user.id} onChange={e => pickUser(e.target.value)} aria-describedby="dc-demo-roles">
                      {people.length ? people.map(p => <option key={p.id} value={p.id}>{p.name.replace(' (SYNTHETIC)', '')} · {p.role.replace('_', ' ')}</option>) : <option value="">No staff yet</option>}
                    </select>
                  </label>
                  <span id="dc-demo-roles" className="dc-demo-roles">Demo roles, not access control</span>
                </div>} />
            </div>
            <div className="dc-screen"><Screen r={route} /></div>
            <footer className="dc-foot">
              <FactLine compact />
              <a href="#/about">Fact label</a><a href="#/about">Data notice</a>
              {ready.mock && <span className="dc-mockchip">Mock data</span>}
              <span className="dc-meta">{ready.practice.practice.name}</span>
            </footer>
          </main>
          <aside className={`dc-asst${asst ? ' open' : ''}`} aria-label="Assistant">
            <div className="dc-asst-h"><strong>Ask Kiro</strong><Btn className="dc-asst-x" aria-label="Close assistant" onClick={closeAsst}>✕</Btn></div>
            <AskKiro screen={route.screen} />
          </aside>
        </div>
        <button className="dc-fab" onClick={openAsst}>Ask Kiro</button>
        <nav className="dc-bottom" aria-label="Dental screens">
          {NAV.slice(0, 4).map(x => <a key={x.key} href={`#/${x.key}`} className={`dc-nav${navKey === x.key ? ' on' : ''}`}><span aria-hidden="true"><NavIcon k={x.key} /></span><span>{x.label}</span></a>)}
          <button className={`dc-nav${more ? ' on' : ''}`} aria-expanded={more} onClick={() => setMore(!more)}><span aria-hidden="true">⋯</span><span>More</span></button>
          <button className="dc-nav dc-bottom-ask" onClick={openAsst}><span aria-hidden="true">💬</span><span>Ask Kiro</span></button>
        </nav>
        {more && <div className="dc-sheet" role="dialog" aria-label="More screens">{NAV.slice(4).map(x => <a key={x.key} href={`#/${x.key}`} onClick={() => setMore(false)} className="dc-nav"><NavIcon k={x.key} /> {x.label}</a>)}
          <label className="dc-you dc-you-sheet"><span>You are</span>
            <select value={user.id} onChange={e => pickUser(e.target.value)}>
              {people.length ? people.map(p => <option key={p.id} value={p.id}>{p.name.replace(' (SYNTHETIC)', '')} · {p.role.replace('_', ' ')}</option>) : <option value="">No staff yet</option>}
            </select>
          </label>
          <span className="dc-demo-roles">Demo roles, not access control</span>
        </div>}
        <div className="dc-sr" aria-live="polite">{live}</div>
      </div>
    </AppCtx.Provider>
  )
}

function Banner({ booth = false }: { booth?: boolean }) {
  if (booth) return <div className="dc-synth" role="note"><strong>Demo practice</strong> · The booth uses the photos you choose.</div>
  return <div className="dc-synth" role="note"><strong>SYNTHETIC DEMO</strong> — made-up patients, public test images</div>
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
    case 'debug': return <DebugView />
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
