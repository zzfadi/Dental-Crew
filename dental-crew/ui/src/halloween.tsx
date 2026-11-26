import { useEffect, useId, useRef, useState } from 'react'
import { toApiError, runIdOf } from './api'
import { BoothCamera, cameraBlocked, readPhoto } from './booth-camera'
import { ErrorCard, Loaded, Loading, STATE_TEXT, isLive, useApp, useLoad, useObjectUrl } from './shared'
import type { HalloweenItem, PatientRow } from './types'
import parlourArt from './art/pumpkin-parlour.jpg'

const looks = ['Lantern keeper', 'Moonlit phantom', 'Midnight familiar']

function PhotoSlot({ title, src, change, disabled, camera, cameraNote }: {
  title: string; src: string; change: (s: string) => void; disabled: boolean; camera?: () => void; cameraNote?: string
}) {
  const id = useId()
  const seq = useRef(0)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => () => { ++seq.current }, [])
  return <section className="dc-booth-slot">
    <h4>{title}</h4>
    {src ? <img alt={title + ' preview'} src={src} /> :
      <div className="dc-booth-negative" aria-hidden="true">
        <span className={camera || cameraNote ? 'dc-booth-silhouette' : 'dc-booth-film'} />
      </div>}
    <div className="dc-booth-actions">
      <label className="dc-booth-file" htmlFor={id}>{src ? 'Replace file' : 'Choose file'}
        <input type="file" id={id} aria-label={title} accept="image/jpeg,image/png,image/webp" disabled={disabled} onChange={async e => {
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
      {camera && <button disabled={disabled || loading} onClick={camera}>Use camera</button>}
      {src && <button disabled={disabled} onClick={() => change('')} aria-label={'Remove ' + title}>Remove</button>}
    </div>
    {cameraNote && <small role="note" className="dc-booth-camnote">{cameraNote}</small>}
    {loading && <small role="status">Opening image…</small>}{error && <small role="alert">{error}</small>}
  </section>
}

function ChartXray({ pid, select, value }: { pid: string; select: (id: string) => void; value: string }) {
  const { api } = useApp()
  const chart = useLoad(() => api.patient(pid), [pid])
  return <Loaded s={chart} rows={1}>{data => {
    const films = data.patient.consent.halloween ? data.images.filter(i => i.image.type === 'xray') : []
    return <label className="dc-booth-field">Chart X-ray<select value={value} onChange={e => select(e.target.value)}>
      <option value="">{films.length ? 'Select an X-ray' : 'No X-rays available'}</option>
      {films.map(({ image }) => <option key={image.id} value={image.id}>{image.taken_on} · {image.id}</option>)}
    </select></label>
  }}</Loaded>
}

// The booth keeps its preview as a local JPEG data URL; it is sent as raw bytes, never as text.
function jpegBlob(dataUrl: string) {
  const bin = atob(dataUrl.split(',', 2)[1] ?? '')
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type: 'image/jpeg' })
}

function Booth({ patients, done }: { patients: PatientRow[]; done: () => void }) {
  const { api, user, runs } = useApp()
  const [face, setFace] = useState(''), [xray, setXray] = useState('')
  const [pid, setPid] = useState(''), [film, setFilm] = useState('')
  const [look, setLook] = useState(looks[0]), [ok, setOk] = useState(false)
  const [camera, setCamera] = useState(false), [pending, setPending] = useState(false)
  const [camOff, setCamOff] = useState('')
  useEffect(() => { let off = false; cameraBlocked().then(w => { if (!off && w) setCamOff(w) }); return () => { off = true } }, [])
  const [error, setError] = useState('')
  const latest = runs.list.find(r => r.portrait && r.created_by === (user.id || 'booth-owner'))
  const run = latest && !runs.dismissed.has(latest.id) ? latest : undefined
  const busy = pending || Boolean(run && isLive(run))
  const finished = run?.state === 'succeeded' ? run.id : ''
  useEffect(() => { if (finished) done() }, [finished, done])
  const allowed = !user.id || ['dentist', 'hygienist'].includes(user.role)
  const reset = (update: (s: string) => void, value: string) => { setOk(false); setError(''); update(value) }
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
      setError(problem.message)
    } finally { setPending(false) }
  }
  return <section className="dc-booth-work" aria-label="Portrait booth">
    <fieldset disabled={busy}><div className="dc-booth-pair">
      <PhotoSlot title="Face photo" src={face} disabled={busy} change={v => reset(setFace, v)} camera={camOff ? undefined : () => setCamera(true)} cameraNote={camOff} />
      <div className="dc-booth-reference">
        {pid ? <section className="dc-booth-slot"><h4>X-ray reference</h4><ChartXray key={pid} pid={pid} value={film} select={v => reset(setFilm, v)} /></section> :
          <PhotoSlot title="X-ray (optional)" src={xray} disabled={busy} change={v => reset(setXray, v)} />}
        {patients.length > 0 && <label className="dc-booth-field">X-ray source<select value={pid} onChange={e => {
          reset(setPid, e.target.value); setFilm(''); setXray('')
        }}><option value="">My files</option>{patients.map(p => <option key={p.id} value={p.id}>{p.name} · chart</option>)}</select></label>}
      </div></div>
      <fieldset className="dc-booth-looks"><legend>Choose a costume</legend>{looks.map((l,i) =>
        <label key={l}><input type="radio" name="costume" value={l} checked={look === l} onChange={() => setLook(l)} />
          <span className={'dc-booth-swatch sw-' + i} aria-hidden="true" />{l}</label>)}</fieldset>
      <label className="dc-booth-ok"><input type="checkbox" checked={ok} onChange={e => setOk(e.target.checked)} />
        I have permission to send these images to Kiro’s model provider and save the portrait in Dental Crew.</label>
    </fieldset>
    {!allowed && <p>Choose a dentist or hygienist to open the booth.</p>}
    {run && <div role="status" className="dc-booth-status"><strong>{STATE_TEXT[run.state]}</strong>
      <span>{run.error?.message || (isLive(run) ? 'The pumpkin artist is at work. You can leave and come back.' : 'Your print is in the tray below.')}</span>
      {isLive(run) && <button onClick={async () => {
        try { runs.put((await api.cancelRun(run.id,user.id)).run) } catch (e) { setError(toApiError(e).message) }
      }}>Cancel run</button>}
    </div>}
    {error && <p role="alert">{error}</p>}
    <button className="dc-booth-shutter" disabled={busy || !ok || !face || !allowed || (!!pid && !film)}
      onClick={start}>{busy ? 'Making portrait…' : 'Make portrait with Kiro'}</button>
    {camera && <BoothCamera close={() => setCamera(false)} refused={w => { setCamOff(w); setCamera(false) }} take={data => { reset(setFace, data); setCamera(false) }} />}
  </section>
}

function Print({ item }: { item: HalloweenItem }) {
  const { api } = useApp()
  const image = useLoad(() => api.portraitFile(item.id), [item.id])
  const url = useObjectUrl(image.data)
  return <Loaded s={image} rows={1}>{() => url && <>
    <img src={url} alt={item.title || 'Halloween portrait'} />
    <a download="pumpkin-parlour.jpg" href={url}>Download portrait</a>
  </>}</Loaded>
}

export function HalloweenCorner() {
  const { api, user, notify } = useApp()
  const library = useLoad(() => Promise.all([api.halloween(), api.patients({})]), [])
  const [h, pl] = library.data ?? []
  const patients = pl?.patients.filter(p => h?.consent_patients.includes(p.id)) ?? []
  const cards = (h?.items ?? []).filter(i => i.status !== 'discarded' && (i.patient_id === 'booth' || h?.consent_patients.includes(i.patient_id))).reverse()
  const prints = cards.filter(i => i.portrait), older = cards.filter(i => !i.portrait)
  async function decide(item: HalloweenItem, keep: boolean) {
    try { await (keep ? api.keepHalloween : api.discardHalloween)(item.id, user.id); library.reload() }
    catch (e) { notify(toApiError(e).message, 'error') }
  }
  function card(c: HalloweenItem) {
    const name = pl?.patients.find(p => p.id === c.patient_id)?.name
    return <article className="dc-booth-print" key={c.id} data-print-id={c.id}>
      {c.portrait ? <Print item={c} /> : c.svg && <img src={'data:image/svg+xml;utf8,' + encodeURIComponent(c.svg)} alt={c.title || 'Illustrated card'} />}
      <h4>{c.title}</h4><p>{c.caption}</p>{c.poem && <p className="dc-pre">{c.poem}</p>}{c.costume && <p>{c.costume}</p>}
      <small>{c.status === 'kept' ? 'Kept print' : 'Draft'}{name && ' · ' + name}</small>
      {c.status === 'draft' && (!user.id || ['dentist','hygienist'].includes(user.role)) && <div className="dc-booth-actions">
        <button onClick={() => decide(c,true)}>Keep</button><button onClick={() => decide(c,false)}>Discard</button></div>}
    </article>
  }
  return <div className="dc-booth">
    <header className="dc-booth-hero" style={{ backgroundImage: `linear-gradient(90deg,#201226 15%,rgba(32,18,38,.85) 40%,transparent 75%), url("${parlourArt}")` }}>
      <div><span>Halloween corner</span><h2>Pumpkin<br/>Parlour</h2><p>A face photo, a costume, and a little Kiro mischief.</p></div>
    </header>
    <Booth key={user.id} patients={patients} done={library.reload} />
    {library.loading && !library.data && <Loading rows={1} />}{library.error && <ErrorCard e={library.error} retry={library.reload} />}
    <section className="dc-booth-tray"><h3>Print tray</h3>{prints.length ? <div className="dc-booth-grid">{prints.map(card)}</div> : <p>Your finished portraits appear here.</p>}
      {!!older.length && <details><summary>Past illustrated cards ({older.length})</summary><div className="dc-booth-grid">{older.map(card)}</div></details>}
    </section><footer>Just for fun. Not dental advice.</footer>
  </div>
}
