// The tooth chart: both arches drawn tooth by tooth (Universal numbers, FDI in each tooth's label), the legend,
// the picked tooth's details and the patient's conditions, most urgent first. On a phone it shows one quadrant.
import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { Client } from './api'
import { AiTag, Empty, Shape, Status, Tooth, fmtDate, toothLabel, useApp, useLoad, useWidth, viewLabel } from './shared'
import { Icon } from './icons'
import { Confidence, IconButton, Panel, Segmented, cx } from './ui'
import type * as T from './types'

export type PatientData = Awaited<ReturnType<Client['patient']>>

// Display order, as the dentist faces the patient: patient's right on the left of the screen.
const UPPER = Array.from({ length: 16 }, (_, i) => i + 1)
const LOWER = Array.from({ length: 16 }, (_, i) => 32 - i)
const U2F: Record<number, string> = {}
UPPER.forEach((u, i) => { U2F[u] = i < 8 ? `1${8 - i}` : `2${i - 7}` })
LOWER.forEach((u, i) => { U2F[u] = i < 8 ? `4${8 - i}` : `3${i - 7}` })
const F2U: Record<string, number> = Object.fromEntries(Object.entries(U2F).map(([u, f]) => [f, Number(u)]))
export const uOf = (t: T.ToothRef): number | null => {
  const u = t.tooth_universal ? Number(t.tooth_universal) : t.tooth ? F2U[t.tooth] : NaN
  return u >= 1 && u <= 32 ? u : null
}
export const refOf = (u: number): T.ToothRef => ({ tooth: U2F[u], tooth_universal: String(u) })

const NAMES = ['third molar', 'second molar', 'first molar', 'second premolar', 'first premolar', 'canine', 'lateral incisor', 'central incisor']
const posOf = (u: number) => (u <= 16 ? (u <= 8 ? u - 1 : 16 - u) : (u <= 24 ? u - 17 : 32 - u))
export function toothName(u: number) {
  const up = u <= 16, right = up ? u <= 8 : u >= 25
  return `${up ? 'Upper' : 'Lower'} ${right ? 'right' : 'left'} ${NAMES[posOf(u)]}`
}
type Kind = 'molar' | 'premolar' | 'canine' | 'lateral' | 'central'
const kindOf = (u: number): Kind => (['molar', 'molar', 'molar', 'premolar', 'premolar', 'canine', 'lateral', 'central'] as Kind[])[posOf(u)]

// Upper tooth in a 40 x 100 box: roots up, crown down toward the bite. Lower teeth are the same shapes flipped.
const CROWN: Record<Kind, string> = {
  molar: 'M5 54C3 64 3 80 6 89C9 95 15 96 20 93C25 96 31 95 34 89C37 80 37 64 35 54Z',
  premolar: 'M9 54C7 64 7 78 10 87C13 93 17 96 20 96C23 96 27 93 30 87C33 78 33 64 31 54Z',
  canine: 'M10 54C8 64 8 76 12 86L20 97L28 86C32 76 32 64 30 54Z',
  lateral: 'M12 54C11 66 11 80 12 93C16 95 24 95 28 93C29 80 29 66 28 54Z',
  central: 'M9 54C8 66 8 80 9 94C15 96 25 96 31 94C32 80 32 66 31 54Z',
}
const ROOT: Record<Kind, string> = {
  molar: 'M7 55C6 40 7 24 11 12C13 9 15 11 15 15C16 26 18 36 20 40C22 36 24 26 25 15C25 11 27 9 29 12C33 24 34 40 33 55Z',
  premolar: 'M11 55C11 38 14 20 18 9C19 6 21 6 22 9C26 20 29 38 29 55Z',
  canine: 'M12 55C12 36 15 16 19 4C19.5 2.5 20.5 2.5 21 4C25 16 28 36 28 55Z',
  lateral: 'M13 55C13 40 16 22 19 12C19.5 10 20.5 10 21 12C24 22 27 40 27 55Z',
  central: 'M12 55C12 40 15 22 19 10C19.5 8 20.5 8 21 10C25 22 28 40 28 55Z',
}

type St = 'treat' | 'watch' | 'done' | 'healthy'
const ORDER: St[] = ['treat', 'watch', 'done', 'healthy']
export const ST_LABEL: Record<string, string> = { treat: 'To treat', watch: 'Watch', done: 'Done', healthy: 'Healthy' }
const SOURCE: Record<string, string> = { plan: 'From the plan', ai_accepted: 'AI, accepted by the dentist', ai_draft: 'AI draft, waiting for the dentist' }
export const srcText = (s: string) => SOURCE[s] ?? s.replace(/_/g, ' ')
const ITEM_ST: Record<string, string> = { planned: 'Planned', scheduled: 'Scheduled', existing: 'Already done' }

interface Draft { f: T.Finding; img: T.Img }
interface Info { st: St; ai: boolean; conds: T.Condition[]; drafts: Draft[]; items: { it: T.PlanItem; phase: string }[] }
const EMPTY: Info = { st: 'healthy', ai: false, conds: [], drafts: [], items: [] }

// One summary per tooth. An AI draft never paints the tooth; it only adds the dashed AI mark until a person decides.
function infoOf(d: PatientData, drafts: Draft[]): Map<number, Info> {
  const m = new Map<number, Info>()
  const at = (u: number) => { let x = m.get(u); if (!x) { x = { ...EMPTY, conds: [], drafts: [], items: [] }; m.set(u, x) } return x }
  for (const c of d.patient.conditions) {
    const u = uOf(c); if (!u) continue
    const x = at(u); x.conds.push(c)
    if (c.source === 'ai_draft') x.ai = true
    else if (ORDER.indexOf(c.status) < ORDER.indexOf(x.st)) x.st = c.status
  }
  for (const dr of drafts) { const u = uOf(dr.f); if (u) { const x = at(u); x.drafts.push(dr); x.ai = true } }
  for (const tp of d.treatment_plans) for (const ph of tp.phases) for (const it of ph.items) { const u = uOf(it); if (u) at(u).items.push({ it, phase: `Phase ${ph.n}, ${ph.name}` }) }
  return m
}

type Q = 'ur' | 'ul' | 'll' | 'lr'
const QUADS: { key: Q; short: string; long: string; full: string; teeth: number[] }[] = [
  { key: 'ur', short: 'UR', long: 'Upper R', full: 'Upper right, teeth 1 to 8', teeth: UPPER.slice(0, 8) },
  { key: 'ul', short: 'UL', long: 'Upper L', full: 'Upper left, teeth 9 to 16', teeth: UPPER.slice(8) },
  { key: 'll', short: 'LL', long: 'Lower L', full: 'Lower left, teeth 17 to 24', teeth: LOWER.slice(8) },
  { key: 'lr', short: 'LR', long: 'Lower R', full: 'Lower right, teeth 25 to 32', teeth: LOWER.slice(0, 8) },
]
const quadOf = (u: number): Q => QUADS.find(q => q.teeth.includes(u))!.key

export function TeethSection({ d, pid }: { d: PatientData; pid: string }) {
  const { api } = useApp()
  const withDrafts = d.images.filter(i => i.findings_draft > 0).map(i => i.image.id)
  const key = withDrafts.join(',')
  // Only images that still wait for the dentist are opened, to mark their teeth.
  const ds = useLoad(() => (key ? Promise.all(key.split(',').map(id => api.image(id))) : Promise.resolve([])), [key])
  const drafts = useMemo<Draft[]>(() => (ds.data ?? []).flatMap(x => x.findings.filter(f => f.state === 'draft').map(f => ({ f, img: x.image }))), [ds.data])
  const info = useMemo(() => infoOf(d, drafts), [d, drafts])
  const [sel, setSel] = useState<number | null>(null)
  // One quadrant at a time once the chart block is phone-sized: under 612px, a 640px window less the page padding.
  const box = useRef<HTMLDivElement>(null)
  const w = useWidth(box)
  const narrow = w > 0 && w < 612
  // On a phone, open the quadrant where the work is.
  const first = useMemo(() => [...info.entries()].sort(([, a], [, b]) => ORDER.indexOf(a.st) - ORDER.indexOf(b.st) || Number(b.ai) - Number(a.ai))[0]?.[0], [info])
  const [quad, setQuad] = useState<Q>(() => (first ? quadOf(first) : 'ur'))
  const pick = (u: number | null) => { setSel(u); if (u) setQuad(quadOf(u)) }
  const hatch = 'dc-odo-hatch' + useId().replace(/[^a-z0-9]/gi, '')
  const byImg = new Map<string, { img: T.Img; n: number; g: number }>()
  for (const x of drafts) { const o = byImg.get(x.img.id); byImg.set(x.img.id, { img: x.img, n: (o?.n ?? 0) + 1, g: (o?.g ?? 0) + (uOf(x.f) ? 0 : 1) }) }
  return (
    <div className="dc-ch-teeth" ref={box}>
      <svg className="dc-odo-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs><pattern id={hatch} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect className="dc-odo-hatch-bg" width="6" height="6" /><line className="dc-odo-hatch-l" x1="1.5" y1="0" x2="1.5" y2="6" />
        </pattern></defs>
      </svg>
      <Panel title="Tooth chart" icon="tooth" className="dc-ch-odo-p"
        subtitle={narrow ? 'Pick a quadrant, then tap a tooth.' : 'Universal numbers. Pick a tooth to see what is on file for it.'}>
        {narrow && <div className="dc-odo-arch">
          <Segmented<Q> label="Arch" size="sm" value={quad} onChange={q => { setQuad(q); setSel(null) }}
            options={QUADS.map(q => ({ key: q.key, label: <><span aria-hidden="true" className="dc-odo-ql">{q.long}</span><span aria-hidden="true" className="dc-odo-qs">{q.short}</span><span className="dc-sr">{q.full}</span></> }))} />
        </div>}
        <Odontogram info={info} sel={sel} onSel={pick} rows={narrow ? [QUADS.find(q => q.key === quad)!.teeth] : [UPPER, LOWER]} hatch={hatch} narrow={narrow} />
        {narrow && sel && <ToothDetail u={sel} inf={info.get(sel) ?? EMPTY} pid={pid} onClose={() => setSel(null)} />}
        <Legend hatch={hatch} />
      </Panel>
      <div className="dc-ch-side">
        {byImg.size > 0 && <div className="dc-note dc-note-ai dc-ch-wait" role="note">
          <Icon name="sparkle" size={16} />
          <div className="dc-stack">
            <b>{drafts.length} AI {drafts.length === 1 ? 'finding waits' : 'findings wait'} for the dentist</b>
            <ul>{[...byImg.values()].map(x => <li key={x.img.id}><a href={`#/imaging/${x.img.id}`}>{viewLabel(x.img)}, {fmtDate(x.img.taken_on)}</a> <span className="dc-meta">· {x.n} to review{x.g === x.n ? ', none tied to a tooth' : x.g ? `, ${x.g} not tied to a tooth` : ''}</span></li>)}</ul>
          </div>
        </div>}
        {!narrow && sel && <ToothDetail u={sel} inf={info.get(sel) ?? EMPTY} pid={pid} onClose={() => setSel(null)} />}
        <Conditions conds={d.patient.conditions} sel={sel} onPick={pick} />
      </div>
    </div>
  )
}

function Odontogram({ info, sel, onSel, rows, hatch, narrow }: { info: Map<number, Info>; sel: number | null; onSel: (u: number | null) => void; rows: number[][]; hatch: string; narrow: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const all = rows.flat()
  const [focusU, setFocusU] = useState<number | null>(null)
  const stop = focusU && all.includes(focusU) ? focusU : sel && all.includes(sel) ? sel : all[0]
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    // Keys with a modifier stay the browser's: its shortcuts and text selection.
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    const u = Number((e.target as HTMLElement).dataset.u)
    if (!u) return
    let r = rows.findIndex(x => x.includes(u)), c = rows[r]?.indexOf(u) ?? -1
    if (r < 0) return
    if (e.key === 'ArrowLeft') c--; else if (e.key === 'ArrowRight') c++; else if (e.key === 'ArrowUp') r--; else if (e.key === 'ArrowDown') r++
    else if (e.key === 'Home') c = 0; else if (e.key === 'End') c = rows[r].length - 1; else return
    // At an edge there is no tooth to move to, so the key keeps its default and the page scrolls.
    if (r < 0 || r >= rows.length || c < 0) return
    c = Math.min(c, rows[r].length - 1)
    const next = rows[r][c]
    if (next === u) return
    e.preventDefault()
    setFocusU(next)
    ref.current?.querySelector<HTMLButtonElement>(`[data-u="${next}"]`)?.focus()
  }
  return (
    <div className={cx('dc-odo', narrow && 'is-quad')}>
      {!narrow && <div className="dc-odo-sides" aria-hidden="true"><span>Patient's right</span><span>Patient's left</span></div>}
      <div ref={ref} className="dc-odo-grid" role="grid" aria-label="Tooth chart, Universal numbers" onKeyDown={onKey}>
        {rows.map(row => {
          const upper = row[0] <= 16
          return (
            <div key={row[0]} role="row" className={cx('dc-odo-row', upper ? 'is-up' : 'is-low')} aria-label={narrow ? undefined : upper ? 'Upper teeth' : 'Lower teeth'}>
              {row.map(u => {
                const inf = info.get(u) ?? EMPTY
                const what = [...inf.conds.map(c => `${ST_LABEL[c.status] ?? c.status}: ${c.label}${c.source === 'ai_draft' ? ' (AI draft)' : ''}`), ...(inf.drafts.length ? [`${inf.drafts.length} AI ${inf.drafts.length === 1 ? 'finding' : 'findings'} to review`] : []), ...(inf.items.length ? [`${inf.items.length} in the plan`] : [])]
                return (
                  <div key={u} role="gridcell" className="dc-odo-cell">
                    <button type="button" data-u={u} tabIndex={u === stop ? 0 : -1} aria-pressed={sel === u} onFocus={() => setFocusU(u)}
                      aria-label={`${toothLabel(refOf(u))}, ${toothName(u)}. ${what.length ? what.join('. ') : 'Nothing charted'}.`}
                      className={cx('dc-odo-t', `is-${inf.st}`, inf.ai && 'is-ai', sel === u && 'is-sel')} onClick={() => onSel(sel === u ? null : u)}>
                      {upper && <span className="dc-odo-n dc-num">{u}</span>}
                      <ToothSvg u={u} st={inf.st} hatch={hatch} />
                      {!upper && <span className="dc-odo-n dc-num">{u}</span>}
                      {inf.ai && <span className="dc-odo-ai" aria-hidden="true"><Icon name="sparkle" size={10} /></span>}
                    </button>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ToothSvg({ u, st, hatch }: { u: number; st: St; hatch: string }) {
  const k = kindOf(u)
  return (
    <svg className="dc-odo-svg" viewBox="0 0 40 100" aria-hidden="true" focusable="false">
      <g transform={u > 16 ? 'matrix(1 0 0 -1 0 100)' : undefined}>
        <path className="dc-odo-root" d={ROOT[k]} />
        <path className="dc-odo-crown" d={CROWN[k]} style={st === 'watch' ? { fill: `url(#${hatch})` } : undefined} />
        {st === 'treat' && <path className="dc-odo-glyph" d="M20 67l6.5 7.5L20 82l-6.5-7.5z" />}
        {st === 'done' && <circle className="dc-odo-glyph" cx="20" cy="75" r="5" />}
      </g>
    </svg>
  )
}

function Swatch({ st, ai, hatch }: { st: St; ai?: boolean; hatch: string }) {
  return (
    <span className={cx('dc-odo-sw', `is-${st}`, ai && 'is-ai')} aria-hidden="true">
      <svg viewBox="2 50 36 48" focusable="false">
        <path className="dc-odo-crown" d={CROWN.molar} style={st === 'watch' ? { fill: `url(#${hatch})` } : undefined} />
        {st === 'treat' && <path className="dc-odo-glyph" d="M20 67l6.5 7.5L20 82l-6.5-7.5z" />}
        {st === 'done' && <circle className="dc-odo-glyph" cx="20" cy="75" r="5" />}
      </svg>
    </span>
  )
}

function Legend({ hatch }: { hatch: string }) {
  return (
    <ul className="dc-odo-legend" aria-label="Chart key">
      <li><Swatch st="treat" hatch={hatch} />To treat</li>
      <li><Swatch st="watch" hatch={hatch} />Watch</li>
      <li><Swatch st="done" hatch={hatch} />Done</li>
      <li><Swatch st="healthy" ai hatch={hatch} />AI draft, waiting for the dentist</li>
      <li><Swatch st="healthy" hatch={hatch} />Nothing charted</li>
    </ul>
  )
}

function ToothDetail({ u, inf, pid, onClose }: { u: number; inf: Info; pid: string; onClose: () => void }) {
  const empty = !inf.conds.length && !inf.drafts.length && !inf.items.length
  return (
    <section className="dc-panel dc-ch-detail" aria-label={`Tooth ${toothLabel(refOf(u))}`} aria-live="polite">
      <header className="dc-panel-h">
        <div className="dc-panel-t">
          <span className="dc-panel-i"><Icon name="tooth" size={17} /></span>
          <div><h2 className="dc-h2">Tooth <Tooth t={refOf(u)} /></h2><p className="dc-panel-sub">{toothName(u)}</p></div>
        </div>
        <IconButton icon="x" label="Close tooth details" size="sm" onClick={onClose} />
      </header>
      {empty && <p className="dc-meta">Nothing charted on this tooth.</p>}
      {inf.conds.length > 0 && <ul className="dc-ch-dlist">{inf.conds.map((c, i) => (
        <li key={i} className={cx(c.source === 'ai_draft' && 'is-ai')}>
          <div className="dc-row"><Status s={c.status} label={ST_LABEL[c.status] ?? c.status} />{c.source === 'ai_draft' && <AiTag />}</div>
          <span className="dc-ch-dt">{c.label}</span>
          <span className="dc-meta">{c.source === 'ai_draft' ? 'Waiting for the dentist. The tooth is not marked until the dentist accepts it.' : srcText(c.source)}</span>
        </li>))}</ul>}
      {inf.drafts.length > 0 && <div className="dc-stack dc-ch-dsec">
        <h3 className="dc-h3">AI findings to review</h3>
        <ul className="dc-ch-dlist">{inf.drafts.map(x => (
          <li key={x.f.id} className="is-ai">
            <span className="dc-ch-dt">{x.f.finding}</span>
            <div className="dc-row"><Confidence level={x.f.confidence} /><a href={`#/imaging/${x.img.id}`}>Review on the {viewLabel(x.img).replace(/^\w/, ch => ch.toLowerCase())}, {fmtDate(x.img.taken_on)}</a></div>
          </li>))}</ul>
      </div>}
      {inf.items.length > 0 && <div className="dc-stack dc-ch-dsec">
        <h3 className="dc-h3">In the treatment plan</h3>
        <ul className="dc-ch-dlist">{inf.items.map(({ it, phase }) => (
          <li key={it.id}>
            <div className="dc-row"><Status s={it.status === 'existing' ? 'done' : 'planned'} label={ITEM_ST[it.status] ?? it.status} /><span className="dc-meta">{phase}</span></div>
            <span className="dc-ch-dt">{it.plain_language}</span>
            <span className="dc-meta">{it.plan_wording}{it.surface ? `, ${it.surface}` : ''}</span>
          </li>))}</ul>
        <a href={`#/patients/${pid}/plan`} className="dc-ch-more">Open the plan<Icon name="right" size={14} /></a>
      </div>}
    </section>
  )
}

function Conditions({ conds, sel, onPick }: { conds: T.Condition[]; sel: number | null; onPick: (u: number | null) => void }) {
  const groups = ORDER.map(s => ({ s, list: conds.filter(c => c.status === s) })).filter(g => g.list.length)
  return (
    <Panel title="Conditions" icon="list" subtitle={conds.length ? `${conds.length} on file, most urgent first.` : undefined} className="dc-ch-conds">
      {!conds.length ? <Empty icon="tooth" title="No conditions charted." sub="Conditions from the plan and accepted AI reads show here." />
        : groups.map(g => (
          <div key={g.s} className="dc-ch-cgroup">
            <h3 className={cx('dc-ch-ch', `dc-tone-${g.s === 'healthy' ? 'muted' : g.s}`)}><Shape s={g.s} />{ST_LABEL[g.s]}<span className="dc-meta">{g.list.length}</span></h3>
            <ul>{g.list.map((c, i) => {
              const u = uOf(c)
              return (
                <li key={i} className={cx('dc-ch-crow', c.source === 'ai_draft' && 'is-ai', u !== null && u === sel && 'is-sel')}>
                  {u ? <button type="button" className="dc-ch-ctooth" aria-pressed={u === sel} title="Show on the chart" onClick={() => onPick(u === sel ? null : u)}><Tooth t={c} /></button>
                    : <span className="dc-ch-ctooth is-gen"><Tooth t={c} /></span>}
                  <span className="dc-ch-cmain">
                    <span className="dc-ch-dt">{c.label}</span>
                    {c.source === 'ai_draft' ? <span className="dc-ch-csrc"><AiTag /><span className="dc-meta">waiting for the dentist</span></span> : <span className="dc-meta">{srcText(c.source)}</span>}
                  </span>
                </li>
              )
            })}</ul>
          </div>
        ))}
    </Panel>
  )
}

export const teethCss = `
.dc-ch-teeth{display:grid;grid-template-columns:minmax(0,1fr);gap:20px;align-items:start}
@container dcch (min-width:940px){.dc-ch-teeth{grid-template-columns:minmax(0,1fr) 340px}}
.dc-odo-defs{position:absolute;width:0;height:0;overflow:hidden}
.dc-ch-side{display:flex;flex-direction:column;gap:16px;min-width:0}
.dc-odo{display:flex;flex-direction:column;gap:6px;max-width:760px;width:100%;margin-inline:auto}
.dc-odo-sides{display:flex;justify-content:space-between;font-size:var(--dc-fs-xs);color:var(--dc-muted);font-weight:600;padding-inline:2px}
.dc-odo-grid{position:relative;display:flex;flex-direction:column;gap:14px}
.dc-odo:not(.is-quad) .dc-odo-grid::before{content:"";position:absolute;left:50%;top:-4px;bottom:-4px;border-left:1px dashed var(--dc-line-strong);pointer-events:none}
.dc-odo:not(.is-quad) .dc-odo-grid::after{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px dashed var(--dc-line-strong);pointer-events:none}
.dc-odo-row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr)) 12px repeat(8,minmax(0,1fr));gap:0}
.dc-odo-row>.dc-odo-cell:nth-child(9){grid-column-start:10}
.dc-odo.is-quad .dc-odo-row{grid-template-columns:repeat(8,minmax(0,1fr))}
.dc-odo.is-quad .dc-odo-row>.dc-odo-cell:nth-child(9){grid-column-start:auto}
.dc-odo-cell{display:flex;min-width:0}
.dc-odo-t{position:relative;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px 1px;border:1.5px solid transparent;border-radius:9px;background:none;cursor:pointer;color:var(--dc-muted)}
.dc-odo-t:hover{background:var(--dc-hover);color:var(--dc-text)}
.dc-odo-t:focus-visible{outline:2px solid var(--dc-brand);outline-offset:1px}
.dc-odo-t.is-ai{border:1.5px dashed var(--dc-ai);background:color-mix(in oklab,var(--dc-ai-bg) 60%,transparent)}
.dc-odo-t.is-sel{border:2px solid var(--dc-brand);background:var(--dc-brand-soft);color:var(--dc-text)}
.dc-odo-t.is-sel.is-ai{border-style:dashed}
.dc-odo-n{font-size:var(--dc-fs-xs);font-weight:700;line-height:1.2;color:inherit}
.dc-odo-t:not(.is-healthy) .dc-odo-n{color:var(--dc-text)}
.dc-odo-t.is-sel .dc-odo-n{color:var(--dc-brand)}
.dc-odo-svg{display:block;width:100%;max-width:44px;height:auto;aspect-ratio:2/5;overflow:visible}
.dc-odo-root{fill:var(--dc-sunk);stroke:var(--dc-line-strong);stroke-width:1.4;stroke-linejoin:round}
.dc-odo-crown{fill:var(--dc-surface);stroke:var(--dc-line-strong);stroke-width:1.6;stroke-linejoin:round}
.is-treat .dc-odo-crown{fill:var(--dc-treat);stroke:var(--dc-treat)}
.is-done .dc-odo-crown{fill:var(--dc-done);stroke:var(--dc-done)}
.is-watch .dc-odo-crown{stroke:var(--dc-warn);stroke-width:2.6}
.dc-odo-glyph{fill:var(--dc-surface)}
.dc-dark .dc-odo-crown{fill:color-mix(in oklab,var(--dc-text) 13%,var(--dc-surface))}
.dc-dark .dc-odo-root{fill:color-mix(in oklab,var(--dc-text) 6%,var(--dc-surface))}
.dc-dark .is-treat .dc-odo-crown{fill:var(--dc-treat)}
.dc-dark .is-done .dc-odo-crown{fill:var(--dc-done)}
.dc-ch-odo-p .dc-ch-detail{box-shadow:none}
.dc-odo-hatch-bg{fill:var(--dc-warn-bg)}
.dc-odo-hatch-l{stroke:var(--dc-warn);stroke-width:2.2}
.dc-odo-ai{position:absolute;top:2px;right:2px;display:grid;place-items:center;width:14px;height:14px;border-radius:50%;background:var(--dc-ai);color:var(--dc-surface)}
.dc-odo-row.is-low .dc-odo-ai{top:auto;bottom:2px}
.dc-odo-arch{display:flex;flex-direction:column;gap:6px}
.dc-odo-arch .dc-seg{display:flex;width:100%}
.dc-odo-arch .dc-seg-b{flex:1 1 0;justify-content:center;padding-inline:4px;min-width:0}
.dc-odo-qs{display:none}
@media (max-width:359px){.dc-odo-ql{display:none}.dc-odo-qs{display:inline}}
.dc-odo-legend{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:var(--dc-fs-xs);color:var(--dc-body);border-top:1px solid var(--dc-line);padding-top:12px}
.dc-odo-legend li{display:inline-flex;align-items:center;gap:6px}
.dc-odo-sw{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:6px;border:1.5px solid transparent}
.dc-odo-sw svg{width:16px;height:16px;display:block}
.dc-odo-sw.is-ai{border:1.5px dashed var(--dc-ai);background:var(--dc-ai-bg)}
.dc-ch-wait{align-items:flex-start}
.dc-ch-wait .dc-stack{gap:4px}
.dc-ch-wait b{color:var(--dc-text)}
.dc-ch-wait ul{display:flex;flex-direction:column;gap:2px}
.dc-ch-detail{border-color:var(--dc-brand-line)}
.dc-ch-detail .dc-panel-sub{text-transform:none}
.dc-ch-dsec{gap:8px}
.dc-ch-dlist{display:flex;flex-direction:column;gap:8px}
.dc-ch-dlist>li{display:flex;flex-direction:column;gap:4px;padding:10px 12px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-sunk)}
.dc-ch-dlist>li.is-ai{border:1.5px dashed var(--dc-ai-line);background:var(--dc-ai-bg)}
.dc-ch-dt{color:var(--dc-text);font-size:var(--dc-fs-sm);font-weight:600;line-height:1.4}
.dc-ch-more{display:inline-flex;align-items:center;gap:4px;font-size:var(--dc-fs-sm);font-weight:600;align-self:flex-start}
.dc-ch-conds{gap:12px}
.dc-ch-cgroup{display:flex;flex-direction:column;gap:6px}
.dc-ch-ch{display:flex;align-items:center;gap:7px;font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;background:none;border:0;padding:0}
.dc-ch-ch .dc-meta{font-family:var(--dc-num);font-size:var(--dc-fs-xs);letter-spacing:0}
.dc-ch-cgroup ul{display:flex;flex-direction:column;gap:4px}
.dc-ch-crow{display:flex;align-items:flex-start;gap:10px;padding:8px 10px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-surface)}
.dc-ch-crow.is-ai{border:1.5px dashed var(--dc-ai-line)}
.dc-ch-crow.is-sel{border-color:var(--dc-brand);background:var(--dc-brand-soft)}
.dc-ch-ctooth{flex:none;min-width:7.2em;text-align:left;border:0;background:none;padding:2px 0;cursor:pointer;color:inherit;border-radius:4px}
.dc-ch-ctooth:hover .dc-tooth{color:var(--dc-brand);text-decoration:underline}
.dc-ch-ctooth.is-gen{cursor:default}
.dc-ch-cmain{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}
.dc-ch-csrc{display:flex;flex-wrap:wrap;gap:4px 8px;align-items:center;margin-top:3px}
@media (max-width:640px){
 .dc-odo-t{padding:3px 0;border-radius:7px}
 .dc-ch-ctooth{min-width:6.4em}
 .dc-ch-crow{flex-wrap:wrap}
}
@media (forced-colors:active){.dc-odo-crown,.dc-odo-root{stroke:CanvasText}.dc-odo-t.is-sel{outline:2px solid Highlight}}
`
