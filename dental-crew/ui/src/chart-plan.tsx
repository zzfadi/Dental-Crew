// Treatment plan: phases in order, each item in the office's words and the patient's words, estimates per item
// and per phase, the insurance and patient split, and "Start a claim". Patient view keeps only the plain words
// and the money, for showing the patient across the chair.
import { useState } from 'react'
import { toApiError } from './api'
import { Empty, Loaded, Status, Tooth, fmtDate, money, toothLabel, useApp, useLoad } from './shared'
import { Icon } from './icons'
import { Button, Switch, cx } from './ui'
import type * as T from './types'

const PLAN_ST: Record<string, string> = { proposed: 'Proposed', accepted: 'Accepted', declined: 'Declined', completed: 'Completed' }
const ITEM_ST: Record<string, string> = { planned: 'Planned', scheduled: 'Scheduled', existing: 'Already done', done: 'Done' }
const counted = (it: T.PlanItem) => it.status !== 'existing' && !!it.estimate
const sum = (items: T.PlanItem[], k: 'fee' | 'insurance' | 'patient') => items.filter(counted).reduce((n, i) => n + (i.estimate?.[k] ?? 0), 0)
const pctOf = (a: number, b: number) => (b > 0 ? Math.round((100 * a) / b) : 0)

export function PlanSection({ pid }: { pid: string }) {
  const { api, user, notify, go } = useApp()
  const s = useLoad(() => api.plans(pid), [pid])
  const [pv, setPv] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const startClaim = async (it: T.PlanItem) => {
    setBusy(it.id)
    try {
      const c = (await api.createClaim({ user_id: user.id, patient_id: pid, plan_item_ids: [it.id] })).claim
      notify(`Claim ${c.id} started`, 'success')
      go(`#/claims/${c.id}`)
    } catch (e) { notify(toApiError(e).message, 'error') } finally { setBusy(null) }
  }
  return (
    <Loaded s={s} rows={5}>{d => d.treatment_plans.length === 0
      ? <Empty icon="clipboard" title="No treatment plan on file." sub="A plan the dentist proposes shows here with its phases and estimates." />
      : <div className={cx('dc-stack dc-plan', pv && 'is-pv')}>
        <div className="dc-plan-bar">
          <Switch checked={pv} onChange={setPv} label="Patient view" />
          <span className="dc-meta">{pv ? 'Plain words and estimates only, for showing the patient.' : 'Turn on to show the patient plain words without office details.'}</span>
        </div>
        {d.treatment_plans.map(tp => <PlanCard key={tp.id} tp={tp} pv={pv} busy={busy} onClaim={startClaim} />)}
        <p className="dc-meta dc-plan-note"><Icon name="info" size={14} />{d.estimate_note}</p>
      </div>}
    </Loaded>
  )
}

function PlanCard({ tp, pv, busy, onClaim }: { tp: T.Plan; pv: boolean; busy: string | null; onClaim: (it: T.PlanItem) => void }) {
  const all = tp.phases.flatMap(p => p.items)
  const fee = sum(all, 'fee'), ins = sum(all, 'insurance'), pat = sum(all, 'patient')
  return (
    <section className="dc-panel dc-plan-tp" aria-labelledby={`tp-${tp.id}`}>
      <header className="dc-plan-head">
        <div className="dc-stack dc-plan-ht">
          <h2 id={`tp-${tp.id}`} className="dc-h2">{pv ? 'Your treatment plan' : 'Treatment plan'}{!pv && <span className="dc-id dc-plan-id">{tp.id}</span>}</h2>
          <span className="dc-meta">Made {fmtDate(tp.created_on)}</span>
        </div>
        <Status s={tp.status === 'accepted' ? 'accepted' : tp.status === 'proposed' ? 'planned' : tp.status} label={PLAN_ST[tp.status] ?? tp.status} />
      </header>
      <ol className="dc-plan-phases">
        {[...tp.phases].sort((a, b) => a.n - b.n).map(ph => {
          const sub = sum(ph.items, 'patient'), live = ph.items.some(counted)
          return (
            <li key={ph.n} className="dc-plan-ph">
              <div className="dc-plan-phh">
                <span className="dc-plan-phn dc-num" aria-hidden="true">{ph.n}</span>
                <h3 className="dc-h3">{pv ? ph.name : `Phase ${ph.n}: ${ph.name}`}</h3>
                {live && <span className="dc-plan-sub">{pv ? 'You pay about' : 'Patient est.'} <span className="dc-money">{money(sub)}</span></span>}
              </div>
              <ul className="dc-plan-items">{ph.items.map(it => (
                <li key={it.id} className={cx('dc-plan-it', it.status === 'existing' && 'is-existing')}>
                  <div className="dc-plan-tooth"><Tooth t={it} />{it.surface && <span className="dc-plan-surf" title="Surfaces">{it.surface}</span>}</div>
                  <div className="dc-plan-what">
                    {pv ? <b className="dc-plan-plain">{it.plain_language}</b> : <>
                      <b>{it.plan_wording}</b>
                      <span className="dc-meta">In plain words: {it.plain_language}</span>
                    </>}
                  </div>
                  <div className="dc-plan-st"><Status s={it.status === 'existing' ? 'done' : it.status} label={ITEM_ST[it.status] ?? it.status} /></div>
                  <div className="dc-plan-money">
                    {it.estimate && it.status !== 'existing' ? <dl>
                      {!pv && <div><dt>Fee</dt><dd className="dc-money">{money(it.estimate.fee)}</dd></div>}
                      <div><dt>Insurance est.</dt><dd className="dc-money">{money(it.estimate.insurance)}</dd></div>
                      <div className="is-pat"><dt>{pv ? 'You pay about' : 'Patient est.'}</dt><dd className="dc-money">{money(it.estimate.patient)}</dd></div>
                    </dl> : it.status !== 'existing' && <span className="dc-meta">No estimate yet</span>}
                  </div>
                  {!pv && ['planned', 'scheduled'].includes(it.status) && <div className="dc-plan-act">
                    <Button size="sm" icon="claim" busy={busy === it.id} aria-label={`Start a claim for ${it.tooth ? toothLabel(it) : it.plan_wording}`} onClick={() => onClaim(it)}>Start a claim</Button>
                  </div>}
                </li>))}</ul>
            </li>
          )
        })}
      </ol>
      {fee > 0 && <div className="dc-plan-tot">
        <dl className="dc-plan-sums">
          {!pv && <div><dt>Fee total</dt><dd className="dc-money">{money(fee)}</dd></div>}
          <div><dt>Insurance estimate</dt><dd className="dc-money">{money(ins)}</dd></div>
          <div className="is-pat"><dt>{pv ? 'You pay about' : 'Patient estimate'}</dt><dd className="dc-money">{money(pat)}</dd></div>
        </dl>
        <div className="dc-plan-split" role="img" aria-label={`Insurance pays about ${pctOf(ins, fee)} percent, the patient about ${pctOf(pat, fee)} percent.`}>
          <span className="is-ins" style={{ width: `${pctOf(ins, fee)}%` }} /><span className="is-pat" style={{ width: `${pctOf(pat, fee)}%` }} />
        </div>
        <div className="dc-plan-legend" aria-hidden="true"><span><i className="is-ins" />Insurance {pctOf(ins, fee)}%</span><span><i className="is-pat" />{pv ? 'You' : 'Patient'} {pctOf(pat, fee)}%</span></div>
      </div>}
    </section>
  )
}

export const planCss = `
.dc-plan{gap:16px}
.dc-plan-bar{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center}
.dc-plan-note{display:flex;gap:6px;align-items:flex-start}
.dc-plan-note .dc-icon{margin-top:3px;flex:none}
.dc-plan-head{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 12px;align-items:flex-start}
.dc-plan-ht{gap:2px}
.dc-plan-id{margin-left:10px;font-size:var(--dc-fs-xs);font-weight:600;color:var(--dc-muted)}
.dc-plan-phases{display:flex;flex-direction:column;gap:18px}
.dc-plan-ph{display:flex;flex-direction:column;gap:8px}
.dc-plan-phh{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px}
.dc-plan-phn{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--dc-brand-soft);color:var(--dc-brand);border:1px solid var(--dc-brand-line);font-size:var(--dc-fs-xs);font-weight:700;flex:none}
.dc-plan-sub{margin-left:auto;font-size:var(--dc-fs-sm);font-weight:700;color:var(--dc-text)}
.dc-plan-items{display:flex;flex-direction:column;gap:8px}
.dc-plan-it{display:grid;grid-template-columns:8.5em minmax(0,1fr) auto;grid-template-areas:"tooth what st" "tooth money act";gap:6px 14px;align-items:start;padding:12px 14px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-surface)}
.dc-plan-it.is-existing{background:var(--dc-sunk)}
.dc-plan-it.is-existing .dc-plan-what b{color:var(--dc-body);font-weight:600}
.dc-plan-tooth{grid-area:tooth;display:flex;flex-direction:column;gap:4px;align-items:flex-start}
.dc-plan-surf{font-family:var(--dc-num);font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-body);border:1px solid var(--dc-line-strong);border-radius:5px;padding:0 5px}
.dc-plan-what{grid-area:what;display:flex;flex-direction:column;gap:2px;min-width:0}
.dc-plan-what b{color:var(--dc-text);font-size:var(--dc-fs-md);line-height:1.35}
.dc-plan-plain{font-size:var(--dc-fs-lg)!important}
.dc-plan-st{grid-area:st;justify-self:end}
.dc-plan-money{grid-area:money;min-width:0}
.dc-plan-money dl{display:flex;flex-wrap:wrap;gap:2px 18px}
.dc-plan-money dl>div{display:flex;gap:6px;align-items:baseline}
.dc-plan-money dt{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-plan-money dd{font-size:var(--dc-fs-sm);color:var(--dc-body)}
.dc-plan-money .is-pat dd{font-weight:700;color:var(--dc-text)}
.dc-plan-act{grid-area:act;justify-self:end;align-self:end}
.dc-plan-tot{display:flex;flex-direction:column;gap:8px;border-top:1px solid var(--dc-line);padding-top:14px}
.dc-plan-sums{display:flex;flex-wrap:wrap;gap:8px 28px}
.dc-plan-sums>div{display:flex;flex-direction:column;gap:0}
.dc-plan-sums dt{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-plan-sums dd{font-size:var(--dc-fs-xl);font-weight:700;color:var(--dc-text);line-height:1.25}
.dc-plan-sums .is-pat dd{color:var(--dc-brand)}
.dc-plan-split{display:flex;height:10px;border-radius:5px;overflow:hidden;background:var(--dc-sunk);border:1px solid var(--dc-line)}
.dc-plan-split .is-ins,.dc-plan-legend i.is-ins{background:var(--dc-info)}
.dc-plan-split .is-pat,.dc-plan-legend i.is-pat{background:var(--dc-brand)}
.dc-plan-legend{display:flex;flex-wrap:wrap;gap:4px 16px;font-size:var(--dc-fs-xs);color:var(--dc-body)}
.dc-plan-legend span{display:inline-flex;align-items:center;gap:6px}
.dc-plan-legend i{display:inline-block;width:10px;height:10px;border-radius:3px}
.dc-plan.is-pv .dc-plan-it{padding:14px 16px}
@container dcch (max-width:620px){
 .dc-plan-it{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"tooth st" "what what" "money money" "act act"}
 .dc-plan-tooth{flex-direction:row;align-items:center;gap:8px}
 .dc-plan-act{justify-self:start}
}
`
