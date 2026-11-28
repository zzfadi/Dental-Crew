// Looks and layouts (0.6). A look is a whole visual world on the same screens, with everything in the same place:
// Soft (the 0.5 design), Console (an instrument panel) and Paper chart (paper and ink). A layout moves the screen
// links: top bar, or a side rail on wide screens. Both are saved on this device; light or dark still follows the
// dashboard. The rail and the pickers live here; each new look's CSS has its own file and loads after this.
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useState, type ReactNode, type RefObject } from 'react'
import { flag } from './api'
import { Icon } from './icons'
import { css as consoleCss } from './look-console'
import { css as paperCss } from './look-paper'
import { Panel, Segmented, cx } from './ui'

export type Look = 'soft' | 'console' | 'paper'
export type Layout = 'top' | 'rail'
export const LOOKS: { key: Look; label: string; hint: string }[] = [
  { key: 'soft', label: 'Soft', hint: 'Calm and rounded: the everyday look.' },
  { key: 'console', label: 'Console', hint: 'An instrument panel: read-outs, keys and signal lights.' },
  { key: 'paper', label: 'Paper chart', hint: 'The paper chart: folder tabs, ink, index cards, stamps.' },
]
export const LAYOUTS: { key: Layout; label: string; hint: string }[] = [
  { key: 'top', label: 'Top bar', hint: 'Screen links across the top.' },
  { key: 'rail', label: 'Side rail', hint: 'Screen links down the left. Wide screens only.' },
]
const LOOK_KEYS = LOOKS.map(x => x.key)
const LAYOUT_KEYS = LAYOUTS.map(x => x.key)

// ?look= and ?layout= win (screenshots and support links), then this device's choice, then the default.
function stored<T extends string>(name: string, ok: T[], d: T): T {
  let v = flag(name)
  if (v === null) try { v = localStorage.getItem(`dc-${name}`) } catch { v = null }
  return ok.includes(v as T) ? v as T : d
}
function save(name: string, v: string) {
  try { localStorage.setItem(`dc-${name}`, v) } catch { /* storage off: the choice lasts until the page reloads */ }
}

export interface LookPrefs { look: Look; layout: Layout; setLook: (v: Look) => void; setLayout: (v: Layout) => void }
export function useLookPrefs(): LookPrefs {
  const [look, setL] = useState<Look>(() => stored('look', LOOK_KEYS, 'soft'))
  const [layout, setY] = useState<Layout>(() => stored('layout', LAYOUT_KEYS, 'top'))
  const setLook = useCallback((v: Look) => { setL(v); save('look', v) }, [])
  const setLayout = useCallback((v: Layout) => { setY(v); save('layout', v) }, [])
  // Another dashboard tab changed it: follow along.
  useEffect(() => {
    const f = (e: StorageEvent) => {
      if (e.key === 'dc-look' && LOOK_KEYS.includes(e.newValue as Look)) setL(e.newValue as Look)
      if (e.key === 'dc-layout' && LAYOUT_KEYS.includes(e.newValue as Layout)) setY(e.newValue as Layout)
    }
    window.addEventListener('storage', f); return () => window.removeEventListener('storage', f)
  }, [])
  return useMemo(() => ({ look, layout, setLook, setLayout }), [look, layout, setLook, setLayout])
}
// The side rail answers to the app's own width, not the window's: the dashboard's sidebar takes part of the window.
// It also needs the demo strip's height (the rail sticks beside it) and the height of the box that scrolls (the
// dashboard may scroll a pane, not the window). Returns whether the app is wide enough for the rail.
const RAIL_MIN = 1024
// The nearest box above the page that scrolls (the dashboard's pane), or null when the window scrolls.
export function scrollPaneOf(root: HTMLElement): HTMLElement | null {
  let pane = root.parentElement
  while (pane && pane !== document.body && !/(auto|scroll|overlay)/.test(getComputedStyle(pane).overflowY)) pane = pane.parentElement
  return pane === document.body ? null : pane
}
export function useLookFrame(rootRef: RefObject<HTMLElement | null>, ready: boolean): boolean {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= RAIL_MIN)
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const pane = scrollPaneOf(root)
    const demo = root.querySelector<HTMLElement>('.dc-demo')
    const last: Record<string, string> = {}
    const put = (k: string, n: number) => { const v = `${Math.round(n)}px`; if (last[k] !== v) { last[k] = v; root.style.setProperty(k, v) } }
    const read = () => {
      const w = root.getBoundingClientRect().width
      put('--dc-app-w', w)
      if (demo) put('--dc-demo-px', demo.getBoundingClientRect().height)
      put('--dc-view-h', pane ? pane.clientHeight : window.innerHeight)
      setWide(w >= RAIL_MIN)
    }
    read()
    window.addEventListener('resize', read)
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read)
    if (ro) { ro.observe(root); if (demo) ro.observe(demo); if (pane) ro.observe(pane) }
    return () => { ro?.disconnect(); window.removeEventListener('resize', read) }
  }, [rootRef, ready])
  return wide
}

// wide: the app is wide enough for the side rail (useLookFrame).
export type LookState = LookPrefs & { wide: boolean }
export const LookCtx = createContext<LookState | null>(null)
export function useLooks(): LookState {
  const c = useContext(LookCtx)
  if (!c) throw new Error('LookCtx is missing')
  return c
}
// Said on screen, not only in a hover title: in a narrow app Side rail is saved but the top bar stays.
const RAIL_NOTE = 'Side rail shows when the app is 1024 px wide or more. Until then the top bar stays.'

// The two pickers in the user menu.
export function LookMenu() {
  const { look, layout, setLook, setLayout, wide } = useLooks()
  return (
    <div className="dc-menu-look">
      <span className="dc-menu-h">Look</span>
      <Segmented label="Look" size="sm" options={LOOKS.map(o => ({ key: o.key, label: o.label, title: o.hint }))} value={look} onChange={setLook} />
      <span className="dc-menu-h">Layout</span>
      <Segmented label="Layout" size="sm" options={LAYOUTS.map(o => ({ key: o.key, label: o.label, title: o.hint }))} value={layout} onChange={setLayout} />
      {!wide && <p className="dc-menu-note">{RAIL_NOTE}</p>}
    </div>
  )
}

// About and settings: the same choices as cards with a small picture of each.
export function LookPanel() {
  const { look, layout, setLook, setLayout, wide } = useLooks()
  const id = useId()
  return (
    <Panel title="Look and layout" icon="contrast" className="dc-about-look" subtitle="Saved on this device. Light or dark still follows the dashboard.">
      <div className="dc-lk-sets">
        <fieldset className="dc-lk-set">
          <legend className="dc-field-l">Look</legend>
          <div className="dc-lk-opts is-3">{LOOKS.map(o => (
            <Choice key={o.key} name={`${id}-look`} on={look === o.key} pick={() => setLook(o.key)} label={o.label} hint={o.hint}>
              <span className="dc-lk-thumb" data-look={o.key} aria-hidden="true"><i /><i /><i /><i /></span>
            </Choice>))}
          </div>
        </fieldset>
        <fieldset className="dc-lk-set">
          <legend className="dc-field-l">Layout</legend>
          <div className="dc-lk-opts is-2">{LAYOUTS.map(o => (
            <Choice key={o.key} name={`${id}-layout`} on={layout === o.key} pick={() => setLayout(o.key)} label={o.label} hint={o.hint}>
              <span className="dc-lk-thumb" data-layout={o.key} aria-hidden="true"><i /><i /><i /><i /></span>
            </Choice>))}
          </div>
          {!wide && <p className="dc-meta">{RAIL_NOTE}</p>}
        </fieldset>
      </div>
    </Panel>
  )
}

function Choice({ name, on, pick, label, hint, children }: { name: string; on: boolean; pick: () => void; label: string; hint: string; children: ReactNode }) {
  return (
    <label className={cx('dc-lk-opt', on && 'is-on')}>
      <input type="radio" name={name} checked={on} onChange={pick} />
      {children}
      <span className="dc-lk-t"><b>{label}</b><span>{hint}</span></span>
      {on && <span className="dc-lk-on" aria-hidden="true"><Icon name="check" size={13} /></span>}
    </label>
  )
}

export const css = `
/* --- looks (0.6). Soft is the 0.5 design and needs no rules here. Console and Paper chart come after this file's
   CSS, from look-console.ts and look-paper.ts. --- */
@media (min-width:1024px){.dc-asst{max-height:calc(var(--dc-view-h,100dvh) - var(--dc-top-h,86px))}}

/* --- layouts: the side rail. index.tsx sets data-layout=rail only when the app itself is 1024 px or wider, so
   narrower apps keep the top bar and the phone bar. --dc-top-h is important here: the 0.5 code measures the top
   bar, which the rail turns into display:contents. The rail is no container: header width rules skip it. --- */
.dc-root[data-layout=rail]{--dc-rail-w:clamp(208px,calc(var(--dc-app-w,1280px) * .18),232px);--dc-top-h:var(--dc-demo-px,28px) !important;--dc-edge-x:var(--dc-pad);display:grid;grid-template-columns:var(--dc-rail-w) minmax(0,1fr);
 grid-template-rows:auto auto 1fr auto;grid-template-areas:"rail demo" "rail warn" "rail body" "rail foot"}
.dc-root[data-layout=rail] .dc-top{display:contents}
.dc-root[data-layout=rail] .dc-demo{grid-area:demo;position:sticky;top:0;z-index:30;max-width:none}
.dc-root[data-layout=rail] .dc-degraded{grid-area:warn}
.dc-root[data-layout=rail] .dc-body{grid-area:body;max-width:none}
.dc-root[data-layout=rail] .dc-foot{grid-area:foot}
.dc-root[data-layout=rail] .dc-head{grid-area:rail;position:sticky;top:0;align-self:start;z-index:31;height:var(--dc-view-h,100dvh);max-width:none;margin:0;container:none;
 border:0;border-right:1px solid var(--dc-rail-line,var(--dc-line));border-radius:0;background:var(--dc-rail-bg,var(--dc-surface));box-shadow:none;-webkit-backdrop-filter:none;backdrop-filter:none}
.dc-root[data-layout=rail] .dc-head-in{flex-direction:column;align-items:stretch;height:100%;max-width:none;min-height:0;margin:0;padding:14px 12px;gap:12px}
.dc-root[data-layout=rail] .dc-brand{align-self:stretch;padding:4px 6px 14px;border-bottom:1px solid var(--dc-rail-line,var(--dc-line))}
.dc-root[data-layout=rail] .dc-brand-t span{display:block;max-width:none;white-space:normal}
.dc-root[data-layout=rail] .dc-nav{flex:1 1 auto;flex-direction:column;align-items:stretch;align-self:stretch;gap:2px;margin:0;padding:0;overflow:visible;border:0;border-radius:0;background:none}
.dc-root[data-layout=rail] .dc-nav a{flex:none;align-self:stretch;height:auto;min-height:40px;margin:0;padding:0 12px;border:1px solid transparent;border-radius:var(--dc-rail-r,8px);
 background:none;box-shadow:none;color:var(--dc-muted);font-size:var(--dc-fs-md)}
.dc-root[data-layout=rail] .dc-nav a:hover{background:var(--dc-hover);color:var(--dc-text)}
.dc-root[data-layout=rail] .dc-nav a .dc-nav-l{display:inline}
.dc-root[data-layout=rail] .dc-nav a .dc-count{margin-left:auto}
.dc-root[data-layout=rail] .dc-nav a[aria-current=page]{background:var(--dc-rail-pick,var(--dc-brand-soft));color:var(--dc-text)}
.dc-root[data-layout=rail] .dc-nav a[aria-current=page]::after{display:var(--dc-rail-bar,block);inset:9px auto 9px -1px;border:0;border-left:3px solid var(--dc-brand);border-radius:0 3px 3px 0}
.dc-root[data-layout=rail] .dc-head-tools{align-self:stretch;flex-direction:column;align-items:stretch;gap:8px;margin:0;padding-top:12px;border-top:1px solid var(--dc-rail-line,var(--dc-line))}
.dc-root[data-layout=rail] .dc-ask-head{justify-content:flex-start;border-color:var(--dc-ai-line);background:var(--dc-ai-bg)}
.dc-root[data-layout=rail] .dc-me-b{width:100%;max-width:none;padding:3px 10px 3px 3px;border-radius:var(--dc-rail-me-r,10px)}
.dc-root[data-layout=rail] .dc-me-b>.dc-icon{margin-left:auto}
.dc-root[data-layout=rail] .dc-me-t{display:flex}
.dc-root[data-layout=rail] .dc-menu{top:auto;bottom:calc(100% + 6px);left:0;right:auto}

/* --- pickers --- */
.dc-menu-look{display:flex;flex-direction:column;gap:6px;padding:0 10px 8px}
.dc-menu-look .dc-menu-h{padding:6px 0 0}
.dc-menu-look .dc-seg{width:100%}
.dc-menu-look .dc-seg-b{flex:1;justify-content:center}
.dc-lk-sets{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:16px 28px}
.dc-lk-set{border:0;margin:0;padding:0;min-width:0}
.dc-lk-set legend{padding:0;margin-bottom:8px}
.dc-lk-opts{display:grid;gap:10px}
.dc-lk-opts.is-3{grid-template-columns:repeat(3,minmax(0,1fr))}
.dc-lk-opts.is-2{grid-template-columns:repeat(2,minmax(0,1fr))}
.dc-lk-opt{position:relative;display:flex;flex-direction:column;gap:8px;padding:8px 8px 10px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-surface);cursor:pointer;min-width:0}
.dc-lk-opt:hover{border-color:var(--dc-line-strong)}
.dc-lk-opt.is-on{border-color:var(--dc-brand);box-shadow:0 0 0 1px var(--dc-brand)}
.dc-lk-opt:has(input:focus-visible){outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-lk-opt input{position:absolute;opacity:0;width:1px;height:1px;margin:0;pointer-events:none}
.dc-lk-t{display:flex;flex-direction:column;gap:2px;padding:0 2px;min-width:0}
.dc-lk-t b{font-size:var(--dc-fs-sm);color:var(--dc-text)}
.dc-lk-t span{font-size:var(--dc-fs-xs);color:var(--dc-muted);text-wrap:pretty}
.dc-lk-on{position:absolute;top:13px;right:13px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--dc-brand);color:var(--dc-brand-fg);box-shadow:0 1px 3px #0003}
@media (max-width:900px){.dc-lk-sets{grid-template-columns:minmax(0,1fr)}}
@media (max-width:520px){.dc-lk-opts.is-3{grid-template-columns:repeat(2,minmax(0,1fr))}}

/* Small pictures. Each look's picture keeps its own colors, so it shows that look from any other one. */
.dc-lk-thumb{position:relative;display:block;aspect-ratio:16/10;overflow:hidden;border-radius:4px;border:1px solid var(--dc-line);background:var(--dc-bg)}
.dc-lk-thumb i{position:absolute;display:block}
.dc-lk-thumb i:nth-child(1){left:0;right:0;top:0;height:17%}
.dc-lk-thumb i:nth-child(2){left:6%;top:27%;width:56%;height:30%}
.dc-lk-thumb i:nth-child(3){left:66%;top:27%;width:28%;height:63%}
.dc-lk-thumb i:nth-child(4){left:6%;top:62%;width:56%;height:28%}
.dc-lk-thumb[data-look=soft]{background:#f6f7f9}
.dc-lk-thumb[data-look=soft] i:nth-child(1){background:#fff;box-shadow:0 1px 0 #e2e5ea}
.dc-lk-thumb[data-look=soft] i:nth-child(n+2){background:#fff;border:1px solid #e2e5ea;border-radius:4px;box-shadow:0 1px 3px #0000001a}
.dc-dark .dc-lk-thumb[data-look=soft]{background:#101216}
.dc-dark .dc-lk-thumb[data-look=soft] i:nth-child(1){background:#171a20;box-shadow:0 1px 0 #2a2f38}
.dc-dark .dc-lk-thumb[data-look=soft] i:nth-child(n+2){background:#171a20;border-color:#2a2f38}
/* Layout pictures use the look in use. */
.dc-lk-thumb[data-layout] i{background:var(--dc-surface);border:1px solid var(--dc-line);border-radius:min(var(--dc-r-md),4px)}
.dc-lk-thumb[data-layout] i:nth-child(1){border-width:0 0 1px;border-radius:0}
.dc-lk-thumb[data-layout] i:nth-child(1)::after{content:"";position:absolute;background:var(--dc-brand);border-radius:2px}
.dc-lk-thumb[data-layout=top] i:nth-child(1)::after{left:30%;bottom:0;width:12%;height:2px}
.dc-lk-thumb[data-layout=rail] i:nth-child(1){right:auto;bottom:0;width:22%;height:auto;border-width:0 1px 0 0}
.dc-lk-thumb[data-layout=rail] i:nth-child(1)::after{left:14%;right:14%;top:24%;height:8%;background:var(--dc-brand-soft);box-shadow:inset 2px 0 0 var(--dc-brand)}
.dc-lk-thumb[data-layout=rail] i:nth-child(2){left:28%;top:10%;width:40%;height:38%}
.dc-lk-thumb[data-layout=rail] i:nth-child(3){left:72%;top:10%;width:22%;height:80%}
.dc-lk-thumb[data-layout=rail] i:nth-child(4){left:28%;top:54%;width:40%;height:36%}
` + consoleCss + paperCss
