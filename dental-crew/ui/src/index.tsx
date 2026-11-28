// Dental Crew UI 0.5: app shell (demo strip, header with screen links, Ask Kiro drawer, phone bar), hash router
// and the app-level run store. Screens live in their own modules; each exports its component(s) and a css string.
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent as RKeyboardEvent } from 'react'
import { useAppApi, useAppInfo, useNavBadge, useNotify, useTheme } from '@kirocrew/app-sdk'
import { flag, makeClient, realRaw, realTransport, toApiError, ApiError, type Client } from './api'
import { mockRaw, mockTransport } from './mock'
import { ACTION_LABEL, AppCtx, DEMO_ROLES, ErrorCard, FactLine, LibraryButton, Loading, cleanName, errText, isLive, roleLabel, type Counts, type Ctx, type RunStore } from './shared'
import { Icon, type IconName } from './icons'
import { Avatar, Button, IconButton, cx } from './ui'
import { CORE_CSS } from './styles'
import { FONT_CSS } from './fonts'
import { AskKiro, css as askCss } from './ask'
import { Today, css as todayCss } from './today'
import { Schedule, css as scheduleCss } from './schedule'
import { PatientPicker, Patients, css as patientsCss } from './patients'
import { Chart, type Section, css as chartCss } from './chart'
import { Imaging, ImagingHome, ImagingPatient, css as imagingCss } from './imaging'
import { Claims, css as claimsCss } from './claims'
import { Messages, css as messagesCss } from './messages'
import { HalloweenCorner, css as halloweenCss } from './halloween'
import { About, css as aboutCss } from './about'
import { DebugView, css as debugCss } from './debug'
import { LookCtx, LookMenu, scrollPaneOf, useLookFrame, useLookPrefs, css as looksCss } from './looks'
import type * as T from './types'

// Looks go last: they restyle the screens above them.
const ALL_CSS = FONT_CSS + CORE_CSS + askCss + todayCss + scheduleCss + patientsCss + chartCss + imagingCss + claimsCss + messagesCss + halloweenCss + aboutCss + debugCss + looksCss
// React 18 does not know popover and popovertarget; spread them through as plain lowercase attributes.
const html = (a: Record<string, string | undefined>) => a as object

interface NavItem { key: string; label: string; icon: IconName; count?: keyof Counts; href?: string }
const NAV: NavItem[] = [
  { key: 'today', label: 'Today', icon: 'today' },
  { key: 'schedule', label: 'Schedule', icon: 'calendar' },
  { key: 'patients', label: 'Patients', icon: 'users' },
  { key: 'imaging', label: 'Imaging', icon: 'scan', count: 'findings_draft' },
  { key: 'claims', label: 'Claims', icon: 'claim', count: 'claims_draft' },
  { key: 'messages', label: 'Messages', icon: 'message', count: 'messages_draft' },
]
// Phones: three screens in the bar, the rest in More.
const BAR = NAV.slice(0, 3)
const MORE: NavItem[] = [...NAV.slice(3), { key: 'halloween', label: 'Halloween corner', icon: 'pumpkin' }, { key: 'about', label: 'About and settings', icon: 'info' }]
const COUNT_LABEL: Record<keyof Counts, string> = { findings_draft: 'AI findings to review', claims_draft: 'claim drafts', messages_draft: 'message drafts', runs_active: 'runs' }
const SECTIONS: Section[] = ['chart', 'perio', 'notes', 'images', 'plan']
const SCREENS = ['today', 'schedule', 'patients', 'imaging', 'plans', 'claims', 'messages', 'halloween', 'about', 'debug']

interface Route { screen: string; id: string | null; sub: string | null }
function parse(hash: string): Route {
  const [path] = hash.replace(/^#\/?/, '').split('?')
  const [a = 'today', b = null, c = null] = path.split('/').filter(Boolean)
  if (a === 'patients' && b) return { screen: 'chart', id: b, sub: c }
  return { screen: SCREENS.includes(a) ? a : 'today', id: b, sub: c }
}
const navKeyOf = (screen: string) => screen === 'chart' || screen === 'plans' ? 'patients' : screen === 'halloween' ? 'messages' : screen === 'debug' ? 'about' : screen
const useHash = () => {
  const [h, setH] = useState(window.location.hash)
  useEffect(() => { const f = () => setH(window.location.hash); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  return h
}

export default function DentalPage() {
  const appApi = useAppApi()
  const theme = useTheme()
  const looks = useLookPrefs()
  const notifyHost = useNotify()
  const setBadge = useNavBadge()
  const hash = useHash()
  const route = parse(hash)
  const [boot, setBoot] = useState<{ api: Client; mock: boolean; practice: T.Practice; health: T.Health | null } | { error: ApiError } | null>(null)
  const [userId, setUserId] = useState(() => flag('as') ?? localStorage.getItem('dc-user') ?? 'prov-1')
  const [focus, setFocusState] = useState<{ patient_id: string | null; image_id: string | null }>({ patient_id: null, image_id: null })
  const [asst, setAsst] = useState(false)
  const [more, setMore] = useState(false)
  const [live, setLive] = useState('')
  const [n, setN] = useState(0)
  const [rootOk, setRootOk] = useState(true)
  const [counts, setCounts] = useState<Counts | null>(null)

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
  const refreshBadge = useCallback(() => {
    ready?.api.counts().then(c => { setCounts(c); setBadge(c.findings_draft + c.claims_draft + c.messages_draft) }, () => undefined)
  }, [ready, setBadge])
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
  // Screens without one patient clear the focus, so Ask Kiro never answers about a chart that is not open.
  const patientScreen = route.screen === 'chart' || ((route.screen === 'imaging' || route.screen === 'plans') && !!route.id)
  useEffect(() => { if (!patientScreen) setFocus({ patient_id: null, image_id: null }) }, [patientScreen, route.screen, setFocus])

  // The phone's More sheet is a popover: the browser closes it on Escape or a tap outside and gives focus back to More.
  const sheetRef = useRef<HTMLDivElement>(null)
  const closeMore = useCallback(() => { const el = sheetRef.current; if (el?.matches(':popover-open')) el.hidePopover() }, [])
  const go = useCallback((h: string) => { window.location.hash = h; closeMore() }, [closeMore])
  const pickUser = (id: string) => { setUserId(id); localStorage.setItem('dc-user', id) }
  const dark = theme.mode === 'dark'
  const askBtn = useRef<HTMLButtonElement | null>(null)
  const bottomAsk = useRef<HTMLButtonElement>(null)
  const asstRef = useRef<HTMLElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const openAsk = useCallback(() => {
    const a = document.activeElement
    opener.current = a instanceof HTMLElement && a !== document.body ? a : null
    setAsst(true); closeMore()
    // Into the question box; on screens with no patient there is none, so the Close button (focus stays inside).
    requestAnimationFrame(() => { const a = asstRef.current; (a?.querySelector<HTMLElement>('input:not(:disabled), textarea:not(:disabled)') ?? a?.querySelector<HTMLElement>('button'))?.focus() })
  }, [closeMore])
  // Focus goes back to the button that opened the drawer, else to the Ask button on screen (the header one is hidden
  // on phones). One frame later, once the page is no longer inert.
  const closeAsk = useCallback(() => {
    setAsst(false)
    requestAnimationFrame(() => [opener.current, askBtn.current, bottomAsk.current].find(b => b?.isConnected && b.getClientRects().length > 0)?.focus())
  }, [])
  const navKey = navKeyOf(route.screen)

  // Only the header row sticks (one sticky row: the demo strip scrolls away), so the drawer, the schedule's chair row
  // and the scroll padding need the header's height. The rail layout sets its own --dc-top-h: its demo strip sticks.
  // The drawer docks beside the page only when the app itself (not the window: the host's sidebar takes part of it)
  // is 1024px wide.
  const headRef = useRef<HTMLElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const [overlay, setOverlay] = useState(false)
  useLayoutEffect(() => {
    const head = headRef.current, root = rootRef.current
    if (!head || !root) return
    const bar = root.querySelector<HTMLElement>('.dc-bottom')
    // Scroll padding on the box that scrolls (the dashboard's pane, else the page) keeps focused and jumped-to items
    // clear of the sticky bars. The pane's own values come back when the page leaves.
    const pane = scrollPaneOf(root) ?? (document.scrollingElement instanceof HTMLElement ? document.scrollingElement : null)
    const was = pane ? [pane.style.scrollPaddingTop, pane.style.scrollPaddingBottom] : ['', '']
    const read = () => {
      root.style.setProperty('--dc-top-h', `${Math.round(head.getBoundingClientRect().height)}px`)
      setOverlay(root.getBoundingClientRect().width < 1024)
      if (!pane) return
      const top = parseFloat(getComputedStyle(root).getPropertyValue('--dc-top-h')) || 0
      pane.style.scrollPaddingTop = `${Math.round(top + 8)}px`
      pane.style.scrollPaddingBottom = `${Math.round((bar?.getBoundingClientRect().height ?? 0) + 8)}px`
    }
    read()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read)
    if (ro) { ro.observe(head); ro.observe(root); if (bar) ro.observe(bar) }
    return () => { ro?.disconnect(); if (pane) { pane.style.scrollPaddingTop = was[0]; pane.style.scrollPaddingBottom = was[1] } }
  }, [!!ready])

  // A screen change swaps what <main> holds. When the link that was used goes with it, focus would fall to the page
  // body, so it moves to <main>. Focus that is still inside main (section links, the filmstrip) or in the Ask Kiro
  // drawer stays where it is.
  const mainRef = useRef<HTMLElement>(null)
  const routeKey = `${route.screen}/${route.id ?? ''}/${route.sub ?? ''}`
  const lastRoute = useRef(routeKey)
  useLayoutEffect(() => {
    if (lastRoute.current === routeKey) return
    lastRoute.current = routeKey
    const m = mainRef.current, a = document.activeElement
    if (!m) return
    if (a instanceof HTMLElement && a !== document.body && a.isConnected && (m.contains(a) || asstRef.current?.contains(a))) return
    m.focus({ preventScroll: true })
  }, [routeKey])

  // Narrow app: the drawer is a modal pop-up. popover="manual" lifts it to the top layer; a popover is not modal, so
  // the rest of the app turns inert (all but the announcer, or its messages would go unheard) and Escape closes it.
  const modal = asst && overlay
  useLayoutEffect(() => {
    const root = rootRef.current, el = asstRef.current
    if (!root || !el) return
    if (modal && !el.matches(':popover-open')) el.showPopover()
    if (!modal) { if (el.matches(':popover-open')) el.hidePopover(); return }
    const rest = [...root.querySelectorAll<HTMLElement>(':scope > :not(.dc-body, style, [aria-live]), :scope > .dc-body > :not(.dc-asst)')]
    rest.forEach(x => { x.inert = true })
    // Escape that only cancels an IME word (Chinese, Japanese) must not close the drawer.
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); closeAsk() } }
    // A tap on the dimmed page closes it too. A popover's ::backdrop lets taps through and the page under it is
    // inert, so the tap lands outside the drawer: a press that starts and ends outside it.
    let out = false
    const down = (e: PointerEvent) => { out = !el.contains(e.target as Node) }
    const up = (e: PointerEvent) => { if (out && !el.contains(e.target as Node)) closeAsk(); out = false }
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', down); document.addEventListener('pointerup', up)
    return () => {
      rest.forEach(x => { x.inert = false })
      document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', down); document.removeEventListener('pointerup', up)
    }
  }, [modal, closeAsk])
  useEffect(() => {
    const el = sheetRef.current
    if (!el) return
    const f = (e: Event) => setMore((e as ToggleEvent).newState === 'open')
    el.addEventListener('toggle', f); return () => el.removeEventListener('toggle', f)
  }, [!!ready])

  const wide = useLookFrame(rootRef, !!ready)
  const lookCtx = useMemo(() => ({ ...looks, wide }), [looks, wide])
  const lookAttrs = { 'data-look': looks.look, 'data-layout': looks.layout === 'rail' && wide ? 'rail' : 'top' }
  if (!ready) return <div ref={rootRef} className={cx('dc-root', dark && 'dc-dark')} {...lookAttrs}><style>{ALL_CSS}</style>
    <div className="dc-top"><DemoStrip /><header className="dc-head" ref={headRef}><div className="dc-head-in"><Brand /></div></header></div>
    <main className="dc-main dc-boot">{boot && 'error' in boot ? <><ErrorCard e={boot.error} retry={() => { setBoot(null); setN(n + 1) }} title={boot.error.code === 'backend_missing' ? 'Dental is not reachable' : undefined} />{boot.error.code === 'backend_missing' && <LibraryButton />}</> : <Loading rows={6} />}</main>
  </div>

  const recheckRoot = () => ready.api.health().then(h => { setRootOk(h.test_data_root_ok !== false); return h }, () => null)
  // Run the boot again (same as the error card's retry) instead of reloading the dashboard window.
  const reboot = () => { setBoot(null); setN(x => x + 1) }
  const ctx: Ctx = { api: ready.api, mock: ready.mock, practice: ready.practice, user, people, go, notify, setFocus, refreshBadge, rootOk, recheckRoot, focus, runs, health: ready.health, reboot, counts, openAsk }
  const countOf = (k?: keyof Counts) => (k && counts ? counts[k] : 0)
  const asstKey = (e: RKeyboardEvent) => { if (e.key === 'Escape' && !e.nativeEvent.isComposing && e.keyCode !== 229) { e.stopPropagation(); closeAsk() } }
  // Badges: the number is drawn; screen readers get "3 AI findings to review" as part of the link's own name.
  const badge = (k?: keyof Counts) => { const c = countOf(k); return c > 0 && k ? <span className="dc-count dc-tone-ai"><span aria-hidden="true">{c}</span><span className="dc-sr">, {c} {COUNT_LABEL[k]}</span></span> : null }
  const moreN = MORE.reduce((s, x) => s + countOf(x.count), 0)
  return (
    <AppCtx.Provider value={ctx}><LookCtx.Provider value={lookCtx}>
      <div ref={rootRef} className={cx('dc-root', dark && 'dc-dark')} {...lookAttrs}>
        <style>{ALL_CSS}</style>
        <div className="dc-top">
          <DemoStrip booth={route.screen === 'halloween'} />
          <header className="dc-head" ref={headRef}>
            <div className="dc-head-in">
              <Brand practice={ready.practice.practice.name} />
              <nav className="dc-nav" aria-label="Dental screens">
                {NAV.map(x => (
                  <a key={x.key} href={`#/${x.key}`} aria-current={navKey === x.key ? 'page' : undefined} title={x.label}>
                    <Icon name={x.icon} size={18} /><span className="dc-nav-l">{x.label}</span>{badge(x.count)}
                  </a>))}
              </nav>
              <div className="dc-head-tools">
                <Button ref={askBtn} variant="ghost" className={cx('dc-ask-head', asst && 'is-on')} icon="sparkle" aria-expanded={asst} aria-controls="dc-asst" onClick={() => asst ? closeAsk() : openAsk()}>Ask Kiro</Button>
                <UserMenu user={user} people={people} pick={pickUser} />
              </div>
            </div>
          </header>
        </div>
        {ready.health && !ready.health.ok && <div className="dc-degraded" role="alert">
          <Icon name="alert" size={18} />
          <div><strong>The Dental backend is not fully ready.</strong> {ready.health.degraded ?? 'The demo data is not loaded yet.'} AI runs may fail. <a href="#/about">See the reason in About</a>.</div>
        </div>}
        <div className="dc-body">
          <main className="dc-main" id="dc-main" ref={mainRef} tabIndex={-1}><Screen r={route} /></main>
          {/* A dialog only while it covers the page; docked, it is a plain sidebar (no role, no popover). */}
          <aside ref={asstRef} id="dc-asst" className={cx('dc-asst', asst && 'open')} aria-label="Ask Kiro" onKeyDown={asstKey}
            {...html(overlay ? { popover: 'manual', role: 'dialog', 'aria-modal': asst ? 'true' : undefined } : {})}>
            <div className="dc-asst-h">
              <h2 className="dc-h2"><Icon name="sparkle" size={18} />Ask Kiro</h2>
              <IconButton icon="x" label="Close Ask Kiro" size="sm" onClick={closeAsk} />
            </div>
            <div className="dc-asst-b"><AskKiro screen={route.screen} /></div>
          </aside>
        </div>
        <footer className="dc-foot">
          <span className="dc-foot-b"><b>Dental Crew</b> · {ready.practice.practice.name}</span>
          <a href="#/about">Fact label</a>
          <a href="#/about">Data notice</a>
          <a href="#/about">About and settings</a>
          {ready.mock && <span className="dc-mockchip">Mock data</span>}
        </footer>
        <nav className="dc-bottom" aria-label="Dental screens">
          {BAR.map(x => <a key={x.key} href={`#/${x.key}`} aria-current={navKey === x.key ? 'page' : undefined} onClick={closeMore}><Icon name={x.icon} size={20} /><span>{x.label}</span></a>)}
          <button type="button" aria-expanded={more} aria-controls="dc-sheet" {...html({ popovertarget: 'dc-sheet' })} className={cx(MORE.some(x => x.key === navKey) && 'is-here')}>
            <span className="dc-bottom-i"><Icon name="menu" size={20} />{moreN > 0 && <span className="dc-bottom-dot" aria-hidden="true" />}</span><span>More</span>
            {moreN > 0 && <span className="dc-sr">, {moreN} drafts to review</span>}
          </button>
          <button ref={bottomAsk} type="button" className="dc-bottom-ask" onClick={openAsk}><Icon name="sparkle" size={20} /><span>Ask Kiro</span></button>
        </nav>
        <div ref={sheetRef} className="dc-sheet" id="dc-sheet" role="group" aria-label="More screens" {...html({ popover: 'auto' })}>
          {MORE.map(x => (
            <a key={x.key} href={`#/${x.key}`} className="dc-menu-i" aria-current={navKey === x.key ? 'page' : undefined} onClick={closeMore}>
              <Icon name={x.icon} size={19} /><span>{x.label}</span>{badge(x.count)}
            </a>))}
          <hr className="dc-menu-sep" />
          <label className="dc-field dc-you dc-you-sheet"><span className="dc-field-l">You are</span>
            <span className="dc-select"><select value={user.id} onChange={e => pickUser(e.target.value)}>
              {people.length ? people.map(p => <option key={p.id} value={p.id}>{cleanName(p.name)} · {roleLabel(p.role)}</option>) : <option value="">No staff yet</option>}
            </select><Icon name="down" size={15} /></span>
          </label>
          <span className="dc-demo-roles">{DEMO_ROLES}</span>
        </div>
        <div className="dc-sr" aria-live="polite">{live}</div>
      </div>
    </LookCtx.Provider></AppCtx.Provider>
  )
}

function DemoStrip({ booth = false }: { booth?: boolean }) {
  return (
    <div className="dc-demo">
      {booth
        ? <div className="dc-synth" role="note"><Icon name="pumpkin" size={14} /><strong>DEMO PRACTICE</strong><span>The booth uses the photos you choose.</span></div>
        : <div className="dc-synth" role="note"><Icon name="flag" size={14} /><strong>SYNTHETIC DEMO</strong><span>Made-up patients, public test images</span></div>}
      <FactLine compact />
    </div>
  )
}

function Brand({ practice }: { practice?: string }) {
  return (
    <a className="dc-brand" href="#/today" aria-label="Dental Crew, Today">
      <span className="dc-brand-mark" aria-hidden="true"><Icon name="tooth" size={18} /></span>
      <span className="dc-brand-t"><b>Dental Crew</b>{practice && <span>{cleanName(practice)}</span>}</span>
    </a>
  )
}

// "You are" picker: demo roles decide which buttons show (dentist-only Accept and so on). Not access control.
function UserMenu({ user, people, pick }: { user: T.Person; people: T.Person[]; pick: (id: string) => void }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const btn = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const el = box.current
    const down = (e: PointerEvent) => { if (!el?.contains(e.target as Node)) setOpen(false) }
    // Escape works only while focus is in the menu, and Tab out of it closes it, so the open panel never covers the
    // control that has focus next.
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.isComposing && el?.contains(document.activeElement)) { setOpen(false); btn.current?.focus() } }
    const out = (e: FocusEvent) => { if (e.relatedTarget instanceof Node && !el?.contains(e.relatedTarget)) setOpen(false) }
    document.addEventListener('pointerdown', down); document.addEventListener('keydown', key); el?.addEventListener('focusout', out)
    requestAnimationFrame(() => el?.querySelector<HTMLInputElement>('input:checked, input')?.focus())
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); el?.removeEventListener('focusout', out) }
  }, [open])
  const done = () => { setOpen(false); btn.current?.focus() }
  return (
    <div className="dc-me dc-you-head" ref={box}>
      <button ref={btn} type="button" className="dc-me-b" aria-expanded={open} aria-controls={id} title={`You are ${cleanName(user.name)}. ${DEMO_ROLES}.`} onClick={() => setOpen(!open)}>
        <Avatar name={cleanName(user.name)} tone={user.color} size="sm" />
        <span className="dc-me-t"><b>{cleanName(user.name)}</b><span>{roleLabel(user.role)}</span></span>
        <Icon name="down" size={15} />
      </button>
      {open && <div className="dc-menu" id={id}>
        <fieldset className="dc-menu-set">
          <legend className="dc-menu-h">You are</legend>
          {people.length === 0 && <p className="dc-menu-note">No staff yet. Load the test practice from the debug view.</p>}
          {people.map(p => (
            <label key={p.id} className="dc-menu-i" onClick={e => { if (e.detail > 0) requestAnimationFrame(done) }}>
              <input type="radio" name={`${id}-you`} checked={p.id === user.id} onChange={() => pick(p.id)} onKeyDown={e => { if (e.key === 'Enter') done() }} />
              <Avatar name={cleanName(p.name)} tone={p.color} size="sm" />
              <span>{cleanName(p.name)}<small>{roleLabel(p.role)}</small></span>
            </label>
          ))}
        </fieldset>
        <p className="dc-menu-note dc-demo-roles">{DEMO_ROLES}. The role only decides which buttons show.</p>
        <div className="dc-menu-sep" />
        <LookMenu />
        <div className="dc-menu-sep" />
        <a className="dc-menu-i" href="#/about" onClick={() => setOpen(false)}><Icon name="info" size={17} />About and settings</a>
      </div>}
    </div>
  )
}

function Screen({ r }: { r: Route }) {
  switch (r.screen) {
    case 'today': return <Today />
    case 'schedule': return <Schedule />
    case 'patients': return <Patients />
    case 'chart': return <Chart pid={r.id!} section={SECTIONS.includes(r.sub as Section) ? r.sub as Section : 'chart'} />
    case 'plans': return r.id ? <Chart pid={r.id} section="plan" /> : <PatientPicker title="Treatment plans" sub="Pick a patient to see their plan." to={pid => `#/patients/${pid}/plan`} />
    case 'imaging':
      if (r.id?.startsWith('IMG-')) return <Imaging imageId={r.id} />
      if (r.id) return <ImagingPatient pid={r.id} />
      return <ImagingHome />
    case 'claims': return <Claims cid={r.id} />
    case 'messages': return <Messages mid={r.id} />
    case 'halloween': return <HalloweenCorner />
    case 'debug': return <DebugView />
    case 'about': return <About />
    default: return <Today />
  }
}
