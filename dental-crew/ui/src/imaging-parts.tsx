// Image pieces used by the chart's Images section and the Imaging screens: lazy thumbnails (view, date, credit,
// review state), the thumbnail grid with a type filter, and the X-ray viewer (CSS transforms and filters only;
// nothing is drawn on the pixels).
import { useEffect, useLayoutEffect, useRef, useState, type Dispatch, type KeyboardEvent, type SetStateAction } from 'react'
import { Credit, Empty, UnsetNote, fmtDate, useApp, useLoad, useObjectUrl, viewLabel } from './shared'
import { Icon } from './icons'
import { Chip, Segmented, cx } from './ui'
import type * as T from './types'

// Starts work only once the element is near the screen. Patients carry a dozen or more X-rays, so grids and the
// filmstrip load what is on screen instead of every file at once.
export function useInView<E extends Element>(rootMargin = '240px') {
  const ref = useRef<E>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return }
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setSeen(true); io.disconnect() } }, { rootMargin })
    io.observe(el)
    return () => io.disconnect()
  }, [seen, rootMargin])
  return [ref, seen] as const
}

// The image bytes as a blob URL. Skipped while the test-data folder is unset (the route would answer 409). The
// bytes carry their id, so a viewer never shows the previous image while the next one loads.
export function useImageUrl(id: string | null, enabled = true) {
  const { api, rootOk } = useApp()
  const s = useLoad(() => (id && enabled && rootOk ? api.imageFile(id).then(b => ({ id, b })) : Promise.resolve(null)), [id, enabled, rootOk])
  const url = useObjectUrl(s.data && s.data.id === id ? s.data.b : null)
  return { ...s, url, unset: !rootOk || s.error?.code === 'test_data_root_unset' }
}

export const altOf = (img: T.Img, pid: string | null) => `${viewLabel(img)}, ${fmtDate(img.taken_on)}, ${pid ?? 'not linked to a patient'}`
export const byNewest = <X extends { image: T.Img }>(a: X, b: X) => b.image.taken_on.localeCompare(a.image.taken_on) || b.image.id.localeCompare(a.image.id)

export function Thumb({ img, drafts }: { img: T.Img; drafts: number }) {
  const { api, rootOk } = useApp()
  const [ref, seen] = useInView<HTMLLIElement>()
  const f = useImageUrl(img.id, seen)
  const info = useLoad(() => (seen && rootOk ? api.image(img.id) : Promise.resolve(null)), [img.id, seen, rootOk])
  return (
    <li ref={ref} className={cx('dc-thumb', drafts > 0 && 'has-drafts')}>
      <a className="dc-img-thumb-a" href={`#/imaging/${img.id}`}>
        <span className="dc-img-thumb-pic">
          {f.url ? <img src={f.url} alt="" draggable={false} /> : <span className="dc-img-thumb-ph" aria-hidden="true">{f.loading && seen && !f.unset ? <span className="dc-spin" /> : <Icon name={img.type === 'photo' ? 'camera' : 'scan'} size={24} />}</span>}
          {drafts > 0 && <span className="dc-img-thumb-flag"><Chip tone="ai" dashed icon="sparkle">{drafts} to review</Chip></span>}
        </span>
        <span className="dc-img-thumb-t">
          <b>{viewLabel(img)}</b>
          <span className="dc-meta">{fmtDate(img.taken_on)} · <span className="dc-num">{img.id}</span></span>
        </span>
      </a>
      {f.unset && <UnsetNote small />}
      {!f.unset && f.error && <span className="dc-meta dc-img-thumb-err"><Icon name="alert" size={14} />Could not load this image.</span>}
      {f.url && info.data && <Credit d={info.data} small />}
    </li>
  )
}

type Kind = 'all' | 'xray' | 'photo'
export function ImageGrid({ images, empty = 'No images for this patient yet.' }: { images: { image: T.Img; findings_draft: number }[]; empty?: string }) {
  const [kind, setKind] = useState<Kind>('all')
  if (images.length === 0) return <Empty icon="image" title={empty} sub="X-rays and photos show here once they are on file." />
  const xr = images.filter(i => i.image.type === 'xray').length, ph = images.length - xr
  // Images that wait for the dentist first, then newest first.
  const list = images.filter(i => kind === 'all' || i.image.type === kind)
    .sort((a, b) => Number(b.findings_draft > 0) - Number(a.findings_draft > 0) || byNewest(a, b))
  return (
    <div className="dc-stack dc-img-gridw">
      {xr > 0 && ph > 0 && <Segmented<Kind> label="Image type" size="sm" value={kind} onChange={setKind}
        options={[{ key: 'all', label: 'All', count: images.length }, { key: 'xray', label: 'X-rays', count: xr }, { key: 'photo', label: 'Photos', count: ph }]} />}
      <ul className="dc-img-thumbs">{list.map(i => <Thumb key={i.image.id} img={i.image} drafts={i.findings_draft} />)}</ul>
    </div>
  )
}

// --- viewer ---
export interface View { z: number; x: number; y: number; b: number; c: number; inv: boolean }
export const FIT: View = { z: 1, x: 0, y: 0, b: 100, c: 100, inv: false }
const round = (n: number) => Math.round(n * 10000) / 10000
const zoomTo = (v: View, to: number): View => { const z = round(Math.min(8, Math.max(0.5, to))); return { ...v, z, ...(z <= 1 ? { x: 0, y: 0 } : {}) } }
export const zoomIn = (v: View): View => zoomTo(v, v.z * 1.25)
export const zoomOut = (v: View): View => zoomTo(v, v.z / 1.25)
// The picture may not leave its frame: zoomed z times, it overhangs the frame by (z - 1) / 2 of the frame's size on
// each side, so a pan stops there. Returns the same object when nothing moves, so a re-clamp costs no render.
function clampTo(v: View, w: number, h: number): View {
  const mx = Math.max(0, (w * (v.z - 1)) / 2), my = Math.max(0, (h * (v.z - 1)) / 2)
  const x = Math.min(mx, Math.max(-mx, v.x)), y = Math.min(my, Math.max(-my, v.y))
  return x === v.x && y === v.y ? v : { ...v, x: x + 0, y: y + 0 }
}
const PAN = 40
// One key map for every viewer on the page, so the compare view moves with the main one.
export function viewKey(e: KeyboardEvent, setView: Dispatch<SetStateAction<View>>, toggleCompare: () => void) {
  if (e.altKey || e.ctrlKey || e.metaKey) return
  const k = e.key
  const m: Record<string, (v: View) => View> = {
    '+': zoomIn, '=': zoomIn, '-': zoomOut, '_': zoomOut, '0': () => FIT, i: v => ({ ...v, inv: !v.inv }), I: v => ({ ...v, inv: !v.inv }),
    ArrowLeft: v => ({ ...v, x: v.x + PAN }), ArrowRight: v => ({ ...v, x: v.x - PAN }), ArrowUp: v => ({ ...v, y: v.y + PAN }), ArrowDown: v => ({ ...v, y: v.y - PAN }),
  }
  if (k === 'c' || k === 'C') { e.preventDefault(); toggleCompare(); return }
  if (m[k]) { e.preventDefault(); setView(m[k]) }
}

export function Viewer({ url, alt, view, setView, onKey, loading, failed, retry, unset, caption }: {
  url: string | null; alt: string; view: View; setView: Dispatch<SetStateAction<View>>; onKey: (e: KeyboardEvent) => void
  loading?: boolean; failed?: string | null; retry?: () => void; unset?: boolean; caption?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number } | null>(null)
  const setRef = useRef(setView)
  setRef.current = setView
  const fit = (v: View) => { const el = ref.current; return el ? clampTo(v, el.clientWidth, el.clientHeight) : v }
  // Ctrl or Cmd + wheel (and a trackpad pinch, which sends ctrlKey) zooms; a plain wheel keeps scrolling the page.
  // The step follows the wheel's distance: a pinch sends many small deltas, a mouse notch one large one (about 1.25x).
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const f = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1)
      setRef.current(v => fit(zoomTo(v, v.z * Math.exp(-d / 450))))
    }
    el.addEventListener('wheel', f, { passive: false })
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => setRef.current(fit))
    ro?.observe(el)
    return () => { el.removeEventListener('wheel', f); ro?.disconnect() }
  }, [unset])
  // Keys, the zoom buttons and the compare view change the view outside this frame: pull it back inside.
  useLayoutEffect(() => { if (fit(view) !== view) setView(fit) })
  if (unset) return <div className="dc-viewer-unset"><UnsetNote /></div>
  const zoomed = view.z > 1
  return (
    <div className="dc-img-view">
      <div ref={ref} className={cx('dc-viewer', zoomed && 'is-zoomed')} tabIndex={0} role="group" aria-roledescription="image viewer"
        aria-label={`${alt}. Keys: plus and minus zoom, arrows pan, 0 fits, i inverts, c compares.`} onKeyDown={onKey}
        onPointerDown={e => { if (!e.isPrimary || e.button !== 0 || !zoomed) return; drag.current = { x: e.clientX - view.x, y: e.clientY - view.y }; e.currentTarget.setPointerCapture?.(e.pointerId) }}
        onPointerMove={e => { const d = drag.current; if (d && e.isPrimary) setView(v => fit({ ...v, x: e.clientX - d.x, y: e.clientY - d.y })) }}
        onPointerUp={() => { drag.current = null }} onPointerCancel={() => { drag.current = null }} onLostPointerCapture={() => { drag.current = null }}
        onDoubleClick={() => setView(v => (v.z > 1 ? { ...v, z: 1, x: 0, y: 0 } : { ...v, z: 2 }))}>
        {url ? <img draggable={false} src={url} alt={alt}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`, filter: `brightness(${view.b}%) contrast(${view.c}%)${view.inv ? ' invert(1)' : ''}` }} />
          : failed ? <div className="dc-img-stage-msg" role="alert"><Icon name="alert" size={20} /><span>{failed}</span>{retry && <button type="button" className="dc-img-stage-btn" onClick={retry}>Try again</button>}</div>
          : <div className="dc-img-stage-msg" aria-live="polite">{loading !== false && <span className="dc-spin" aria-hidden="true" />}<span>Loading image…</span></div>}
        <span className="dc-img-zoomtag dc-num" aria-hidden="true">{Math.round(view.z * 100)}%</span>
      </div>
      {caption && <div className="dc-img-cap">{caption}</div>}
    </div>
  )
}

export const partsCss = `
.dc-img-gridw>.dc-seg{align-self:flex-start}
.dc-img-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,190px),1fr));gap:14px}
.dc-thumb{position:relative;display:flex;flex-direction:column;gap:6px;min-width:0;background:var(--dc-surface);border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);padding:8px;box-shadow:var(--dc-shadow-sm)}
.dc-thumb.has-drafts{border-color:var(--dc-ai-line)}
.dc-thumb:hover{border-color:var(--dc-line-strong)}
.dc-thumb:has(.dc-img-thumb-a:focus-visible){outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-thumb .dc-img-thumb-a{display:flex;flex-direction:column;gap:8px;color:inherit;text-decoration:none;min-width:0}
.dc-img-thumb-a:focus-visible{outline:none}
.dc-thumb .dc-img-thumb-a:hover{color:inherit}
.dc-img-thumb-pic{position:relative;display:grid;place-items:center;aspect-ratio:4/3;border-radius:8px;overflow:hidden;background:var(--dc-viewer);color:var(--dc-viewer-text)}
.dc-img-thumb-pic img{width:100%;height:100%;object-fit:cover;display:block}
.dc-img-thumb-ph{display:grid;place-items:center;opacity:.6}
.dc-img-thumb-flag{position:absolute;left:6px;top:6px;display:flex}
.dc-img-thumb-flag .dc-chip{background:var(--dc-surface)}
.dc-img-thumb-t{display:flex;flex-direction:column;gap:1px;min-width:0;padding:0 2px}
.dc-img-thumb-t b{color:var(--dc-text);font-size:var(--dc-fs-sm)}
.dc-img-thumb-err{display:inline-flex;gap:5px;align-items:center;color:var(--dc-alert)}
.dc-thumb .dc-credit{padding:0 2px}
.dc-img-view{display:flex;flex-direction:column;gap:6px;min-width:0}
.dc-viewer{position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:var(--dc-viewer);border:1px solid var(--dc-viewer-line);
 border-radius:var(--dc-r-lg);height:clamp(260px,58vh,660px);touch-action:pan-y pinch-zoom;cursor:default;-webkit-user-select:none;user-select:none}
/* Zoomed, one finger pans the picture (script) and two still zoom the page: pinch-zoom, never none. */
.dc-viewer.is-zoomed{cursor:grab;touch-action:pinch-zoom}
.dc-viewer.is-zoomed:active{cursor:grabbing}
.dc-viewer:focus-visible{outline:3px solid var(--dc-brand);outline-offset:2px}
.dc-viewer img{display:block;width:100%;height:100%;object-fit:contain;transform-origin:center;transition:filter .12s;will-change:transform}
.dc-img-stage-msg{display:flex;flex-direction:column;align-items:center;gap:8px;color:var(--dc-viewer-text);font-size:var(--dc-fs-sm);text-align:center;padding:16px}
.dc-img-stage-btn{border:1px solid var(--dc-viewer-line);background:var(--dc-viewer-2);color:var(--dc-viewer-text);border-radius:8px;padding:6px 12px;min-height:36px;cursor:pointer;font-weight:600}
.dc-img-zoomtag{position:absolute;right:10px;bottom:10px;font-size:.6875rem;color:var(--dc-viewer-text);background:color-mix(in oklab,var(--dc-viewer) 70%,transparent);border:1px solid var(--dc-viewer-line);border-radius:6px;padding:1px 6px;pointer-events:none}
.dc-img-cap{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-viewer-unset{display:grid;place-items:center;min-height:clamp(220px,40vh,420px);border:1px dashed var(--dc-warn-line);border-radius:var(--dc-r-lg);background:var(--dc-sunk);padding:16px}
@media (forced-colors:active){.dc-viewer{border:1px solid CanvasText}}
`
