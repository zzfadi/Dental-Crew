// Perio chart: the exam summary (bleeding, deep sites, deepest pocket) and one table per arch, six sites per
// tooth in the order the hygienist reads them, with bars so deep spots stand out without reading every number.
import type { CSSProperties } from 'react'
import { Empty, Tooth, fmtLong, nameOf, toothLabel, useApp } from './shared'
import { refOf, uOf } from './chart-teeth'
import { cx } from './ui'
import type * as T from './types'

type Chart = NonNullable<T.Patient['perio_chart']>
const SITES = ['MB', 'B', 'DB', 'ML', 'L', 'DL'] as const
const SITE_NAME: Record<string, string> = { MB: 'mesiofacial', B: 'facial', DB: 'distofacial', ML: 'mesiolingual', L: 'lingual', DL: 'distolingual' }
// Teeth on the left of the screen (patient's right) read distal to mesial; the others mesial to distal.
const leftSide = (u: number) => u <= 8 || u >= 25
const facial = (u: number) => (leftSide(u) ? ['DB', 'B', 'MB'] : ['MB', 'B', 'DB'])
const lingual = (u: number) => (leftSide(u) ? ['DL', 'L', 'ML'] : ['ML', 'L', 'DL'])
const heads = (u: number) => (leftSide(u) ? ['D', 'Mid', 'M'] : ['M', 'Mid', 'D'])

export function PerioSection({ pc }: { pc: Chart | null }) {
  const { people } = useApp()
  if (!pc || pc.rows.length === 0) return <Empty icon="grid" title="No perio chart yet." sub="The hygienist's probing chart shows here once it is on file." />
  const rows = pc.rows.map(r => ({ r, u: uOf(r) })).filter((x): x is { r: T.PerioRow; u: number } => x.u !== null)
  const upper = rows.filter(x => x.u <= 16).sort((a, b) => a.u - b.u)
  const lower = rows.filter(x => x.u > 16).sort((a, b) => b.u - a.u)
  const all = rows.flatMap(x => SITES.map(s => ({ ...x, s, v: x.r.probing_depth_mm[s] }))).filter(x => typeof x.v === 'number')
  const bop = rows.reduce((n, x) => n + x.r.bleeding_on_probing.length, 0)
  const deep4 = all.filter(x => x.v >= 4).length, deep6 = all.filter(x => x.v >= 6).length
  const top = all.reduce<(typeof all)[number] | null>((m, x) => (!m || x.v > m.v ? x : m), null)
  const mobile = rows.filter(x => x.r.mobility > 0)
  const pct = all.length ? Math.round((100 * bop) / all.length) : 0
  return (
    <div className="dc-stack dc-perio">
      <section className="dc-panel dc-perio-sum" aria-label="Perio exam summary">
        <dl className="dc-perio-facts">
          <div><dt>Exam</dt><dd>{fmtLong(pc.exam_date)}</dd><dd className="dc-meta">by {nameOf(people, pc.examiner_id)}</dd></div>
          <div className={cx(pct >= 30 ? 'is-alert' : pct >= 10 && 'is-warn')}><dt>Bleeding on probing</dt><dd><b className="dc-num">{pct}%</b> of sites</dd><dd className="dc-meta dc-num">{bop} of {all.length}</dd></div>
          <div className={cx(deep4 > 0 && 'is-warn')}><dt>Pockets 4 mm or deeper</dt><dd><b className="dc-num">{deep4}</b> of {all.length} sites</dd><dd className="dc-meta">{deep6 ? `${deep6} at 6 mm or more` : 'none at 6 mm or more'}</dd></div>
          {top && <div className={cx(top.v >= 5 && 'is-alert')}><dt>Deepest pocket</dt><dd><b className="dc-num">{top.v}</b> mm at <Tooth t={top.r} /></dd><dd className="dc-meta">{SITE_NAME[top.s]} site</dd></div>}
          <div><dt>Teeth charted</dt><dd><b className="dc-num">{rows.length}</b> of 32</dd><dd className="dc-meta">{mobile.length ? `Mobility on ${mobile.map(x => `#${x.u}`).join(', ')}` : 'No mobility recorded'}</dd></div>
        </dl>
      </section>
      {upper.length > 0 && <ArchTable title="Upper teeth" rows={upper} order={['facial', 'lingual']} />}
      {lower.length > 0 && <ArchTable title="Lower teeth" rows={lower} order={['lingual', 'facial']} />}
      <ul className="dc-perio-key" aria-label="Perio chart key">
        <li><span className="dc-perio-kv">3</span>1 to 3 mm</li>
        <li><span className="dc-perio-kv is-4">4</span>4 mm, watch</li>
        <li><span className="dc-perio-kv is-5">5</span>5 mm or more</li>
        <li><span className="dc-perio-drop" aria-hidden="true" />Bleeding on probing</li>
        <li className="dc-meta">D distal, M mesial, as seen facing the patient.</li>
      </ul>
    </div>
  )
}

function ArchTable({ title, rows, order }: { title: string; rows: { r: T.PerioRow; u: number }[]; order: ('facial' | 'lingual')[] }) {
  const upper = rows[0].u <= 16
  const label = (k: 'facial' | 'lingual') => (k === 'facial' ? 'Facial' : upper ? 'Palatal' : 'Lingual')
  return (
    <section className="dc-perio-arch" aria-label={title}>
      <h2 className="dc-h3">{title}</h2>
      <div className="dc-table-wrap dc-perio-wrap" tabIndex={0} role="region" aria-label={`${title}, probing depths in mm. Scrolls sideways on small screens.`}>
        <table className="dc-table dc-perio-t">
          <colgroup><col className="dc-perio-hc" /></colgroup>
          {rows.map(x => <colgroup key={x.u} span={3} />)}
          <thead>
            <tr><th scope="col" className="dc-perio-rh">Tooth</th>{rows.map(x => <th key={x.u} scope="colgroup" colSpan={3} className="dc-perio-th"><Tooth t={x.r.tooth_universal ? x.r : refOf(x.u)} /></th>)}</tr>
            <tr className="dc-perio-sub"><th scope="col" className="dc-perio-rh"><span className="dc-sr">Site</span></th>{rows.map(x => heads(x.u).map((h, i) => <th key={`${x.u}${i}`} scope="col" className={cx(i === 0 && 'is-first')}>{h}</th>))}</tr>
          </thead>
          <tbody>
            {order.map(k => (
              <tr key={k}>
                <th scope="row" className="dc-perio-rh">{label(k)}</th>
                {rows.map(x => (k === 'facial' ? facial(x.u) : lingual(x.u)).map((s, i) => {
                  const v = x.r.probing_depth_mm[s], bleed = x.r.bleeding_on_probing.includes(s)
                  return (
                    <td key={`${x.u}${s}`} className={cx('dc-perio-d', i === 0 && 'is-first', v >= 5 ? 'is-5' : v === 4 && 'is-4')} title={`${toothLabel(x.r.tooth_universal ? x.r : refOf(x.u))} ${SITE_NAME[s]}: ${v ?? '–'} mm${bleed ? ', bleeding' : ''}`}>
                      <span className="dc-perio-cell">
                        <span className="dc-perio-v dc-num">{v ?? '–'}</span>
                        {bleed && <><span className="dc-perio-drop" aria-hidden="true" /><span className="dc-sr"> bleeding</span></>}
                      </span>
                      {typeof v === 'number' && <span className="dc-perio-bar" aria-hidden="true" style={{ '--d': Math.min(v, 9) } as CSSProperties} />}
                    </td>
                  )
                }))}
              </tr>
            ))}
            <tr className="dc-perio-extra">
              <th scope="row" className="dc-perio-rh">Recession</th>
              {rows.map(x => <td key={x.u} colSpan={3} className="dc-num is-first">{x.r.recession_mm} mm</td>)}
            </tr>
            <tr className="dc-perio-extra">
              <th scope="row" className="dc-perio-rh">Mobility</th>
              {rows.map(x => <td key={x.u} colSpan={3} className={cx('dc-num is-first', x.r.mobility > 0 && 'is-mob')}>{x.r.mobility > 0 ? `Grade ${x.r.mobility}` : 'None'}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

export const perioCss = `
.dc-perio{gap:18px}
.dc-perio-sum{padding:14px 18px}
.dc-perio-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,118px),1fr));gap:12px}
.dc-perio-facts>div{display:flex;flex-direction:column;gap:2px;padding-left:12px;border-left:3px solid var(--dc-line)}
.dc-perio-facts>div.is-warn{border-left-color:var(--dc-warn)}
.dc-perio-facts>div.is-alert{border-left-color:var(--dc-alert)}
.dc-perio-facts dt{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-perio-facts dd{color:var(--dc-text);font-size:var(--dc-fs-sm)}
.dc-perio-facts dd b{font-size:var(--dc-fs-xl);font-weight:700;line-height:1.2}
.dc-perio-facts dd.dc-meta{color:var(--dc-muted);font-size:var(--dc-fs-xs)}
.dc-perio-arch{display:flex;flex-direction:column;gap:8px;min-width:0}
.dc-perio-wrap:focus-visible{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-perio-wrap{width:fit-content}
.dc-perio-t{width:auto}
.dc-perio-t thead th{vertical-align:middle}
.dc-perio-t th,.dc-perio-t td{padding:6px 5px;text-align:center;vertical-align:top}
.dc-perio-t thead th{text-transform:none;letter-spacing:0}
.dc-perio-t thead .dc-perio-th{font-size:var(--dc-fs-sm);color:var(--dc-text);padding:8px 6px}
.dc-perio-sub th{position:static;font-size:.6875rem;font-weight:600;color:var(--dc-muted);background:var(--dc-surface);padding:3px 4px}
.dc-perio-t .is-first{border-left:1px solid var(--dc-line)}
.dc-perio-t .dc-perio-rh{position:sticky;left:0;z-index:2;text-align:left;background:var(--dc-surface);font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-text);white-space:nowrap;padding-inline:12px 10px;text-transform:none;letter-spacing:0;box-shadow:1px 0 0 var(--dc-line)}
.dc-perio-t thead .dc-perio-rh{background:var(--dc-sunk);z-index:3}
.dc-perio-t thead .dc-perio-sub .dc-perio-rh{background:var(--dc-surface)}
.dc-perio-d{min-width:40px}
.dc-perio-cell{display:inline-flex;align-items:center;gap:2px;justify-content:center}
.dc-perio-v{font-size:var(--dc-fs-sm);font-weight:600;color:var(--dc-body);min-width:1.1em;border-radius:4px;padding:0 3px}
.dc-perio-d.is-4 .dc-perio-v{color:var(--dc-warn);font-weight:700;text-decoration:underline dotted;text-underline-offset:3px}
.dc-perio-d.is-5 .dc-perio-v{color:var(--dc-alert);background:var(--dc-alert-bg);font-weight:800}
.dc-perio-bar{display:block;width:6px;margin:3px auto 0;height:calc(var(--d) * 3px);border-radius:0 0 3px 3px;background:var(--dc-line-strong)}
.dc-perio-d.is-4 .dc-perio-bar{background:var(--dc-warn)}
.dc-perio-d.is-5 .dc-perio-bar{background:var(--dc-alert)}
.dc-perio-drop{display:inline-block;width:7px;height:7px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--dc-alert);flex:none}
.dc-perio-extra td{font-size:var(--dc-fs-xs);color:var(--dc-body);vertical-align:middle}
.dc-perio-extra td.is-mob{color:var(--dc-warn);font-weight:700}
.dc-perio-key{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center;font-size:var(--dc-fs-xs);color:var(--dc-body)}
.dc-perio-key li{display:inline-flex;align-items:center;gap:6px}
.dc-perio-kv{display:inline-grid;place-items:center;min-width:20px;border-radius:4px;font-family:var(--dc-num);font-weight:600;font-size:var(--dc-fs-xs);color:var(--dc-body);border:1px solid var(--dc-line)}
.dc-perio-kv.is-4{color:var(--dc-warn);font-weight:700;text-decoration:underline dotted;text-underline-offset:3px}
.dc-perio-kv.is-5{color:var(--dc-alert);background:var(--dc-alert-bg);border-color:var(--dc-alert-line);font-weight:800}
`
