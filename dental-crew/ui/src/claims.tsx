// Claims: a status filter and list beside one claim (what it covers, the evidence, the AI packet, the dentist's
// decision and the status labels). Nothing is sent to a payer; status changes are labels for the demo.
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { MarkdownRenderer } from '@kirocrew/app-sdk/ui'
import { toApiError } from './api'
import { Icon, type IconName } from './icons'
import { AiTag, Decide, Decided, Empty, FactLine, Loaded, RunFlow, Shape, Tooth, cleanPacket, errText, fmtDate, fmtShort, money, plainPaths, useApp, useLoad } from './shared'
import { Button, PageTitle, Segmented, cx, type Tone } from './ui'
import type * as T from './types'

const ST: Record<string, { label: string; tone: Tone; shape: string }> = {
  draft: { label: 'Draft', tone: 'ai', shape: 'draft' },
  ready: { label: 'Ready to send', tone: 'ok', shape: 'accepted' },
  sent: { label: 'Sent', tone: 'info', shape: 'healthy' },
  needs_info: { label: 'Needs info', tone: 'warn', shape: 'watch' },
  paid: { label: 'Paid', tone: 'done', shape: 'done' },
  denied: { label: 'Denied', tone: 'alert', shape: 'rejected' },
}
const FILTERS: [string, string][] = [['all', 'All'], ['draft', 'Draft'], ['ready', 'Ready'], ['sent', 'Sent'], ['needs_info', 'Needs info'], ['paid', 'Paid'], ['denied', 'Denied']]
// Status labels the backend allows next (routes.CLAIM_MOVES): ready → sent; sent → paid, denied, needs_info; needs_info → sent.
const MOVES: Record<string, { to: string; label: string; icon: IconName; variant: 'primary' | 'secondary' | 'danger' }[]> = {
  ready: [{ to: 'sent', label: 'Mark sent', icon: 'send', variant: 'primary' }],
  sent: [{ to: 'paid', label: 'Mark paid', icon: 'check', variant: 'secondary' }, { to: 'needs_info', label: 'Payer needs info', icon: 'info', variant: 'secondary' }, { to: 'denied', label: 'Mark denied', icon: 'x', variant: 'danger' }],
  needs_info: [{ to: 'sent', label: 'Mark sent again', icon: 'send', variant: 'primary' }],
}
const REJECT_WHY = ['Wrong items', 'Missing evidence', 'Wording needs changes', 'Not needed now']
const DISCLAIMER_BILLING = 'For dentist review only. Not a diagnosis. Not billing advice.'

export function ClaimStatus({ s }: { s: string }) {
  const x = ST[s] ?? { label: s.replace(/_/g, ' '), tone: 'neutral' as Tone, shape: 'dot' }
  return <span className={cx('dc-chip', `dc-tone-${x.tone}`, s === 'draft' && 'is-dashed')}><Shape s={x.shape} /><span>{x.label}</span></span>
}

// A link that looks like a button: navigation stays a link.
const LinkBtn = ({ href, icon, children, size = 'md' }: { href: string; icon?: IconName; children: ReactNode; size?: 'sm' | 'md' }) =>
  <a className={`dc-btn dc-btn-secondary dc-btn-${size}`} href={href}>{icon && <Icon name={icon} size={size === 'sm' ? 15 : 17} />}<span className="dc-btn-l">{children}</span></a>

// One pane or two: read the grid itself, so this follows the CSS below wherever its breakpoint sits.
function useTwoPanes() {
  const ref = useRef<HTMLDivElement>(null)
  const [two, setTwo] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setTwo(getComputedStyle(el).gridTemplateColumns.trim().split(/\s+/).length > 1)
    read()
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect()
  }, [])
  return [ref, two] as const
}

export function Claims({ cid }: { cid: string | null }) {
  const { api } = useApp()
  const [st, setSt] = useState('all')
  const [panes, wide] = useTwoPanes()
  const s = useLoad(() => api.claims(), [])
  const claims = s.data?.claims ?? []
  const counts = useMemo(() => {
    const m: Record<string, number> = { all: claims.length }
    for (const c of claims) m[c.status] = (m[c.status] ?? 0) + 1
    return m
  }, [claims])
  const listed = claims.filter(c => st === 'all' || c.status === st)
  // With two panes, the first claim in the list shows until one is picked, instead of an empty pane.
  const shown = cid ?? (wide ? listed[0]?.id ?? null : null)
  const open = claims.find(c => c.id === shown) ?? null
  const toReview = claims.filter(c => c.packet_state === 'draft').length
  return (
    <div className="dc-stack dc-clm-page">
      <PageTitle eyebrow="Insurance" title="Claims" sub="Paperwork for planned work. No codes, no picking procedures." actions={toReview > 0 ? <span className="dc-chip dc-tone-ai is-dashed"><Icon name="sparkle" size={13} /><span>{toReview} {toReview === 1 ? 'packet' : 'packets'} to review</span></span> : undefined} />
      <div ref={panes} className={cx('dc-clm', cid && 'has-detail')}>
        <div className="dc-clm-bar">
          <Segmented label="Claim status" size="sm" className="dc-clm-filter" value={st} onChange={setSt}
            options={FILTERS.map(([k, l]) => ({ key: k, label: l, count: s.data ? counts[k] ?? 0 : undefined }))} />
        </div>
        <section className="dc-clm-side" aria-label="Claim list">
          <Loaded s={s} rows={4}>{() => listed.length === 0
            ? <Empty icon="claim" title="Nothing here." sub={claims.length === 0 ? 'Claims start from a planned item on a patient\'s treatment plan.' : 'No claim has this status.'} />
            : <ul className="dc-clm-list">{listed.map(c => (
              <li key={c.id}>
                <a className="dc-clm-item" href={`#/claims/${c.id}`} aria-current={shown === c.id ? 'page' : undefined}>
                  <span className="dc-clm-item-t"><b>{c.patient_name ?? c.patient_id}</b><ClaimStatus s={c.status} /></span>
                  <span className="dc-clm-item-m"><span className="dc-id">{c.id}</span> · {c.carrier} · {fmtShort(c.updated_on)}</span>
                  {(c.packet_state === 'draft' || typeof c.amount_billed === 'number') && <span className="dc-clm-item-f">
                    {c.packet_state === 'draft' && <AiTag label="Packet to review" />}
                    {typeof c.amount_billed === 'number' && <span className="dc-money">{money(c.amount_billed)}</span>}
                  </span>}
                </a>
              </li>))}</ul>}
          </Loaded>
        </section>
        <div className="dc-clm-main">
          {shown ? <ClaimDetail key={shown} cid={shown} listed={open} onChange={s.reload} />
            : <div className="dc-panel dc-clm-pick"><Empty icon="claim" title="Pick a claim to see its packet." sub="The packet, the evidence and the dentist's decision show here." /></div>}
        </div>
      </div>
    </div>
  )
}

function Steps({ status, packet }: { status: string; packet: T.Packet | null }) {
  const has = !!packet && packet.state !== 'rejected'
  const done = [has || status !== 'draft', status !== 'draft', ['sent', 'needs_info', 'paid', 'denied'].includes(status), ['paid', 'denied'].includes(status)]
  const labels = ['Packet drafted', 'Dentist accepted', 'Marked sent', status === 'denied' ? 'Denied' : status === 'needs_info' ? 'Payer needs info' : 'Paid']
  const cur = done.findIndex(d => !d)
  return (
    <ol className="dc-clm-steps" aria-label="Claim progress">
      {labels.map((l, i) => {
        const bad = i === 3 && status === 'denied', warn = i === 3 && status === 'needs_info'
        return <li key={l} className={cx(done[i] && 'is-done', i === cur && 'is-now', bad && 'is-bad', warn && 'is-warn')} aria-current={i === cur ? 'step' : undefined}>
          <span className="dc-clm-step-i" aria-hidden="true">{bad ? <Icon name="x" size={13} /> : done[i] ? <Icon name="check" size={13} /> : warn ? <Icon name="info" size={13} /> : i + 1}</span>
          <span className="dc-clm-step-l">{l}</span>
        </li>
      })}
    </ol>
  )
}

function ClaimDetail({ cid, listed, onChange }: { cid: string; listed: T.Claim | null; onChange: () => void }) {
  const { api, user, people, notify, refreshBadge } = useApp()
  const s = useLoad(() => api.claim(cid), [cid])
  const [busy, setBusy] = useState(false)
  const reload = () => { s.reload(); onChange(); refreshBadge() }
  const act = async (f: () => Promise<unknown>, ok: string) => {
    setBusy(true)
    try { await f(); notify(ok, 'success'); reload() } catch (e) { const x = toApiError(e); notify(errText(x.code, x.message), 'error') } finally { setBusy(false) }
  }
  return (
    <section className="dc-panel dc-detail dc-clm-detail" aria-label={`Claim ${cid}`}>
      <a className="dc-clm-back" href="#/claims"><Icon name="back" size={16} />All claims</a>
      <Loaded s={s} rows={6}>{d => {
        const c = d.claim
        const pending = d.drafts_pending ?? 0
        const pid = c.patient_id
        const name = c.patient_name ?? listed?.patient_name ?? pid
        const fees = d.plan_items.reduce((n, i) => n + (i.estimate?.fee ?? 0), 0)
        const billed = typeof c.amount_billed === 'number' ? c.amount_billed : fees
        const pk = d.packet
        const moves = MOVES[c.status] ?? []
        return <>
          <header className="dc-clm-head">
            <div className="dc-clm-head-t">
              <div className="dc-eyebrow">Claim <span className="dc-id">{c.id}</span></div>
              <h2 className="dc-h2"><a className="dc-rowlink" href={`#/patients/${pid}`}>{name}</a></h2>
              <p className="dc-meta">{c.carrier} · updated {fmtDate(c.updated_on)}{billed > 0 && <> · billed <span className="dc-money">{money(billed)}</span></>}</p>
            </div>
            <ClaimStatus s={c.status} />
          </header>
          <Steps status={c.status} packet={pk} />
          {c.payer_note && <div className="dc-note dc-note-warn" role="note"><Icon name="info" size={16} /><span><b>Payer note:</b> {c.payer_note}</span></div>}

          <section className="dc-clm-sec" aria-labelledby={`${cid}-items`}>
            <h3 className="dc-h3" id={`${cid}-items`}>What this claim covers</h3>
            {d.plan_items.length === 0 ? <p className="dc-meta">No plan items on this claim.</p> : <ul className="dc-clm-items">{d.plan_items.map(i => (
              <li key={i.id} className="dc-clm-row">
                <Tooth t={i} />
                <span className="dc-clm-row-t"><span>{i.plain_language}</span><span className="dc-meta">Plan wording: {i.plan_wording}</span></span>
                {i.estimate && <span className="dc-clm-est"><span className="dc-money">{money(i.estimate.fee)}</span><span className="dc-meta">insurance <span className="dc-money">{money(i.estimate.insurance)}</span> · patient <span className="dc-money">{money(i.estimate.patient)}</span></span></span>}
              </li>))}</ul>}
            <p className="dc-meta dc-clm-codes">CDT codes come from the office, not from this tool.</p>
          </section>

          <section className="dc-clm-sec" aria-labelledby={`${cid}-ev`}>
            <h3 className="dc-h3" id={`${cid}-ev`}>Evidence</h3>
            <p className="dc-clm-count">Accepted findings used: <b className="dc-num">{d.accepted_findings.length}</b> · Drafts left: <b className="dc-num">{pending}</b>{pending === 0 && <Icon name="check" size={15} className="dc-clm-okmark" />}</p>
            {d.accepted_findings.length > 0 && <ul className="dc-clm-items">{d.accepted_findings.map(f => (
              <li key={f.id} className="dc-clm-row">
                <Tooth t={f} />
                <span className="dc-clm-row-t"><span>{f.finding}</span><Decided state={f.state} by={f.decided_by} at={f.decided_at} people={people} /></span>
                <a className="dc-clm-img" href={`#/imaging/${f.image_id}`}><Icon name="image" size={14} /><span className="dc-id">{f.image_id}</span></a>
              </li>))}</ul>}
          </section>

          <section className="dc-clm-sec" aria-labelledby={`${cid}-pk`}>
            <h3 className="dc-h3" id={`${cid}-pk`}>Claim packet</h3>
            {c.status === 'draft' && (!pk || pk.state === 'rejected') && <div className="dc-clm-run">
              {pk?.state === 'rejected' && <p className="dc-meta">The last packet was rejected. Kiro can draft a new one.</p>}
              <RunFlow action="draft_claim_packet" label="Draft packet with Kiro" disabled={pending > 0} disabledReason={pending > 0 ? `The dentist must accept or reject ${pending} findings first.` : undefined}
                body={{ patient_id: pid, claim_id: cid }} sends={['Accepted findings only', 'The treatment plan rows for these items']} onDone={reload} />
              {pending > 0 && <LinkBtn href={`#/patients/${pid}/images`} icon="scan">Go to Imaging</LinkBtn>}
            </div>}
            {pk && pk.state !== 'rejected' && <article className={cx('dc-clm-packet', 'dc-packet', pk.state === 'draft' && 'dc-draft')} aria-label="Claim packet">
              <div className="dc-clm-packet-h">
                {pk.state === 'draft' ? <AiTag /> : <span className="dc-chip dc-tone-ok"><Shape s="accepted" /><span>Accepted packet</span></span>}
                <span className="dc-meta">Drafted {fmtDate(pk.created_at)}</span>
              </div>
              <FactLine compact />
              <p className="dc-disclaimer">{DISCLAIMER_BILLING}</p>
              <div className="dc-clm-md"><MarkdownRenderer content={plainPaths(cleanPacket(pk.markdown))} readOnlyCode /></div>
              {pk.state === 'accepted' && <Decided state="accepted" by={pk.accepted_by} at={pk.accepted_at} people={people} />}
            </article>}
            {pk?.state === 'draft' && pending > 0 && <div className="dc-clm-wait">
              <span className="dc-wait dc-pending-reason"><Icon name="clock" size={15} />The dentist must accept or reject {pending} findings first.</span>
              <LinkBtn href={`#/patients/${pid}/images`} icon="scan" size="sm">Go to Imaging</LinkBtn>
            </div>}
            {pk?.state === 'draft' && pending === 0 && <Decide busy={busy} reason presets={REJECT_WHY} acceptLabel="Accept packet" rejectLabel="Reject"
              onAccept={() => act(() => api.acceptClaim(cid, user.id), 'Packet accepted. The claim is ready to send.')}
              onReject={r => act(() => api.rejectClaim(cid, user.id, r), 'Packet rejected')} />}
          </section>

          {moves.length > 0 && <section className="dc-clm-sec dc-clm-moves" aria-labelledby={`${cid}-st`}>
            <h3 className="dc-h3" id={`${cid}-st`}>Status</h3>
            <div className="dc-actions">{moves.map(m => <Button key={m.to} variant={m.variant} icon={m.icon} busy={busy}
              onClick={() => act(() => api.patchClaim(cid, { user_id: user.id, status: m.to }), `${m.label}: done (label only)`)}>{m.label}</Button>)}</div>
            <p className="dc-meta">These are labels for the demo. Nothing goes to a payer.</p>
          </section>}
        </>
      }}</Loaded>
    </section>
  )
}

export const css = `
.dc-clm{display:grid;grid-template-columns:minmax(280px,360px) minmax(0,1fr);gap:20px;align-items:start}
.dc-clm-side{display:flex;flex-direction:column;gap:12px;min-width:0}
.dc-clm-bar{grid-column:1/-1;display:flex;min-width:0}
.dc-clm-bar .dc-clm-filter{flex-wrap:wrap;overflow:visible}
.dc-clm-list{display:flex;flex-direction:column;gap:6px}
.dc-clm-item{display:flex;flex-direction:column;gap:4px;padding:12px 14px;border:1px solid var(--dc-line);border-radius:var(--dc-r-md);background:var(--dc-surface);color:var(--dc-body);text-decoration:none;position:relative}
.dc-root a.dc-clm-item{color:var(--dc-body)}
.dc-clm-item:hover{border-color:var(--dc-line-strong);background:var(--dc-hover)}
.dc-clm-item[aria-current=page]{border-color:var(--dc-brand);box-shadow:inset 3px 0 0 var(--dc-brand);background:color-mix(in oklab,var(--dc-brand-soft) 55%,var(--dc-surface))}
.dc-clm-item-t{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px}
.dc-clm-item-t b{color:var(--dc-text);font-size:var(--dc-fs-md)}
.dc-clm-item-m{font-size:var(--dc-fs-sm);color:var(--dc-muted);overflow-wrap:anywhere}
.dc-clm-item-f{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:space-between;font-size:var(--dc-fs-sm)}
.dc-clm-item-f .dc-money{margin-left:auto}
.dc-clm-main{min-width:0}
.dc-clm-pick{min-height:240px;justify-content:center}
.dc-clm-back{display:none;align-items:center;gap:6px;font-weight:600;font-size:var(--dc-fs-sm);text-decoration:none;min-height:44px;align-self:flex-start}
.dc-clm-detail{gap:18px}
.dc-clm-head{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:flex-start;justify-content:space-between}
.dc-clm-head-t{display:flex;flex-direction:column;gap:3px;min-width:0}
.dc-clm-head .dc-h2{font-size:var(--dc-fs-xl)}
.dc-clm-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0;padding:0;list-style:none;counter-reset:none}
.dc-clm-steps li{display:flex;flex-direction:column;gap:6px;font-size:var(--dc-fs-xs);font-weight:600;color:var(--dc-muted);position:relative;padding-top:2px;min-width:0}
.dc-clm-steps li::before{content:"";position:absolute;top:13px;left:30px;right:4px;height:2px;border-radius:2px;background:var(--dc-line)}
.dc-clm-steps li:last-child::before{display:none}
.dc-clm-steps li.is-done::before{background:var(--dc-ok)}
.dc-clm-step-i{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;border:2px solid var(--dc-line-strong);background:var(--dc-surface);color:var(--dc-muted);font-family:var(--dc-num);font-size:var(--dc-fs-xs);position:relative;z-index:1}
.dc-clm-steps li.is-done .dc-clm-step-i{background:var(--dc-ok);border-color:var(--dc-ok);color:var(--dc-surface)}
.dc-clm-steps li.is-now{color:var(--dc-text)}
.dc-clm-steps li.is-now .dc-clm-step-i{border-color:var(--dc-brand);color:var(--dc-brand);box-shadow:0 0 0 3px color-mix(in oklab,var(--dc-brand) 22%,transparent)}
.dc-clm-steps li.is-warn .dc-clm-step-i{border-color:var(--dc-warn);color:var(--dc-warn);box-shadow:0 0 0 3px color-mix(in oklab,var(--dc-warn) 22%,transparent)}
.dc-clm-steps li.is-warn{color:var(--dc-warn)}
.dc-clm-steps li.is-bad .dc-clm-step-i{background:var(--dc-alert);border-color:var(--dc-alert);color:var(--dc-surface)}
.dc-clm-steps li.is-bad{color:var(--dc-alert)}
.dc-clm-step-l{overflow-wrap:anywhere}
.dc-clm-sec{display:flex;flex-direction:column;gap:10px;border-top:1px solid var(--dc-line);padding-top:16px;min-width:0}
.dc-clm-items{display:flex;flex-direction:column}
.dc-clm-row{display:grid;grid-template-columns:minmax(92px,auto) minmax(0,1fr) auto;gap:4px 14px;align-items:baseline;padding:9px 0;border-bottom:1px dashed var(--dc-line)}
.dc-clm-row:last-child{border-bottom:0}
.dc-clm-row-t{display:flex;flex-direction:column;gap:2px;min-width:0;overflow-wrap:anywhere}
.dc-clm-est{display:flex;flex-direction:column;align-items:flex-end;gap:2px;text-align:right}
.dc-clm-est>.dc-money{font-weight:700;color:var(--dc-text)}
.dc-clm-img{display:inline-flex;align-items:center;gap:5px;font-size:var(--dc-fs-xs);white-space:nowrap}
.dc-clm-codes{margin-top:2px}
.dc-clm-count{font-size:var(--dc-fs-sm);color:var(--dc-body)}
.dc-clm-count b{color:var(--dc-text)}
.dc-clm-count .dc-clm-okmark{display:inline-block;vertical-align:-3px;margin-left:4px;color:var(--dc-ok)}
.dc-clm-run{display:flex;flex-direction:column;gap:10px;align-items:flex-start}
.dc-clm-packet{border:1px solid var(--dc-line);border-radius:var(--dc-r-lg);padding:14px 16px;display:flex;flex-direction:column;gap:10px;background:var(--dc-surface);min-width:0}
.dc-clm-packet.dc-draft{background:color-mix(in oklab,var(--dc-ai-bg) 40%,var(--dc-surface))}
.dc-clm-packet-h{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:space-between}
.dc-clm-md{max-width:72ch;overflow-wrap:anywhere;min-width:0}
.dc-clm-md :where(h1,h2,h3,h4){font-size:var(--dc-fs-md);color:var(--dc-text);margin:12px 0 4px}
.dc-clm-md :where(p,li){font-size:var(--dc-fs-sm);line-height:1.55}
.dc-clm-md :where(table){display:block;max-width:100%;overflow-x:auto}
.dc-clm-wait{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;padding:10px 12px;border-radius:var(--dc-r-md);background:var(--dc-warn-bg);border:1px solid var(--dc-warn-line)}
.dc-clm-wait .dc-wait{color:var(--dc-text)}
@container dc-main (max-width:978px){
 .dc-clm{grid-template-columns:minmax(0,1fr)}
 .dc-clm.has-detail :is(.dc-clm-side,.dc-clm-bar){display:none}
 .dc-clm:not(.has-detail) .dc-clm-main{display:none}
 .dc-clm-back{display:inline-flex}
}
@media (max-width:640px){
 .dc-clm-steps{grid-template-columns:minmax(0,1fr) minmax(0,1fr);row-gap:12px}
 .dc-clm-steps li:nth-child(2)::before{display:none}
 .dc-clm-row{grid-template-columns:minmax(0,1fr) auto}
 .dc-clm-row>.dc-tooth{grid-column:1/-1}
}
`
