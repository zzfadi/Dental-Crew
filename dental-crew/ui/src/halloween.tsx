// Halloween corner: the Pumpkin Parlour portrait booth and its print tray. Just for fun: nothing clinical here.
// The booth is a dark parlour in both themes; it re-points the dc tokens inside .dc-booth, so the shared buttons,
// selects and focus rings take the parlour colors without their own styles.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react'
import { toApiError, runIdOf } from './api'
import { BoothCamera, cameraBlocked, readPhoto } from './booth-camera'
import { ErrorCard, Loaded, Loading, NOTICE, STATE_TEXT, errText, fmtDate, isLive, useApp, useLoad, useObjectUrl } from './shared'
import { MessagesNav } from './messages'
import { Icon } from './icons'
import { Button, SelectBox, cx } from './ui'
import type { HalloweenItem, PatientRow } from './types'
import parlourArt from './art/pumpkin-parlour.jpg'

const LOOKS = [
  { name: 'Lantern keeper', hint: 'Warm candlelight' },
  { name: 'Moonlit phantom', hint: 'Cool moonlight' },
  { name: 'Midnight familiar', hint: 'Violet night' },
]
const canDecide = (role: string, id: string) => !id || ['dentist', 'hygienist'].includes(role)

function PhotoSlot({ title, hint, src, change, disabled, camera, cameraNote, fileRef, children }: {
  title: string; hint: string; src: string; change: (s: string) => void; disabled: boolean; camera?: () => void; cameraNote?: string; fileRef?: Ref<HTMLInputElement>; children?: ReactNode
}) {
  const id = useId()
  const seq = useRef(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => () => { ++seq.current }, [])
  return (
    <div className="dc-booth-slot">
      <div className="dc-booth-slot-h"><b>{title}</b><span>{hint}</span></div>
      <div className="dc-booth-frame">
        {src ? <img alt={title + ' preview'} src={src} /> :
          <div className="dc-booth-negative" aria-hidden="true"><span className={camera || cameraNote ? 'dc-booth-silhouette' : 'dc-booth-film'} /></div>}
      </div>
      <div className="dc-booth-actions">
        <label className={cx('dc-btn dc-btn-secondary dc-btn-sm dc-booth-file', disabled && 'is-off')} htmlFor={id}>
          <Icon name="image" size={15} /><span>{src ? 'Replace file' : 'Choose file'}</span><span className="dc-sr">, {title}</span>
          <input ref={fileRef} type="file" id={id} accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={async e => {
            const file = e.currentTarget.files?.[0]
            if (!file) return
            e.currentTarget.value = ''
            const n = ++seq.current
            setError(''); setLoading(true); change('')
            try { const data = await readPhoto(file); if (n === seq.current) change(data) }
            catch { if (n === seq.current) setError('Could not open this file. Try a JPG, PNG, or WebP under 24 MB.') }
            finally { if (n === seq.current) setLoading(false) }
          }} />
        </label>
        {camera && <Button size="sm" icon="camera" disabled={disabled || loading} onClick={camera}>Use camera</Button>}
        {src && <Button size="sm" variant="ghost" icon="x" disabled={disabled} onClick={() => change('')} aria-label={'Remove ' + title}>Remove</Button>}
      </div>
      {cameraNote && <small role="note" className="dc-booth-small">{cameraNote}</small>}
      {loading && <small role="status" className="dc-booth-small">Opening image…</small>}
      {error && <small role="alert" className="dc-booth-small is-bad">{error}</small>}
      {children}
    </div>
  )
}

// A chart X-ray, for patients who said yes to the Halloween corner. The booth sends only its image id.
function ChartSlot({ pid, value, select, children }: { pid: string; value: string; select: (id: string) => void; children: ReactNode }) {
  const { api } = useApp()
  const chart = useLoad(() => api.patient(pid), [pid])
  const file = useLoad(() => value ? api.imageFile(value) : Promise.resolve(null), [value])
  const url = useObjectUrl(file.data)
  const id = useId()
  return (
    <div className="dc-booth-slot">
      <div className="dc-booth-slot-h"><b>X-ray from the chart</b><span>Adds a skeleton glow</span></div>
      <div className="dc-booth-frame">
        {url ? <img alt="Chart X-ray preview" src={url} /> : <div className="dc-booth-negative" aria-hidden="true"><span className="dc-booth-film" /></div>}
      </div>
      <Loaded s={chart} rows={1}>{data => {
        const films = data.patient.consent.halloween ? data.images.filter(i => i.image.type === 'xray') : []
        return <div className="dc-booth-field">
          <label htmlFor={id}>Chart X-ray</label>
          <SelectBox id={id} value={value} onChange={e => select(e.target.value)}>
            <option value="">{films.length ? 'Select an X-ray' : 'No X-rays available'}</option>
            {films.map(({ image }) => <option key={image.id} value={image.id}>{fmtDate(image.taken_on)} · {image.id}</option>)}
          </SelectBox>
        </div>
      }}</Loaded>
      {children}
    </div>
  )
}

// The booth keeps its preview as a local JPEG data URL; it is sent as raw bytes, never as text.
function jpegBlob(dataUrl: string) {
  const bin = atob(dataUrl.split(',', 2)[1] ?? '')
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type: 'image/jpeg' })
}

const Step = ({ n, children }: { n: number; children: ReactNode }) =>
  <legend className="dc-booth-step-h"><span className="dc-booth-n" aria-hidden="true">{n}</span>{children}</legend>

function Booth({ patients, done }: { patients: PatientRow[]; done: () => void }) {
  const { api, user, runs } = useApp()
  const [face, setFace] = useState(''), [xray, setXray] = useState('')
  const [pid, setPid] = useState(''), [film, setFilm] = useState('')
  const [look, setLook] = useState(LOOKS[0].name), [ok, setOk] = useState(false)
  const [camera, setCamera] = useState(false), [pending, setPending] = useState(false)
  const [camOff, setCamOff] = useState('')
  const [error, setError] = useState('')
  const hintId = useId(), srcId = useId()
  // A refused camera takes its Use camera button away, so focus would fall to the page: it goes to the face photo's
  // file chooser instead, the way that still works.
  const faceFile = useRef<HTMLInputElement>(null), camBack = useRef(false)
  useLayoutEffect(() => { if (!camera && camBack.current) { camBack.current = false; faceFile.current?.focus() } }, [camera])
  useEffect(() => { let off = false; cameraBlocked().then(w => { if (!off && w) setCamOff(w) }); return () => { off = true } }, [])
  const latest = runs.list.find(r => r.portrait && r.created_by === (user.id || 'booth-owner'))
  const run = latest && !runs.dismissed.has(latest.id) ? latest : undefined
  const busy = pending || Boolean(run && isLive(run))
  const finished = run?.state === 'succeeded' ? run.id : ''
  useEffect(() => { if (finished) done() }, [finished, done])
  const allowed = canDecide(user.role, user.id)
  const reset = (update: (s: string) => void, value: string) => { setOk(false); setError(''); update(value) }
  const why = busy ? '' : !allowed ? 'Choose a dentist or hygienist to open the booth.' : !face ? 'Add a face photo to start.'
    : pid && !film ? 'Pick the chart X-ray to start.' : !ok ? 'Tick the permission box to start.' : ''
  async function start() {
    if (!face || !ok || busy) return
    setError(''); setPending(true)
    try {
      const result = await api.startPortrait({ user_id: user.id, face: jpegBlob(face), look, consent: ok, provider_notice_ack: ok,
        ...(xray && !pid ? { xray: jpegBlob(xray) } : {}), ...(pid ? { patient_id: pid, xray_image_id: film } : {}) })
      runs.put(result.run)
    } catch (e) {
      const problem = toApiError(e)
      if (runIdOf(problem)) runs.refresh()
      setError(errText(problem.code, problem.message))
    } finally { setPending(false) }
  }
  const source = patients.length > 0 && <div className="dc-booth-field">
    <label htmlFor={srcId}>X-ray source</label>
    <SelectBox id={srcId} value={pid} onChange={e => { reset(setPid, e.target.value); setFilm(''); setXray('') }}>
      <option value="">My files</option>{patients.map(p => <option key={p.id} value={p.id}>{p.name} · chart</option>)}
    </SelectBox>
  </div>
  const after = run && (run.state === 'succeeded' ? 'Your print is in the tray below.' : run.state === 'cancelled' ? 'Stopped. Nothing was saved.' : 'Try again in a moment.')
  return (
    <section className="dc-booth-work" aria-label="Portrait booth">
      <fieldset disabled={busy} className="dc-booth-step">
        <Step n={1}>Photos</Step>
        <div className="dc-booth-pair">
          <PhotoSlot title="Face photo" hint="Needed" src={face} disabled={busy} change={v => reset(setFace, v)} camera={camOff ? undefined : () => setCamera(true)} cameraNote={camOff} fileRef={faceFile} />
          {pid ? <ChartSlot key={pid} pid={pid} value={film} select={v => reset(setFilm, v)}>{source}</ChartSlot>
            : <PhotoSlot title="X-ray (optional)" hint="Adds a skeleton glow" src={xray} disabled={busy} change={v => reset(setXray, v)}>{source}</PhotoSlot>}
        </div>
      </fieldset>
      <div className="dc-booth-side">
        <fieldset disabled={busy} className="dc-booth-step">
          <Step n={2}>Costume</Step>
          <div className="dc-booth-looks">{LOOKS.map((l, i) => (
            <label key={l.name} className="dc-booth-look">
              <input type="radio" name="costume" value={l.name} aria-label={l.name} aria-describedby={`${hintId}-${i}`} checked={look === l.name} onChange={() => setLook(l.name)} />
              <span className={'dc-booth-swatch sw-' + i} aria-hidden="true" />
              <span className="dc-booth-look-t"><b>{l.name}</b><small id={`${hintId}-${i}`}>{l.hint}</small></span>
            </label>))}
          </div>
        </fieldset>
        <fieldset disabled={busy} className="dc-booth-step">
          <Step n={3}>Permission</Step>
          <p className="dc-booth-notice"><Icon name="info" size={16} /><span>{NOTICE}</span></p>
          <label className="dc-booth-ok"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} />
            <span>I have permission to send these images to Kiro’s model provider and save the portrait in Dental Crew.</span></label>
        </fieldset>
        {run && <div role="status" className={cx('dc-booth-status', run.state === 'failed' && 'is-bad')}>
          {isLive(run) ? <span className="dc-spin" aria-hidden="true" /> : <Icon name={run.state === 'succeeded' ? 'check' : 'alert'} size={18} />}
          <div className="dc-booth-status-t"><strong>{STATE_TEXT[run.state]}</strong>
            <span>{run.error ? errText(run.error.code, run.error.message) : isLive(run) ? 'The pumpkin artist is at work. You can leave and come back.' : after}</span></div>
          {isLive(run) ? <Button size="sm" icon="stop" onClick={async () => {
            try { runs.put((await api.cancelRun(run.id, user.id)).run) } catch (e) { setError(toApiError(e).message) }
          }}>Cancel run</Button> : <Button size="sm" variant="ghost" onClick={() => runs.dismiss(run.id)}>Close</Button>}
        </div>}
        {error && <p role="alert" className="dc-booth-err"><Icon name="alert" size={16} /><span>{error}</span></p>}
        <div className="dc-booth-go">
          <Button variant="primary" size="lg" icon="camera" className="dc-booth-shutter" aria-describedby={why ? `${hintId}-why` : undefined}
            busy={busy} aria-disabled={busy || !!why || undefined} onClick={why ? undefined : start}>{busy ? 'Making portrait…' : 'Make portrait with Kiro'}</Button>
          {why && <span id={`${hintId}-why`} className="dc-booth-small">{why}</span>}
        </div>
      </div>
      {camera && <BoothCamera close={() => setCamera(false)} refused={w => { camBack.current = true; setCamOff(w); setCamera(false) }} take={data => { reset(setFace, data); setCamera(false) }} />}
    </section>
  )
}

function Print({ item }: { item: HalloweenItem }) {
  const { api } = useApp()
  const image = useLoad(() => api.portraitFile(item.id), [item.id])
  const url = useObjectUrl(image.data)
  return <Loaded s={image} rows={1}>{() => url && <>
    <img src={url} alt={item.title || 'Halloween portrait'} />
    <a className="dc-booth-dl" download="pumpkin-parlour.jpg" href={url}><Icon name="download" size={15} />Download portrait</a>
  </>}</Loaded>
}

export function HalloweenCorner() {
  const { api, user, notify } = useApp()
  const library = useLoad(() => Promise.all([api.halloween(), api.patients({})]), [])
  const [h, pl] = library.data ?? []
  const patients = pl?.patients.filter(p => h?.consent_patients.includes(p.id)) ?? []
  const cards = (h?.items ?? []).filter(i => i.status !== 'discarded' && (i.patient_id === 'booth' || h?.consent_patients.includes(i.patient_id))).reverse()
  const prints = cards.filter(i => i.portrait), older = cards.filter(i => !i.portrait)
  const trayId = useId()
  async function decide(item: HalloweenItem, keep: boolean) {
    try { await (keep ? api.keepHalloween : api.discardHalloween)(item.id, user.id); library.reload() }
    catch (e) { const x = toApiError(e); notify(errText(x.code, x.message), 'error') }
  }
  function card(c: HalloweenItem) {
    const name = pl?.patients.find(p => p.id === c.patient_id)?.name
    return (
      <article className={cx('dc-booth-print', c.status === 'kept' && 'is-kept')} key={c.id} data-print-id={c.id}>
        <div className="dc-booth-photo">{c.portrait ? <Print item={c} /> : c.svg && <img src={'data:image/svg+xml;utf8,' + encodeURIComponent(c.svg)} alt={c.title || 'Illustrated card'} />}</div>
        <div className="dc-booth-print-b">
          {c.title && <h3>{c.title}</h3>}
          {c.caption && <p>{c.caption}</p>}
          {c.poem && <p className="dc-pre dc-booth-poem">{c.poem}</p>}
          {c.costume && <p className="dc-booth-costume">{c.costume}</p>}
          <p className={cx('dc-booth-stamp', c.status === 'kept' && 'is-kept')}>{c.status === 'kept' ? <Icon name="check" size={14} /> : <Icon name="clock" size={14} />}<span>{c.status === 'kept' ? 'Kept print' : 'Draft'}{name && ' · ' + name}</span></p>
          {c.status === 'draft' && canDecide(user.role, user.id) && <div className="dc-booth-actions">
            <Button size="sm" variant="primary" icon="check" onClick={() => decide(c, true)}>Keep</Button>
            <Button size="sm" variant="ghost" icon="x" onClick={() => decide(c, false)}>Discard</Button>
          </div>}
        </div>
      </article>
    )
  }
  return (
    <div className="dc-stack dc-hw">
      <MessagesNav current="halloween" />
      <div className="dc-booth">
        <header className="dc-booth-hero" style={{ '--hw-art': `url("${parlourArt}")` } as CSSProperties}>
          <div className="dc-booth-hero-t">
            <span className="dc-booth-kicker"><Icon name="pumpkin" size={15} />Halloween corner</span>
            <h1 className="dc-booth-title">Pumpkin Parlour</h1>
            <p>A face photo, a costume, and a little Kiro mischief.</p>
          </div>
        </header>
        <Booth key={user.id} patients={patients} done={library.reload} />
        <section className="dc-booth-tray" aria-labelledby={trayId}>
          <div className="dc-booth-tray-h"><h2 id={trayId}>Print tray</h2>{prints.length > 0 && <span className="dc-booth-small">{prints.length} {prints.length === 1 ? 'print' : 'prints'}</span>}</div>
          {library.loading && !library.data && <Loading rows={2} />}
          {library.error && <ErrorCard e={library.error} retry={library.reload} />}
          {library.data && (prints.length ? <div className="dc-booth-grid">{prints.map(card)}</div> : <p className="dc-booth-empty">Your finished portraits appear here.</p>)}
          {!!older.length && <details className="dc-booth-older"><summary>Past illustrated cards ({older.length})</summary><div className="dc-booth-grid">{older.map(card)}</div></details>}
        </section>
        <footer className="dc-booth-foot">Just for fun. Not dental advice.</footer>
      </div>
    </div>
  )
}

export const css = `
.dc-booth{color-scheme:dark;
 --dc-surface:#2d2032;--dc-raised:#352639;--dc-sunk:#241a29;--dc-hover:#3d2b41;
 --dc-text:#fff1dc;--dc-body:#f1e2ea;--dc-muted:#d8c4d3;--dc-line:#5f4556;--dc-line-strong:#8a6a7c;
 --dc-brand:#ffc274;--dc-brand-strong:#ffd49b;--dc-brand-fg:#321c20;--dc-brand-soft:#4a3237;--dc-brand-line:#a9785a;
 --dc-alert:#ffa494;--dc-alert-bg:#3d1b1f;--dc-alert-line:#7d3a3a;--dc-ok:#a6e6bf;--dc-ok-bg:#1d2d24;--dc-ok-line:#3d6b51;
 --dc-warn:#ffd08a;--dc-warn-bg:#3a2a16;--dc-warn-line:#7a5a2a;--dc-info:#b8dcef;--dc-info-bg:#1c2834;--dc-info-line:#3d5b72;
 --dc-shadow-sm:none;--hw-night:#201725;--hw-deep:#19121d;--hw-ember:#db9a62;
 background:var(--hw-night);color:var(--dc-body);border:1px solid var(--dc-line);border-radius:18px;overflow:hidden;min-width:0}
.dc-booth-hero{min-height:220px;display:flex;align-items:center;background-color:#261729;
 background-image:linear-gradient(90deg,#201226 18%,#201226db 42%,#2012261a 78%),var(--hw-art);
 background-size:cover,auto 134%;background-repeat:no-repeat;background-position:center,right 44%;padding:clamp(18px,3vw,36px);border-bottom:1px solid var(--dc-line)}
.dc-booth-hero-t{max-width:min(55%,420px);display:flex;flex-direction:column;gap:8px}
.dc-booth-kicker{display:inline-flex;align-items:center;gap:6px;color:var(--dc-brand);font-size:var(--dc-fs-xs);letter-spacing:.08em;text-transform:uppercase;font-weight:700}
.dc-booth-title{font-family:Georgia,"Times New Roman",serif;font-weight:600;font-size:clamp(2.25rem,1.5rem + 3vw,4rem);line-height:.95;letter-spacing:-.04em;color:var(--dc-text);text-shadow:0 2px 8px #21121a;text-wrap:balance}
.dc-booth-hero p{font-size:var(--dc-fs-sm);color:var(--dc-body);max-width:28ch;text-shadow:0 1px 4px #21121a}
.dc-booth-work{padding:clamp(14px,2.5vw,26px);display:grid;gap:24px}
.dc-booth-side{display:grid;gap:22px;align-content:start;min-width:0}
.dc-booth fieldset{border:0;padding:0;margin:0;min-width:0}
.dc-booth-step{display:grid;gap:12px;min-width:0}
.dc-booth-step-h{display:flex;align-items:center;gap:10px;font-size:var(--dc-fs-md);font-weight:700;line-height:1.3;color:var(--dc-text);padding:0;margin:0 0 12px}
.dc-booth-n{width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--dc-brand);color:var(--dc-brand-fg);font-family:var(--dc-num);font-size:var(--dc-fs-xs);font-weight:700;flex:none}
.dc-booth-pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:14px;align-items:start}
.dc-booth-slot{border:1px solid var(--dc-line);background:var(--dc-surface);padding:12px;border-radius:12px;display:grid;align-content:start;gap:10px;min-width:0}
.dc-booth-slot-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 10px}
.dc-booth-slot-h b{font-size:var(--dc-fs-sm);color:var(--dc-text)}
.dc-booth-slot-h span{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-booth-frame{aspect-ratio:4/3;max-height:260px;border-radius:8px;overflow:hidden;background:var(--hw-deep)}
.dc-booth-frame img{width:100%;height:100%;object-fit:contain;display:block}
.dc-booth-negative{width:100%;height:100%;display:grid;place-items:center;background:radial-gradient(ellipse at center,#49384b,#241a2a 75%);border:1px dashed #755c71;border-radius:8px}
.dc-booth-silhouette,.dc-booth-film{display:block;width:55px;height:63px;border:1px solid #ab8caa;border-radius:7px}
.dc-booth-silhouette{background:radial-gradient(ellipse 12px 15px at 50% 36%,#b199b2 92%,transparent 100%),radial-gradient(ellipse 23px 20px at 50% 104%,#9b809f 96%,transparent 100%);box-shadow:0 0 16px #816b872f}
.dc-booth-film{height:38px;width:68px;transform:rotate(-5deg);background:radial-gradient(ellipse 4px 12px at 27% 52%,#cdbbd4 30%,transparent 100%),radial-gradient(ellipse 5px 14px at 43% 45%,#cdbbd4 30%,transparent 100%),radial-gradient(ellipse 5px 14px at 58% 45%,#cdbbd4 30%,transparent 100%),radial-gradient(ellipse 4px 12px at 74% 52%,#cdbbd4 30%,transparent 100%),linear-gradient(#342939,#59465c,#302832);box-shadow:2px 3px 0 #1a141c}
.dc-booth-actions{display:flex;flex-wrap:wrap;gap:7px;align-items:center}
.dc-booth-file{position:relative;overflow:hidden}
.dc-booth-file input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.dc-booth-file:focus-within{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-booth-file.is-off{opacity:.55;cursor:not-allowed}
.dc-booth-file.is-off input{cursor:not-allowed}
.dc-booth-field{display:grid;gap:5px;font-size:var(--dc-fs-xs);color:var(--dc-muted);font-weight:600;padding-top:2px}
.dc-booth-field .dc-select{width:100%}
.dc-booth-looks{display:flex;flex-wrap:wrap;gap:8px}
.dc-booth-look{flex:1 1 180px;position:relative;display:flex;align-items:center;gap:10px;background:var(--dc-surface);color:var(--dc-body);border:1px solid var(--dc-line);border-radius:12px;padding:9px 14px 9px 10px;cursor:pointer;min-height:48px}
.dc-booth-look input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
.dc-booth-look:hover{border-color:var(--dc-line-strong)}
.dc-booth-look:has(:checked){background:var(--dc-brand-soft);border-color:var(--dc-brand);color:var(--dc-text);box-shadow:0 0 0 1px var(--dc-brand)}
.dc-booth-look:focus-within{outline:2px solid var(--dc-brand);outline-offset:2px}
.dc-booth-look:has(:disabled),.dc-booth-ok:has(:disabled){opacity:.6;cursor:not-allowed}
.dc-booth-look input:disabled{cursor:not-allowed}
.dc-booth-look-t{display:flex;flex-direction:column;line-height:1.25}
.dc-booth-look-t b{font-size:var(--dc-fs-sm)}
.dc-booth-look-t small{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-booth-swatch{width:24px;height:24px;border-radius:50%;flex:none;background:radial-gradient(at 30% 25%,#ffdf82,#eb7927 50%,#783f36)}
.dc-booth-swatch.sw-1{background:radial-gradient(at 30% 25%,#f6ffff,#84d1ca 50%,#546b95)}
.dc-booth-swatch.sw-2{background:radial-gradient(at 30% 25%,#ffd8ff,#b789ee 50%,#563a77)}
.dc-booth-notice{display:flex;gap:8px;align-items:flex-start;font-size:var(--dc-fs-sm);color:var(--dc-body);background:var(--dc-sunk);border:1px solid var(--dc-line);border-radius:10px;padding:9px 12px;max-width:72ch}
.dc-booth-notice .dc-icon{color:var(--dc-info);margin-top:2px;flex:none}
.dc-booth-ok{display:flex;align-items:flex-start;gap:10px;color:var(--dc-body);font-size:var(--dc-fs-sm);cursor:pointer;max-width:72ch}
.dc-booth-ok input{accent-color:var(--dc-brand);width:18px;height:18px;margin:2px 0 0;flex:none}
.dc-booth-go{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center}
.dc-booth-small{font-size:var(--dc-fs-xs);color:var(--dc-muted)}
.dc-booth-small.is-bad,.dc-booth-err{color:var(--dc-alert)}
.dc-booth-err{display:flex;gap:6px;align-items:flex-start;font-size:var(--dc-fs-sm);font-weight:600}
.dc-booth-err .dc-icon{margin-top:2px;flex:none}
.dc-booth-status{display:flex;flex-wrap:wrap;gap:10px 12px;align-items:center;padding:11px 14px;border-left:3px solid var(--hw-ember);border-radius:0 10px 10px 0;background:var(--dc-surface)}
.dc-booth-status>.dc-icon{color:var(--dc-ok)}
.dc-booth-status.is-bad{border-left-color:var(--dc-alert)}
.dc-booth-status.is-bad>.dc-icon{color:var(--dc-alert)}
.dc-booth-status-t{display:flex;flex-direction:column;gap:2px;flex:1 1 200px;min-width:0;font-size:var(--dc-fs-sm)}
.dc-booth-status-t strong{color:var(--dc-text)}
.dc-booth-tray{border-top:1px solid var(--dc-line);background:#271c2c;padding:clamp(14px,2.5vw,26px);display:grid;gap:14px}
.dc-booth-tray-h{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px 12px}
.dc-booth-tray-h h2{font-family:Georgia,"Times New Roman",serif;font-weight:600;font-size:var(--dc-fs-2xl);line-height:1.1;color:var(--dc-text)}
.dc-booth-empty{color:var(--dc-muted);font-size:var(--dc-fs-sm)}
.dc-booth-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,280px),1fr));gap:14px}
.dc-booth-print{background:var(--dc-raised);border:1px solid var(--dc-line);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;min-width:0}
.dc-booth-print.is-kept{border-color:var(--dc-brand-line)}
.dc-booth-photo{display:flex;flex-direction:column;gap:8px;align-items:center;padding:12px 12px 0}
.dc-booth-photo img{max-width:100%;max-height:420px;object-fit:contain;border-radius:6px;box-shadow:0 6px 18px #0006}
.dc-booth-dl{display:inline-flex;align-items:center;gap:6px;font-size:var(--dc-fs-sm);font-weight:600;min-height:32px}
.dc-booth-print-b{padding:12px;display:grid;gap:7px;align-content:start;min-width:0}
.dc-booth-print-b h3{margin:0;font-size:var(--dc-fs-md);line-height:1.3;color:var(--dc-text)}
.dc-booth-print-b p{font-size:var(--dc-fs-sm);overflow-wrap:anywhere}
.dc-booth-poem{font-style:italic;color:var(--dc-muted)}
.dc-booth-costume{color:var(--dc-muted)}
.dc-booth-stamp{display:inline-flex;align-items:center;gap:6px;font-size:var(--dc-fs-xs);font-weight:700;color:var(--dc-muted)}
.dc-booth-stamp.is-kept{color:var(--dc-brand)}
.dc-booth-older summary{cursor:pointer;padding:6px 0;font-weight:600;font-size:var(--dc-fs-sm);color:var(--dc-text);min-height:32px}
.dc-booth-older[open] summary{margin-bottom:10px}
.dc-booth-foot{color:var(--dc-muted);font-size:var(--dc-fs-xs);padding:0 clamp(14px,2.5vw,26px) 16px;background:#271c2c}
.dc-booth-camera{color:var(--dc-text);background:#281e2e;border:1px solid #a47b89;border-radius:14px;max-width:min(92vw,520px);padding:16px}
/* Scrolling over the camera or its backdrop must not move the page behind it. */
.dc-booth-camera:modal{overscroll-behavior:contain}
.dc-booth-camera::backdrop{background:#160e1dce;overflow:hidden;overscroll-behavior:contain}
.dc-booth-camera h3{margin:0;font-size:var(--dc-fs-lg)}
.dc-booth-camera video{display:block;width:100%;max-height:55vh;background:#141018;margin:10px 0;border-radius:8px}
.dc-booth-camera button{border:1px solid var(--dc-line-strong);border-radius:9px;background:var(--dc-surface);color:var(--dc-text);font:inherit;font-size:var(--dc-fs-sm);font-weight:600;padding:8px 14px;min-height:40px;cursor:pointer}
.dc-booth-camera button:first-child{background:var(--dc-brand);border-color:var(--dc-brand);color:var(--dc-brand-fg)}
.dc-booth-camera button[aria-disabled=true]{opacity:.55;cursor:not-allowed}
@media (min-width:1024px){
 .dc-booth-work{grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr);align-items:start;column-gap:clamp(22px,3vw,40px)}
 .dc-booth-look{flex-basis:100%}
}
@media (max-width:640px){
 .dc-booth-hero{min-height:270px;align-items:flex-end;background-image:linear-gradient(180deg,#2012260a 8%,#201226a6 46%,#201226 82%),var(--hw-art);background-size:cover,cover;background-position:center,center 28%}
 .dc-booth-hero-t{max-width:none}
}
`
