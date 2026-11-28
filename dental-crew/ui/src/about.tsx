// About and settings: what Dental Crew is and is not, the one setting it needs (the test-data folder), version and
// health, the fact label, the data notice, demo roles and image credits. The owner's debug link is always last.
import { useId, useRef, useState, type FormEvent } from 'react'
import { useAppInfo } from '@kirocrew/app-sdk'
import { MarkdownRenderer } from '@kirocrew/app-sdk/ui'
import factLabelMd from '../../../docs/FACT-LABEL.md?raw'
import manifestMd from '../../../test-data/MANIFEST.md?raw'
import { toApiError } from './api'
import { Icon } from './icons'
import { DEMO_ROLES, FactLine, LibraryButton, Loaded, NOTICE, SUPPORTED_BACKENDS, authorOf, errText, healthNotes, plainPaths, safeHref, useApp, useLoad } from './shared'
import { Button, PageTitle, Panel, TextInput, cx, useFieldCheck } from './ui'
import { LookPanel } from './looks'

// Credits section only; the file table stays in test-data/MANIFEST.md.
const credits = manifestMd.slice(manifestMd.indexOf('Attribution (CC-BY):'), manifestMd.indexOf('## Not downloaded'))

const IS: [boolean, string][] = [
  [true, 'Shows the day, the schedule, charts, images, plans, claims and messages of one practice.'],
  [true, 'Asks Kiro for drafts: image reads, chart notes, claim packets and messages.'],
  [true, 'Records who accepted or rejected each draft, and when.'],
  [false, 'Not FDA-cleared. Not for clinical decisions.'],
  [false, 'Sends nothing: no texts, no emails, no claims. Status changes are labels.'],
  [false, 'No login. The person picker is for the demo only.'],
]
const ROLES: [string, string][] = [
  ['Dentist', 'Accepts or rejects AI findings and claim packets.'],
  ['Hygienist', 'Accepts or rejects chart notes and messages, and starts AI reads.'],
  ['Front desk and office manager', 'Schedule, patients and messages. Sees drafts but does not decide them.'],
]

export function About() {
  const { api, mock, rootOk, recheckRoot, health } = useApp()
  const info = useAppInfo()
  const notes = healthNotes(health)
  // V0.4-SPEC section 7: the folder lives in the gateway config route; {} means not set.
  const s = useLoad(() => api.config(), [])
  const cr = useLoad(() => rootOk ? api.credits() : Promise.resolve(null), [rootOk])
  const [root, setRoot] = useState<string | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; t: string; field?: boolean } | null>(null)
  const [saving, setSaving] = useState(false)
  const rid = useId()
  // The path's own checks show on the field when Save is pressed; what the server says after a save is tied to the
  // field too (aria-describedby), so a screen reader hears it with the field.
  const rootRef = useRef<HTMLInputElement>(null)
  const rootCheck = useFieldCheck(rootRef, raw => { const v = raw.trim(); return !v ? 'Paste the full path of the test-data folder first.' : !v.startsWith('/') ? 'Use a full path that starts with /.' : '' })
  const save = async (value: string) => {
    const v = value.trim()
    setSaving(true)
    try {
      await api.putConfig({ test_data_root: v })
      s.reload(); setRoot(null)
      const h = await recheckRoot()
      setMsg(h?.test_data_root_ok ? { ok: true, t: 'Saved. The folder passed the check.' } : { ok: false, field: true, t: 'Saved, but this folder did not pass the check. Pick the folder named test-data from this repo.' })
    } catch (e) { const x = toApiError(e); setMsg({ ok: false, t: x.code === 'owner_only' || x.status === 403 ? 'Only the Kiro Crew owner can change settings.' : `${errText(x.code, x.message)} (${x.code})` }) }
    finally { setSaving(false) }
  }
  const version = info?.version ?? '—'
  return (
    <div className="dc-stack dc-about">
      <PageTitle eyebrow={`Dental Crew ${version}`} title="About and settings" sub="What this app is, what it is not, and the one setting it needs." />

      <div className="dc-about-row">
        <Panel title="What this is" icon="tooth" className="dc-about-what">
          <p className="dc-about-p">A front office demo that holds your practice's data. It starts empty; any test data is synthetic. Kiro reads images and drafts notes. People decide. The app only shows, asks and records who accepted what.</p>
          <ul className="dc-about-is">{IS.map(([yes, t]) => <li key={t} className={yes ? 'is-yes' : 'is-no'}>
            <span className="dc-about-is-i" aria-hidden="true"><Icon name={yes ? 'check' : 'x'} size={14} /></span><span><span className="dc-sr">{yes ? 'It does: ' : 'It does not: '}</span>{t}</span></li>)}</ul>
          <FactLine />
        </Panel>

        <Panel title="Settings" icon="settings" className="dc-about-settings" subtitle="One setting: where the test data lives.">
          {mock && <p className="dc-meta">Mock data: changes stay in this browser tab.</p>}
          <Loaded s={s} rows={3}>{st => { const saved = typeof st.test_data_root === 'string' ? st.test_data_root : ''; return <>
            <form className="dc-field" onSubmit={(e: FormEvent) => { e.preventDefault(); if (rootCheck.ok()) save(root ?? saved) }}>
              <label className="dc-field-l" htmlFor={rid}>Test-data folder (full path)</label>
              <div className="dc-about-rootrow">
                <TextInput ref={rootRef} id={rid} className="dc-root-input" value={root ?? saved} placeholder="/Users/you/Developer/kiroween2026/test-data" spellCheck={false} autoComplete="off"
                  required aria-invalid={rootCheck.bad || !!msg?.field} onInvalid={rootCheck.onInvalid}
                  aria-describedby={msg && !msg.ok ? `${rid}-msg ${rid}-rule` : `${rid}-rule`} onChange={e => { rootCheck.changed(e.target); setRoot(e.target.value); if (msg && !msg.ok) setMsg(null) }} />
                <Button type="submit" variant="primary" busy={saving}>Save</Button>
              </div>
            </form>
            {msg && <div id={`${rid}-msg`} className={cx(msg.ok ? 'dc-ok' : 'dc-inline-err', 'dc-about-msg')} role="status">{msg.ok ? <Icon name="check" size={15} /> : <Icon name="alert" size={15} />}<span>{msg.t}</span></div>}
            {!saved ? <div className="dc-unset-note dc-root-unset" role="note"><Icon name="info" size={16} /><span>Not set yet. Images and AI runs wait for this folder.</span></div>
              : !rootOk ? <div className="dc-unset-note dc-root-bad" role="note"><Icon name="alert" size={16} /><span>This folder did not pass the check. Images and AI runs wait for a good folder.</span></div>
              : <p className="dc-about-good"><Icon name="check" size={15} /><span>Folder OK. Images and AI runs can use it.</span></p>}
            <p className="dc-meta dc-root-rule" id={`${rid}-rule`}>Only a folder named test-data with this app's manifest.json is accepted. The app reads, attaches and sends only files inside it. Only the Kiro Crew owner can save this.</p>
          </> }}</Loaded>
        </Panel>
      </div>

      <LookPanel />

      <div className="dc-about-row">
        <Panel title="Version and health" icon="refresh" className="dc-about-version">
          <p className="dc-about-p">Dental Crew <span className="dc-num">{version}</span>{info?.update?.available ? <> · version <span className="dc-num">{info.update.latestVersion}</span> is ready in Apps &gt; Library</> : ''}</p>
          {health && !health.ok && <div className="dc-inline-err" role="status"><Icon name="alert" size={15} /><span>Backend not fully ready: {health.degraded ?? 'the demo data is not loaded yet.'}</span></div>}
          {notes.map(t => <div key={t} className="dc-inline-err" role="status"><Icon name="alert" size={15} /><span>{t}</span></div>)}
          {health?.ok && notes.length === 0 && <p className="dc-about-good"><Icon name="check" size={15} /><span>The Dental backend answers and is ready.</span></p>}
          <p className="dc-meta">AI runs are built for the {SUPPORTED_BACKENDS} agent backends.</p>
          <LibraryButton />
        </Panel>

        <Panel title="Demo roles" icon="users" className="dc-about-roles">
          <p className="dc-about-p"><strong>{DEMO_ROLES}.</strong> “You are” in the header is a picker for the demo. Anyone can pick any person. There is no login.</p>
          <dl className="dc-about-dl">{ROLES.map(([r, t]) => <div key={r}><dt>{r}</dt><dd>{t}</dd></div>)}</dl>
        </Panel>
      </div>

      <Panel title="Fact label" icon="shield" className="dc-about-fact" subtitle="The full label for the AI reads, from the app's own files.">
        <div className="dc-about-md"><MarkdownRenderer content={plainPaths(factLabelMd)} readOnlyCode /></div>
      </Panel>

      <div className="dc-about-row">
        <Panel title="Data notice" icon="info" className="dc-about-data">
          <p className="dc-about-p">{NOTICE}</p>
          <p className="dc-about-p">Every patient here is SYNTHETIC. Test images are public test images. A face photo you add in the Halloween corner is your own. No message is ever really sent.</p>
        </Panel>

        <Panel title="Image credits" icon="image" className="dc-about-credits dc-credits" subtitle={cr.data ? `From manifest.json in your test-data folder. ${cr.data.note}` : 'Credits show once the test-data folder passes the check.'}>
          {cr.data && cr.data.credits.length > 0 && <div className="dc-table-wrap" tabIndex={0} role="region" aria-label="Image credits">
            <table className="dc-table dc-about-table">
              <thead><tr><th scope="col">Author</th><th scope="col">License</th><th scope="col">Images</th></tr></thead>
              <tbody>{cr.data.credits.map(c => { const href = safeHref(c.license_url); return (
                <tr key={`${c.author}|${c.license}`}>
                  <td>{authorOf(c.author) || 'Author not given'}</td>
                  <td>{href ? <a href={href} target="_blank" rel="noreferrer">{c.license}</a> : c.license}</td>
                  <td className="dc-num">{c.images}</td>
                </tr>) })}</tbody>
            </table>
          </div>}
          {cr.error && <p className="dc-meta">The credits list did not load: {errText(cr.error.code, cr.error.message)}</p>}
          <details className="dc-about-src">
            <summary>Test image sources</summary>
            <div className="dc-about-md"><MarkdownRenderer content={plainPaths(credits)} readOnlyCode /></div>
            <p className="dc-meta">Mock mode shows 480 px copies of these images.</p>
          </details>
        </Panel>
      </div>

      <p className="dc-about-debug"><a href="#/debug">Debug view (owner only)</a> <span className="dc-meta">Read-only list of AI runs, and the test practice loader.</span></p>
    </div>
  )
}

export const css = `
.dc-about{gap:20px}
.dc-about-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:20px;align-items:start}
.dc-about-p{max-width:72ch;text-wrap:pretty}
.dc-about-is{display:flex;flex-direction:column;gap:6px;font-size:var(--dc-fs-sm)}
.dc-about-is li{display:flex;gap:9px;align-items:flex-start}
.dc-about-is-i{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;flex:none;margin-top:1px}
.dc-about-is .is-yes .dc-about-is-i{background:var(--dc-ok-bg);color:var(--dc-ok);border:1px solid var(--dc-ok-line)}
.dc-about-is .is-no .dc-about-is-i{background:var(--dc-sunk);color:var(--dc-muted);border:1px solid var(--dc-line)}
.dc-about-rootrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
/* No smaller font here: under 16px, Safari on iPhone zooms the page when the field is tapped. */
.dc-about-rootrow .dc-input{flex:1 1 260px;font-family:var(--dc-num)}
.dc-about-msg{display:flex;gap:6px;align-items:flex-start}
.dc-about-msg .dc-icon{margin-top:2px;flex:none}
.dc-about-good{display:flex;gap:6px;align-items:flex-start;color:var(--dc-ok);font-size:var(--dc-fs-sm);font-weight:600}
.dc-about-good .dc-icon{margin-top:2px;flex:none}
.dc-about-dl{display:flex;flex-direction:column;gap:8px;margin:0}
.dc-about-dl div{display:grid;grid-template-columns:minmax(120px,190px) minmax(0,1fr);gap:4px 12px;font-size:var(--dc-fs-sm)}
.dc-about-dl dt{font-weight:700;color:var(--dc-text)}
.dc-about-dl dd{margin:0;color:var(--dc-body)}
.dc-about-md{max-width:80ch;min-width:0;overflow-wrap:anywhere}
.dc-about-md :where(h1){font-size:var(--dc-fs-lg);color:var(--dc-text);margin:4px 0 8px}
.dc-about-md :where(h2,h3){font-size:var(--dc-fs-md);color:var(--dc-text);margin:16px 0 6px}
.dc-about-md :where(p,li){font-size:var(--dc-fs-sm);line-height:1.6}
.dc-about-md :where(table){display:block;max-width:100%;overflow-x:auto;font-size:var(--dc-fs-xs)}
.dc-about-src summary{cursor:pointer;font-weight:600;font-size:var(--dc-fs-sm);color:var(--dc-text);min-height:32px;display:flex;align-items:center}
.dc-about-src[open] summary{margin-bottom:8px}
.dc-about-table td{overflow-wrap:anywhere}
.dc-about-debug{display:flex;flex-wrap:wrap;gap:4px 12px;align-items:baseline;padding:4px 2px 0;font-size:var(--dc-fs-sm)}
.dc-about-debug a{font-weight:600}
@media (max-width:640px){.dc-about-dl div{grid-template-columns:minmax(0,1fr)}}
`
