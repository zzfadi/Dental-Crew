// Messages: recalls, confirmations and post-op notes in one list with a detail pane. Post-op drafts come from
// Kiro and wait for a dentist or hygienist. Nothing leaves this machine: "Mark sent" is only a label.
import { useEffect, useId, useRef, useState } from 'react'
import { toApiError } from './api'
import { Icon, type IconName } from './icons'
import { Button, Count, PageTitle, Panel, Segmented, SubNav, TextArea, cx, type Tone } from './ui'
import { AiTag, Decide, Empty, FactLine, Loaded, RunFlow, Shape, errText, fmtDate, fmtShort, useApp, useLoad } from './shared'
import type * as T from './types'

// Shared with the Halloween corner, which sits beside patient messages.
export function MessagesNav({ current }: { current: 'messages' | 'halloween' }) {
  return <SubNav label="Message areas" current={current} className="dc-msg-nav" items={[
    { key: 'messages', label: 'Patient messages', href: '#/messages', icon: 'message' },
    { key: 'halloween', label: 'Halloween corner', href: '#/halloween', icon: 'pumpkin' },
  ]} />
}

type Kind = 'all' | 'recall' | 'confirm' | 'post_op'
const KIND: Record<string, { label: string; plural: string; icon: IconName }> = {
  recall: { label: 'Recall', plural: 'Recalls', icon: 'history' },
  confirm: { label: 'Confirmation', plural: 'Confirmations', icon: 'calendar' },
  post_op: { label: 'Post-op', plural: 'Post-op', icon: 'notes' },
}
const kindOf = (k: string) => KIND[k] ?? { label: k.replace(/_/g, ' '), plural: k.replace(/_/g, ' '), icon: 'message' as IconName }
const CHANNEL: Record<string, { label: string; icon: IconName }> = { sms: { label: 'Text message', icon: 'phone' }, email: { label: 'Email', icon: 'mail' } }
const channelOf = (c: string) => CHANNEL[c] ?? { label: c, icon: 'message' as IconName }
function look(m: T.Message): { label: string; shape: string; tone: Tone } {
  if (m.status === 'draft') return m.body ? (m.draft_from === 'agent' ? { label: 'Draft · AI', shape: 'draft', tone: 'ai' } : { label: 'Draft', shape: 'draft', tone: 'neutral' }) : { label: 'Needs a draft', shape: 'draft', tone: 'warn' }
  if (m.status === 'to_send') return { label: 'To send', shape: 'watch', tone: 'warn' }
  if (m.status === 'sent') return { label: 'Sent', shape: 'done', tone: 'done' }
  if (m.status === 'replied') return { label: 'Replied', shape: 'accepted', tone: 'ok' }
  return { label: m.status.replace(/_/g, ' '), shape: 'dot', tone: 'neutral' }
}
const StatusChip = ({ m }: { m: T.Message }) => { const l = look(m); return <span className={cx('dc-chip', `dc-tone-${l.tone}`, l.shape === 'draft' && 'is-dashed')}><Shape s={l.shape} /><span>{l.label}</span></span> }
// Work first: drafts, then messages to send (oldest due first), then sent and replied (newest first).
const rank = (m: T.Message) => (m.status === 'draft' ? 0 : m.status === 'to_send' ? 1 : 2)
const order = (a: T.Message, b: T.Message) => rank(a) - rank(b) || (rank(a) < 2 ? a.due.localeCompare(b.due) : b.due.localeCompare(a.due))
const NARROW = 760

export function Messages({ mid }: { mid: string | null }) {
  const { api, practice } = useApp()
  const s = useLoad(() => api.messages(), [])
  const [kind, setKind] = useState<Kind>('all')
  const cur = mid ? s.data?.messages.find(m => m.id === mid) ?? null : null
  const rootRef = useRef<HTMLDivElement>(null), detRef = useRef<HTMLDivElement>(null), listRef = useRef<HTMLDivElement>(null)
  const prev = useRef(mid)
  const todoId = useId(), doneId = useId()
  // A message opened by its address stays visible even when the filter hides its kind.
  useEffect(() => { if (cur && kind !== 'all' && cur.kind !== kind) setKind('all') }, [cur?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  // Phones show the list or one message. Opening one shows its top; going back returns to the row.
  useEffect(() => {
    const was = prev.current; prev.current = mid
    if ((rootRef.current?.clientWidth ?? NARROW) >= NARROW || was === mid) return
    if (mid) detRef.current?.scrollIntoView({ block: 'start' })
    else if (was) listRef.current?.querySelector(`a[href="#/messages/${CSS.escape(was)}"]`)?.scrollIntoView({ block: 'center' })
  }, [mid])
  return (
    <div className="dc-msg" ref={rootRef}>
      <PageTitle title="Messages" sub="Recalls, confirmations and post-op notes. Nothing leaves this machine." />
      <MessagesNav current="messages" />
      <Loaded s={s} rows={5}>{d => {
        if (d.messages.length === 0) return <Panel><Empty icon="message" title="No messages here." sub="Recalls, confirmations and post-op notes show up here when there are some." /></Panel>
        const count = (k: Kind) => k === 'all' ? d.messages.length : d.messages.filter(m => m.kind === k).length
        const shown = (kind === 'all' ? d.messages : d.messages.filter(m => m.kind === kind)).slice().sort(order)
        const groups = [
          { id: todoId, label: 'To do', items: shown.filter(m => rank(m) < 2) },
          { id: doneId, label: 'Sent', items: shown.filter(m => rank(m) === 2) },
        ].filter(g => g.items.length > 0)
        return <>
          <div className={cx('dc-msg-kinds', mid && 'has-detail')}>
            <Segmented<Kind> label="Message kind" value={kind} onChange={setKind} options={(['all', 'recall', 'confirm', 'post_op'] as Kind[]).map(k => ({ key: k, label: k === 'all' ? 'All' : kindOf(k).plural, count: count(k) }))} />
          </div>
          <div className={cx('dc-msg-split', mid && 'has-detail')}>
            <div className="dc-msg-listw" ref={listRef}>
              {groups.length === 0 ? <Panel><Empty icon="message" title="No messages here." sub="Pick another kind above." /></Panel> :
                groups.map(g => <section key={g.id} className="dc-msg-group" aria-labelledby={g.id}>
                  <h2 id={g.id} className="dc-msg-gh">{g.label}<Count n={g.items.length} /></h2>
                  <ul className="dc-msg-list">
                    {g.items.map(m => <li key={m.id}><Row m={m} on={m.id === mid} today={practice.today} /></li>)}
                  </ul>
                </section>)}
            </div>
            <div className="dc-msg-detw" ref={detRef}>
              {mid ? (cur ? <Detail key={cur.id} m={cur} reload={s.reload} />
                : <Panel><a className="dc-msg-back" href="#/messages"><Icon name="back" size={16} />All messages</a><Empty icon="message" title="We could not find that message." sub="It may be gone." /></Panel>)
                : <div className="dc-msg-pick"><Empty icon="message" title="Pick a message to read it." sub="Drafts need a dentist or hygienist to approve them before they can be sent." /></div>}
            </div>
          </div>
        </>
      }}</Loaded>
    </div>
  )
}

function Row({ m, on, today }: { m: T.Message; on: boolean; today: string }) {
  const k = kindOf(m.kind), ch = channelOf(m.channel)
  const late = m.status === 'to_send' && m.due < today
  return (
    <a className={cx('dc-msg-row', on && 'is-on')} href={`#/messages/${m.id}`} aria-current={on ? 'page' : undefined}>
      <span className="dc-msg-ri" data-kind={m.kind} aria-hidden="true"><Icon name={k.icon} size={16} /></span>
      <span className="dc-msg-rb">
        <span className="dc-msg-r1"><b>{m.patient_name ?? m.patient_id}</b><span className={cx('dc-msg-due', late && 'is-late')}>{late ? 'Overdue · ' : 'Due '}{fmtShort(m.due)}</span></span>
        <span className="dc-msg-r2"><span className="dc-meta"><Icon name={ch.icon} size={13} />{k.label}</span><StatusChip m={m} /></span>
        <span className="dc-msg-r3">{m.body || (m.kind === 'post_op' ? 'No text yet.' : '')}</span>
      </span>
    </a>
  )
}

function Detail({ m, reload }: { m: T.Message; reload: () => void }) {
  const { api, user, notify, practice } = useApp()
  const [body, setBody] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const hid = useId(), tid = useId(), cid = useId()
  const text = body ?? m.body
  const edited = body !== null && body !== m.body
  const aiDraft = m.status === 'draft' && m.draft_from === 'agent' && !!m.body
  const staffDraft = m.status === 'draft' && m.draft_from !== 'agent' && !!m.body
  const closed = m.status === 'sent' || m.status === 'replied'
  const k = kindOf(m.kind), ch = channelOf(m.channel)
  const late = m.status === 'to_send' && m.due < practice.today
  const act = async (key: string, f: () => Promise<unknown>, ok: string) => {
    setBusy(key)
    try { await f(); notify(ok, 'success'); setBody(null); reload() }
    catch (e) { const x = toApiError(e); notify(errText(x.code, x.message), 'error') }
    finally { setBusy(null) }
  }
  const decide = (label: string) => <Decide who={['dentist', 'hygienist']} wait="Waiting for the dentist or hygienist" busy={busy === 'accept' || busy === 'reject'}
    acceptLabel={label} rejectLabel={aiDraft ? 'Reject' : 'Clear text'}
    onAccept={() => act('accept', () => api.acceptMessage(m.id, user.id, body ?? undefined), 'Approved. The message is ready to send.')}
    onReject={() => act('reject', () => api.rejectMessage(m.id, user.id), 'Draft cleared')} />
  return (
    <article className={cx('dc-panel dc-msg-detail', aiDraft && 'is-ai')} aria-labelledby={hid}>
      <a className="dc-msg-back" href="#/messages"><Icon name="back" size={16} />All messages</a>
      <header className="dc-msg-dh">
        <div className="dc-msg-dt">
          <span className="dc-msg-ri" data-kind={m.kind} aria-hidden="true"><Icon name={k.icon} size={18} /></span>
          <div><h2 id={hid} className="dc-h2">{m.patient_name ?? m.patient_id}</h2><p className="dc-meta">{k.label} message · <span className="dc-id">{m.id}</span></p></div>
        </div>
        <StatusChip m={m} />
      </header>
      <dl className="dc-msg-facts">
        <div><dt>Due</dt><dd className={cx(late && 'is-late')}>{fmtDate(m.due)}{late ? ' · overdue' : ''}</dd></div>
        <div><dt>Channel</dt><dd><Icon name={ch.icon} size={14} />{ch.label}</dd></div>
        <div><dt>Patient</dt><dd><a href={`#/patients/${m.patient_id}`}>Open chart</a></dd></div>
      </dl>
      {aiDraft && <div className="dc-msg-ai"><AiTag /><span className="dc-meta">Kiro wrote this draft. Read it and edit it, then approve or reject it.</span><FactLine compact /></div>}
      <div className="dc-field">
        <label className="dc-field-l" htmlFor={tid}>Message</label>
        <TextArea id={tid} className={cx('dc-msg-text', aiDraft && 'dc-draft')} rows={5} maxLength={1000} value={text} readOnly={closed} aria-describedby={cid}
          placeholder={m.kind === 'post_op' ? 'No text yet. Ask Kiro for a draft, or type one.' : ''} onChange={e => setBody(e.target.value)} />
        <span id={cid} className="dc-field-h">{closed ? 'Sent messages stay as they were sent.' : <><span className="dc-num">{text.length}</span> / 1000 characters.</>} Nothing really leaves this machine. “Mark sent” is a label.</span>
      </div>
      {(edited || m.status === 'to_send') && <div className="dc-actions">
        {m.status === 'to_send' && <Button variant="primary" icon="send" busy={busy === 'sent'} onClick={() => act('sent', () => api.patchMessage(m.id, { user_id: user.id, status: 'sent' }), 'Marked sent (label only)')}>Mark sent</Button>}
        {edited && <Button icon="check" busy={busy === 'save'} onClick={() => act('save', () => api.patchMessage(m.id, { user_id: user.id, body: body! }), 'Text saved')}>Save text</Button>}
        {edited && <Button variant="ghost" onClick={() => setBody(null)}>Undo changes</Button>}
      </div>}
      {m.kind === 'post_op' && m.status === 'draft' && !m.body && <div className="dc-msg-run">
        <RunFlow action="draft_post_op" label="Draft with Kiro" body={{ patient_id: m.patient_id, message_id: m.id }} sends={['Visit kind and the plan wording', 'Practice name']} onDone={reload} />
        <FactLine compact />
      </div>}
      {aiDraft && decide('Approve')}
      {staffDraft && !edited && decide('Approve to send')}
    </article>
  )
}

export const css = `
.dc-msg{display:flex;flex-direction:column;gap:16px;container:dc-msg/inline-size}
.dc-msg-split{display:grid;grid-template-columns:minmax(260px,22rem) minmax(0,1fr);gap:16px;align-items:start}
.dc-msg-listw{display:flex;flex-direction:column;gap:14px;min-width:0}
.dc-msg-group{display:flex;flex-direction:column;gap:6px}
.dc-msg-gh{display:flex;align-items:center;gap:8px;margin:0;font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--dc-muted)}
.dc-msg-list{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}
.dc-msg-row{display:grid;grid-template-columns:auto minmax(0,1fr);gap:10px;padding:11px 12px;border:1px solid var(--dc-line);border-radius:12px;background:var(--dc-surface);text-decoration:none}
.dc-root a.dc-msg-row{color:var(--dc-body)}
.dc-msg-row:hover{background:var(--dc-hover);border-color:var(--dc-line-strong)}
.dc-msg-row.is-on{border-color:var(--dc-brand);box-shadow:inset 3px 0 0 var(--dc-brand);background:color-mix(in oklab,var(--dc-brand-soft) 55%,var(--dc-surface))}
.dc-msg-row:focus-visible{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-msg-ri{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:var(--dc-sunk);color:var(--dc-muted);border:1px solid var(--dc-line);flex:none}
.dc-msg-ri[data-kind=recall]{background:var(--dc-info-bg);color:var(--dc-info);border-color:var(--dc-info-line)}
.dc-msg-ri[data-kind=confirm]{background:var(--dc-brand-soft);color:var(--dc-brand);border-color:var(--dc-brand-line)}
.dc-msg-ri[data-kind=post_op]{background:var(--dc-treat-bg);color:var(--dc-treat);border-color:var(--dc-treat-line)}
.dc-msg-rb{display:flex;flex-direction:column;gap:3px;min-width:0}
.dc-msg-r1{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.dc-msg-r1 b{color:var(--dc-text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dc-msg-due{font-size:var(--dc-fs-xs);color:var(--dc-muted);white-space:nowrap}
.dc-msg-due.is-late{color:var(--dc-warn);font-weight:700}
.dc-msg-r2{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px 8px}
.dc-msg-r2 .dc-meta{display:inline-flex;align-items:center;gap:5px}
.dc-msg-r3{font-size:var(--dc-fs-xs);color:var(--dc-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dc-msg-r3:empty{display:none}
.dc-msg-detw{min-width:0;scroll-margin-top:calc(var(--dc-top-h,0px) + 12px)}
.dc-msg-pick{border:1px dashed var(--dc-line-strong);border-radius:var(--dc-r-lg)}
.dc-msg-detail{gap:16px}
.dc-msg-detail.is-ai{border-color:var(--dc-ai-line)}
.dc-msg-back{display:none;align-items:center;gap:6px;font-weight:600;font-size:var(--dc-fs-sm);text-decoration:none;min-height:40px;align-self:flex-start}
.dc-msg-dh{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:8px 12px}
.dc-msg-dt{display:flex;gap:12px;align-items:flex-start;min-width:0}
.dc-msg-dt .dc-h2{margin:0;overflow-wrap:anywhere}
.dc-msg-dt .dc-meta{margin:2px 0 0}
.dc-msg-facts{display:flex;flex-wrap:wrap;gap:8px 28px;margin:0;font-size:var(--dc-fs-sm)}
.dc-msg-facts dt{font-size:var(--dc-fs-xs);font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--dc-muted)}
.dc-msg-facts dd{margin:2px 0 0;color:var(--dc-text);display:flex;align-items:center;gap:6px}
.dc-msg-facts dd.is-late{color:var(--dc-warn);font-weight:700}
.dc-msg-ai{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;padding:10px 12px;border:1px dashed var(--dc-ai-line);border-radius:var(--dc-r-md);background:var(--dc-ai-bg)}
.dc-msg-ai .dc-fact{flex-basis:100%}
.dc-msg-run{display:flex;flex-direction:column;gap:10px;align-items:flex-start}
.dc-msg-run>.dc-run{align-self:stretch}
.dc-msg-text{min-height:8.5rem;line-height:1.5}
.dc-msg-text[readonly]{background:var(--dc-sunk);color:var(--dc-body)}
@container dc-msg (width < 760px){
 .dc-msg-split{grid-template-columns:minmax(0,1fr)}
 .dc-msg-split.has-detail .dc-msg-listw,.dc-msg-kinds.has-detail{display:none}
 .dc-msg-split:not(.has-detail) .dc-msg-detw{display:none}
 .dc-msg-back{display:inline-flex}
}
`
