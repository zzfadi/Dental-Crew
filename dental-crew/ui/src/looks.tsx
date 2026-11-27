// Looks and layouts (0.6). A look changes shape and material: Soft (the 0.5 design), Frosted (glass) and Chart
// folder (square, tabbed). A layout moves the screen links: top bar, or a side rail on wide screens. Both are saved
// on this device; light or dark still follows the dashboard. The page CSS for both lives here, after every screen.
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useState, type ReactNode, type RefObject } from 'react'
import { flag } from './api'
import { Icon } from './icons'
import { Panel, Segmented, cx } from './ui'

export type Look = 'soft' | 'frosted' | 'folder'
export type Layout = 'top' | 'rail'
export const LOOKS: { key: Look; label: string; hint: string }[] = [
  { key: 'soft', label: 'Soft', hint: 'Round corners and light shadows.' },
  { key: 'frosted', label: 'Frosted', hint: 'Glass panels on a soft color field.' },
  { key: 'folder', label: 'Chart folder', hint: 'Square corners, folder tabs, color labels.' },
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
export function useLookFrame(rootRef: RefObject<HTMLElement | null>, ready: boolean): boolean {
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.innerWidth >= RAIL_MIN)
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    let pane = root.parentElement
    while (pane && pane !== document.body && !/(auto|scroll|overlay)/.test(getComputedStyle(pane).overflowY)) pane = pane.parentElement
    if (pane === document.body) pane = null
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

export const LookCtx = createContext<LookPrefs | null>(null)
export function useLooks(): LookPrefs {
  const c = useContext(LookCtx)
  if (!c) throw new Error('LookCtx is missing')
  return c
}

// The two pickers in the user menu.
export function LookMenu() {
  const { look, layout, setLook, setLayout } = useLooks()
  return (
    <div className="dc-menu-look">
      <span className="dc-menu-h">Look</span>
      <Segmented label="Look" size="sm" options={LOOKS.map(o => ({ key: o.key, label: o.label, title: o.hint }))} value={look} onChange={setLook} />
      <span className="dc-menu-h">Layout</span>
      <Segmented label="Layout" size="sm" options={LAYOUTS.map(o => ({ key: o.key, label: o.label, title: o.hint }))} value={layout} onChange={setLayout} />
    </div>
  )
}

// About and settings: the same choices as cards with a small picture of each.
export function LookPanel() {
  const { look, layout, setLook, setLayout } = useLooks()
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
/* --- looks (0.6): shape and material. Soft is the 0.5 design and needs no rules here. Component rules sit under
   :where() so they weigh the same as the rule they replace, and screen rules that are more exact still win. --- */
@media (min-width:1024px){.dc-asst{max-height:calc(var(--dc-view-h,100dvh) - var(--dc-top-h,86px))}}

/* Frosted: glass chrome and panels on a soft color field. Blur only where glass sits over moving content. */
.dc-root[data-look=frosted]{--dc-r-sm:10px;--dc-r-md:14px;--dc-r-lg:16px;
 --dc-shadow-sm:var(--fx-sheen),var(--fx-lift);--dc-shadow-md:var(--fx-sheen),0 10px 30px -12px var(--fx-shade);--dc-shadow-lg:0 26px 60px -22px var(--fx-shade);
 --dc-rail-bg:var(--fx-glass-hi);--dc-rail-line:var(--fx-edge);--dc-rail-r:12px;--dc-rail-pick:var(--fx-pick);--dc-rail-bar:none;--dc-rail-me-r:14px;
 background-color:var(--fx-c);background-image:var(--fx-img);background-attachment:fixed}
.dc-root[data-look=frosted]:not(.dc-dark){--fx-c:#e9f0f3;
 --fx-img:radial-gradient(1100px 680px at 6% -10%,#a8e8da 0%,transparent 62%),radial-gradient(900px 680px at 104% 4%,#d3c8ff 0%,transparent 60%),radial-gradient(1200px 900px at 42% 120%,#bfdcff 0%,transparent 62%),radial-gradient(700px 520px at 70% 55%,#d8f1ff 0%,transparent 70%);
 --fx-glass:rgb(255 255 255 / .6);--fx-glass-hi:rgb(255 255 255 / .76);--fx-edge:rgb(255 255 255 / .85);--fx-well:rgb(255 255 255 / .42);--fx-pick:#fff;--fx-row:rgb(246 250 251 / .96);
 --fx-sheen:inset 0 1px 0 rgb(255 255 255 / .9);--fx-lift:0 14px 34px -18px rgb(16 48 66 / .28);--fx-shade:rgb(16 48 66 / .3);
 --dc-bg:#e9f0f3;--dc-surface:var(--fx-glass);--dc-raised:rgb(255 255 255 / .94);--dc-sunk:rgb(255 255 255 / .46);--dc-hover:rgb(255 255 255 / .72);
 --dc-line:rgb(16 48 66 / .1);--dc-line-strong:rgb(16 48 66 / .2)}
.dc-root.dc-dark[data-look=frosted]{--fx-c:#0b1016;
 --fx-img:radial-gradient(1100px 680px at 6% -10%,#0e3a37 0%,transparent 62%),radial-gradient(900px 680px at 104% 4%,#272052 0%,transparent 60%),radial-gradient(1200px 900px at 42% 120%,#11284a 0%,transparent 62%);
 --fx-glass:rgb(30 38 50 / .56);--fx-glass-hi:rgb(24 31 42 / .76);--fx-edge:rgb(255 255 255 / .09);--fx-well:rgb(255 255 255 / .05);--fx-pick:rgb(255 255 255 / .13);--fx-row:rgb(22 28 38 / .96);
 --fx-sheen:inset 0 1px 0 rgb(255 255 255 / .06);--fx-lift:0 18px 40px -20px rgb(0 0 0 / .65);--fx-shade:rgb(0 0 0 / .55);
 --dc-bg:#0b1016;--dc-surface:var(--fx-glass);--dc-raised:rgb(26 33 44 / .97);--dc-sunk:rgb(255 255 255 / .04);--dc-hover:rgb(255 255 255 / .08);
 --dc-line:rgb(255 255 255 / .08);--dc-line-strong:rgb(255 255 255 / .17)}
:where(.dc-root[data-look=frosted]) .dc-top{padding:10px var(--dc-pad) 0}
:where(.dc-root[data-look=frosted]) .dc-demo{max-width:1600px;margin:0 auto 8px;padding:5px 14px;border:1px solid var(--dc-demo-line);border-radius:12px;
 background:color-mix(in oklab,var(--dc-demo-bg) 84%,transparent);-webkit-backdrop-filter:blur(14px) saturate(160%);backdrop-filter:blur(14px) saturate(160%)}
:where(.dc-root[data-look=frosted]) .dc-head{max-width:1600px;margin:0 auto;border:1px solid var(--fx-edge);border-radius:20px;background:var(--fx-glass-hi);
 -webkit-backdrop-filter:blur(22px) saturate(170%);backdrop-filter:blur(22px) saturate(170%);box-shadow:var(--fx-sheen),var(--fx-lift)}
:where(.dc-root[data-look=frosted]) .dc-head-in{padding:0 10px 0 12px;min-height:60px}
:where(.dc-root[data-look=frosted]) :is(.dc-brand-mark,.dc-panel-i){border-radius:11px}
:where(.dc-root[data-look=frosted]) .dc-nav{align-self:center;flex:0 1 auto;gap:2px;padding:4px;margin-left:16px;border:1px solid var(--fx-edge);border-radius:999px;background:var(--fx-well)}
:where(.dc-root[data-look=frosted]) .dc-nav a{min-height:38px;padding:0 14px;border-radius:999px}
:where(.dc-root[data-look=frosted]) .dc-nav a[aria-current=page]{background:var(--fx-pick);box-shadow:0 4px 14px -4px var(--fx-shade)}
:where(.dc-root[data-look=frosted]) .dc-nav a[aria-current=page]::after{display:none}
:where(.dc-root[data-look=frosted]) .dc-nav .dc-count{background:var(--fx-pick);border-color:transparent;box-shadow:0 1px 3px var(--fx-shade)}
:where(.dc-root[data-look=frosted]) .dc-head-tools{margin-left:auto}
:where(.dc-root[data-look=frosted]) .dc-me-b{background:var(--fx-well);border-color:var(--fx-edge)}
:where(.dc-root[data-look=frosted]) .dc-menu{border-color:var(--fx-edge);background:var(--fx-glass-hi);-webkit-backdrop-filter:blur(24px) saturate(170%);backdrop-filter:blur(24px) saturate(170%)}
:where(.dc-root[data-look=frosted]) .dc-menu-i{border-radius:10px}
:where(.dc-root[data-look=frosted]) .dc-panel:where(:not(.dc-hud-alerts)),:where(.dc-root[data-look=frosted]) .dc-table-wrap{border-color:var(--fx-edge)}
:where(.dc-root[data-look=frosted]) :is(.dc-btn,.dc-seg,.dc-seg-b,.dc-preset){border-radius:999px}
:where(.dc-root[data-look=frosted]) .dc-btn:not(.dc-btn-primary,.dc-btn-ai,.dc-btn-ghost,.dc-btn-quiet,.dc-btn-danger){box-shadow:var(--fx-sheen),0 6px 14px -9px var(--fx-shade)}
:where(.dc-root[data-look=frosted]) .dc-btn-primary{box-shadow:0 10px 22px -12px var(--dc-brand)}
:where(.dc-root[data-look=frosted]) .dc-seg{background:var(--fx-well);border-color:var(--fx-edge)}
:where(.dc-root[data-look=frosted]) .dc-seg-b[aria-checked=true]{background:var(--fx-pick);border-color:transparent;box-shadow:0 3px 10px -4px var(--fx-shade)}
:where(.dc-root[data-look=frosted]) :is(.dc-input,.dc-select select,.dc-search input){border-radius:12px}
:where(.dc-root[data-look=frosted]) .dc-table thead th{background:var(--fx-row)}
:where(.dc-root[data-look=frosted]) :is(.dc-asst,.dc-asst-h){background:var(--dc-raised)}
/* The More sheet and the Ask Kiro pop-up float over the page, so the page behind them is blurred, not seen. */
:where(.dc-root[data-look=frosted]) :is(.dc-sheet,.dc-asst:popover-open){-webkit-backdrop-filter:blur(24px) saturate(170%);backdrop-filter:blur(24px) saturate(170%)}
.dc-root[data-look=frosted] :is(.dc-btn,.dc-seg-b,.dc-nav a,.dc-chip,.dc-hud-stat,.dc-preset,.dc-me-b):focus-visible{border-radius:999px}
@media (max-width:640px){
 :where(.dc-root[data-look=frosted]) .dc-demo{margin:8px 8px 0}
 :where(.dc-root[data-look=frosted]) .dc-head{margin:8px 8px 0;top:8px;border-radius:16px}
 :where(.dc-root[data-look=frosted]) .dc-bottom{background:var(--fx-glass-hi);border-top-color:var(--fx-edge);-webkit-backdrop-filter:blur(20px) saturate(170%);backdrop-filter:blur(20px) saturate(170%)}
}
@media (prefers-reduced-transparency:reduce){
 .dc-root[data-look=frosted]:not(.dc-dark){--fx-glass:#f6f9fa;--fx-glass-hi:#fbfcfd;--fx-well:#edf2f4;--fx-row:#f6fafb;--dc-raised:#fff}
 .dc-root.dc-dark[data-look=frosted]{--fx-glass:#17202a;--fx-glass-hi:#1a232e;--fx-well:#202a36;--fx-row:#161c26;--dc-raised:#1a212c}
 :where(.dc-root[data-look=frosted]) .dc-demo{background:var(--dc-demo-bg)}
 /* Solid chrome needs no blur. Important: this is the reader's setting, so it beats the rail's more exact rules. */
 .dc-root[data-look=frosted] *{-webkit-backdrop-filter:none !important;backdrop-filter:none !important}
}

/* Chart folder: square corners, folder tabs, color labels and ruled tables. Flat: lines, no shadows. */
.dc-root[data-look=folder]{--dc-r-sm:2px;--dc-r-md:2px;--dc-r-lg:2px;--dc-shadow-sm:none;--dc-shadow-md:0 0 0 1px var(--dc-line);
 --dc-rail-bg:var(--fo-head);--dc-rail-line:var(--fo-head-line);--dc-rail-r:2px;--dc-rail-pick:var(--dc-bg);--dc-rail-bar:none;--dc-rail-me-r:2px}
.dc-root[data-look=folder]:not(.dc-dark){--dc-bg:#eef1f4;--dc-surface:#fff;--dc-raised:#fff;--dc-sunk:#f2f4f7;--dc-hover:#e7ebf0;
 --dc-line:#cbd2db;--dc-line-strong:#98a3b0;--dc-text:#0f172a;--dc-body:#1e293b;--dc-muted:#556070;--dc-shadow-lg:0 12px 28px rgb(15 23 42 / .16);
 --fo-head:#dfe5ec;--fo-head-line:#aeb8c4;--fo-tab:#cfd7e0;--fo-tab-line:#b9c3ce;--fo-band:#f2f4f7;--fo-zebra:#f7f9fb;--fo-th:#e6ebf0}
.dc-root.dc-dark[data-look=folder]{--dc-bg:#11151b;--dc-surface:#181d24;--dc-raised:#1c222a;--dc-sunk:#1d232b;--dc-hover:#232a33;
 --dc-line:#2c343f;--dc-line-strong:#46515e;--dc-text:#eef2f6;--dc-body:#d2d9e1;--dc-muted:#98a3b1;--dc-shadow-lg:0 14px 34px rgb(0 0 0 / .5);
 --fo-head:#0c1015;--fo-head-line:#2c343f;--fo-tab:#1a2028;--fo-tab-line:#313b47;--fo-band:#1d232b;--fo-zebra:#1b2129;--fo-th:#202731}
:where(.dc-root[data-look=folder]) .dc-head{background:var(--fo-head);border-bottom:0;box-shadow:inset 0 -1px 0 var(--fo-head-line);-webkit-backdrop-filter:none;backdrop-filter:none}
:where(.dc-root[data-look=folder]) .dc-head-in{min-height:58px;align-items:stretch}
:where(.dc-root[data-look=folder]) :is(.dc-brand,.dc-head-tools){align-self:center}
:where(.dc-root[data-look=folder]) .dc-nav{align-items:flex-end;gap:3px;margin-left:16px}
:where(.dc-root[data-look=folder]) .dc-nav a{height:42px;border:1px solid var(--fo-tab-line);border-bottom:0;border-radius:3px 3px 0 0;background:var(--fo-tab);color:var(--dc-body);box-shadow:inset 0 -1px 0 var(--fo-head-line)}
:where(.dc-root[data-look=folder]) .dc-nav a:hover{background:var(--dc-hover);color:var(--dc-text)}
:where(.dc-root[data-look=folder]) .dc-nav a[aria-current=page]{height:46px;background:var(--dc-bg);color:var(--dc-text);border-color:var(--fo-head-line);border-top:3px solid var(--dc-brand);box-shadow:none}
:where(.dc-root[data-look=folder]) .dc-nav a[aria-current=page]::after{display:none}
:where(.dc-root[data-look=folder]) .dc-me-b{border-color:var(--fo-tab-line)}
:where(.dc-root[data-look=folder]) :is(.dc-btn,.dc-seg,.dc-chip,.dc-count,.dc-me-b,.dc-menu-i,.dc-sheet,.dc-brand-mark,.dc-panel-i,.dc-empty-i,.dc-errcard-i,.dc-preset,.dc-ai-tag,.dc-mockchip,.dc-sk,.dc-input,.dc-kbd,
 .dc-hud-visit,.dc-hud-need-i,.dc-sch-alertlink,.dc-sch-dialog,.dc-ch-kind,.dc-img-film-pic,.dc-img-count,.dc-img-hbtn,.dc-img-thumb-pic,.dc-img-stage-btn,.dc-img-zoomtag,.dc-msg-row,.dc-msg-ri,.dc-ask-ni,.dc-ask-sugg){border-radius:2px}
:where(.dc-root[data-look=folder]) :is(.dc-hud-sum .dc-hud-stat,.dc-hud-stat,.dc-search input,.dc-select select,.dc-seg-b){border-radius:2px}
:where(.dc-root[data-look=folder]) .dc-switch-t{border-radius:3px}
:where(.dc-root[data-look=folder]) .dc-switch-t::after{border-radius:2px}
.dc-root[data-look=folder] :focus-visible{border-radius:2px}
:where(.dc-root[data-look=folder]) .dc-panel>.dc-panel-h{margin:-18px -18px 0;padding:10px 18px 10px 22px;background:var(--fo-band);border-bottom:1px solid var(--dc-line);box-shadow:inset 5px 0 0 var(--fo-strip,var(--dc-brand))}
:where(.dc-root[data-look=folder]) .dc-panel.is-flush>.dc-panel-h{margin:0;padding:10px 18px 10px 22px}
:where(.dc-root[data-look=folder]) :is(.dc-hud-alerts,.dc-error){--fo-strip:var(--dc-alert)}
:where(.dc-root[data-look=folder]) .dc-draft{--fo-strip:var(--dc-ai)}
:where(.dc-root[data-look=folder]) .dc-hud-alerts>.dc-panel-h{background:color-mix(in oklab,var(--dc-alert-bg) 80%,var(--dc-surface))}
:where(.dc-root[data-look=folder] .dc-panel>.dc-panel-h) .dc-panel-i{background:var(--dc-surface);box-shadow:0 0 0 1px var(--dc-line)}
:where(.dc-root[data-look=folder]) .dc-chip{padding-left:11px;background:var(--dc-surface);box-shadow:inset 4px 0 0 currentColor}
:where(.dc-root[data-look=folder]) .dc-chip.is-solid{box-shadow:inset 4px 0 0 rgb(255 255 255 / .5)}
:where(.dc-root[data-look=folder]) .dc-hud-stat{padding:6px 10px 6px 15px;background:var(--dc-surface);box-shadow:inset 5px 0 0 var(--dc-hud-c,var(--dc-line-strong))}
:where(.dc-root[data-look=folder]) .dc-seg-b[aria-checked=true]{box-shadow:none}
:where(.dc-root[data-look=folder]) .dc-table thead th{background:var(--fo-th);color:var(--dc-body)}
:where(.dc-root[data-look=folder]) .dc-table tbody tr:nth-child(even)>*{background:var(--fo-zebra)}
:where(.dc-root[data-look=folder]) .dc-foot{border-top-color:var(--fo-head-line)}
@media (max-width:640px){
 :where(.dc-root[data-look=folder]) .dc-panel>.dc-panel-h{margin:-14px -14px 0;padding:9px 14px 9px 19px}
 :where(.dc-root[data-look=folder]) .dc-bottom{background:var(--fo-head);border-top-color:var(--fo-head-line);-webkit-backdrop-filter:none;backdrop-filter:none}
 :where(.dc-root[data-look=folder]) .dc-hud-stat{padding-left:14px;padding-right:8px}
 :where(.dc-root[data-look=folder]) .dc-bottom>*{border-radius:2px}
 /* The open sheet's own rule (:popover-open) is more exact than the list above, so it is named here too. */
 :where(.dc-root[data-look=folder]) .dc-sheet:popover-open{border-radius:2px}
 :where(.dc-root[data-look=folder]) .dc-bottom>[aria-current=page]{background:var(--dc-bg);box-shadow:inset 0 3px 0 var(--dc-brand)}
}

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
/* Frosted: the rail floats as a glass column beside the page. */
.dc-root[data-layout=rail][data-look=frosted]{--dc-top-h:calc(var(--dc-demo-px,28px) + 18px) !important}
.dc-root[data-layout=rail][data-look=frosted] .dc-head{top:10px;height:calc(var(--dc-view-h,100dvh) - 20px);margin:10px 0 10px 10px;border:1px solid var(--fx-edge);border-radius:20px;
 box-shadow:var(--fx-sheen),var(--fx-lift);-webkit-backdrop-filter:blur(22px) saturate(170%);backdrop-filter:blur(22px) saturate(170%)}
.dc-root[data-layout=rail][data-look=frosted] .dc-demo{top:10px;margin:10px 10px 0 12px}
.dc-root[data-layout=rail][data-look=frosted] .dc-nav a[aria-current=page]{box-shadow:0 4px 14px -4px var(--fx-shade)}
/* Chart folder: the open screen is a side tab that joins the page. */
.dc-root[data-layout=rail][data-look=folder] .dc-nav a{color:var(--dc-body)}
.dc-root[data-layout=rail][data-look=folder] .dc-nav a[aria-current=page]{margin-right:-13px;border-color:var(--fo-head-line);border-right-color:transparent;box-shadow:inset 4px 0 0 var(--dc-brand)}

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
.dc-lk-thumb[data-look=frosted]{background:radial-gradient(80% 90% at 0% 0%,#a8e8da,transparent 70%),radial-gradient(70% 90% at 100% 0%,#d3c8ff,transparent 70%),radial-gradient(90% 80% at 50% 110%,#bfdcff,transparent 70%),#e9f0f3}
.dc-lk-thumb[data-look=frosted] i:nth-child(1){left:4%;right:4%;top:6%;height:13%;border-radius:99px;background:rgb(255 255 255 / .72);border:1px solid rgb(255 255 255 / .9)}
.dc-lk-thumb[data-look=frosted] i:nth-child(n+2){border-radius:6px;background:rgb(255 255 255 / .58);border:1px solid rgb(255 255 255 / .9);box-shadow:0 5px 10px -6px rgb(16 48 66 / .4)}
.dc-dark .dc-lk-thumb[data-look=frosted]{background:radial-gradient(80% 90% at 0% 0%,#0e3a37,transparent 70%),radial-gradient(70% 90% at 100% 0%,#272052,transparent 70%),radial-gradient(90% 80% at 50% 110%,#11284a,transparent 70%),#0b1016}
.dc-dark .dc-lk-thumb[data-look=frosted] i:nth-child(1){background:rgb(255 255 255 / .1);border-color:rgb(255 255 255 / .14)}
.dc-dark .dc-lk-thumb[data-look=frosted] i:nth-child(n+2){background:rgb(255 255 255 / .07);border-color:rgb(255 255 255 / .12)}
.dc-lk-thumb[data-look=folder]{background:#eef1f4;border-radius:2px}
.dc-lk-thumb[data-look=folder] i:nth-child(1){background:#dfe5ec;box-shadow:inset 0 -1px 0 #aeb8c4}
.dc-lk-thumb[data-look=folder] i:nth-child(1)::after{content:"";position:absolute;left:28%;bottom:0;width:15%;height:70%;background:#eef1f4;border-top:2px solid var(--dc-brand)}
.dc-lk-thumb[data-look=folder] i:nth-child(n+2){border:1px solid #cbd2db;background:linear-gradient(#f2f4f7 0 26%,#fff 26%);box-shadow:inset 3px 0 0 var(--dc-brand)}
.dc-dark .dc-lk-thumb[data-look=folder]{background:#11151b}
.dc-dark .dc-lk-thumb[data-look=folder] i:nth-child(1){background:#0c1015;box-shadow:inset 0 -1px 0 #2c343f}
.dc-dark .dc-lk-thumb[data-look=folder] i:nth-child(1)::after{background:#11151b}
.dc-dark .dc-lk-thumb[data-look=folder] i:nth-child(n+2){border-color:#2c343f;background:linear-gradient(#1d232b 0 26%,#181d24 26%)}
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
`
