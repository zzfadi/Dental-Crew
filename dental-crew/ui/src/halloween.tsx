// Halloween corner: its own look and footer. Reads only GET /halloween and patient consent.
// It never shows findings, notes or any clinical text.
import { Btn, Card } from '@kirocrew/app-sdk/ui'
import { toApiError } from './api'
import { Empty, Loaded, RunFlow, fmtDate, nameOf, useApp, useLoad } from './shared'

export function HalloweenCorner() {
  const { api, user, notify, people } = useApp()
  const s = useLoad(() => Promise.all([api.halloween(), api.patients({})]), [])
  const act = async (f: () => Promise<unknown>, ok: string) => { try { await f(); notify(ok, 'success'); s.reload() } catch (e) { notify(toApiError(e).message, 'error') } }
  return (
    <div className="dc-hw">
      <h2 className="dc-hw-h">🎃 Halloween corner</h2>
      <Loaded s={s} rows={3}>{([h, pl]) => {
        const consented = pl.patients.filter(p => h.consent_patients.includes(p.id))
        const cards = h.items.filter(i => i.status !== 'discarded')
        return <>
          <Card className="dc-card dc-hw-card">
            <h3 className="dc-h3">Patients who said yes</h3>
            {consented.length === 0 ? <p>No one has said yes yet.</p> : <ul className="dc-hw-list">{consented.map(p => <HwPatient key={p.id} pid={p.id} name={p.name} people={people} onDone={s.reload} />)}</ul>}
            <p className="dc-hw-meta">Only with the patient's OK. Everyone else is left out.</p>
          </Card>
          {cards.length === 0 ? <Empty icon="👻" title="No cards yet." /> : <div className="dc-hw-grid">
            {cards.map(c => (
              <Card key={c.id} className="dc-card dc-hw-card">
                <div className="dc-row-wrap"><h3 className="dc-h3">{c.title ?? 'Spooky smile'}</h3><span className="dc-hw-tag">{c.status}</span></div>
                {c.svg && <img className="dc-hw-img" alt={c.title ?? 'Halloween picture'} src={`data:image/svg+xml;utf8,${encodeURIComponent(c.svg)}`} />}
                {c.caption && <p className="dc-hw-cap">“{c.caption}”</p>}
                {c.poem && <p className="dc-pre">{c.poem}</p>}
                {c.costume && <p><strong>Costume idea:</strong> {c.costume}</p>}
                <div className="dc-hw-meta">For {pl.patients.find(p => p.id === c.patient_id)?.name ?? c.patient_id}</div>
                {c.status === 'draft' && (['dentist', 'hygienist'].includes(user.role)
                  ? <div className="dc-actions"><Btn primary className="dc-hw-primary" onClick={() => act(() => api.keepHalloween(c.id, user.id), 'Card kept')}>Keep</Btn><Btn onClick={() => act(() => api.discardHalloween(c.id, user.id), 'Card discarded')}>Discard</Btn></div>
                  : <div className="dc-hw-meta">The dentist or hygienist keeps or discards cards.</div>)}
              </Card>
            ))}
          </div>}
        </>
      }}</Loaded>
      <footer className="dc-hw-foot">Just for fun. Not dental advice.</footer>
    </div>
  )
}

function HwPatient({ pid, name, people, onDone }: { pid: string; name: string; people: ReturnType<typeof useApp>['people']; onDone: () => void }) {
  const { api } = useApp()
  const s = useLoad(() => api.patient(pid), [pid])
  return <li>
    <strong>{name}</strong>
    <Loaded s={s} rows={1}>{d => {
      const c = d.patient.consent
      const photo = d.images.find(i => i.image.type === 'photo')?.image, xray = d.images.find(i => i.image.type === 'xray')?.image
      return <>
        <span className="dc-hw-meta"> · OK recorded by {nameOf(people, c.halloween_recorded_by)}{c.halloween_recorded_at ? ` on ${fmtDate(c.halloween_recorded_at)}` : ''}</span>
        {photo && xray ? <RunFlow action="halloween" primaryClass="dc-hw-primary" label="Make a card with Kiro" disabled={!c.halloween} disabledReason="Only with the patient's OK"
          body={{ patient_id: pid, image_id: photo.id, compare_image_id: xray.id }} sends={[photo.path, xray.path]} askText="Use the halloween-content skill. First ask whether the patient agreed." onDone={onDone} />
          : <span className="dc-hw-meta"> · needs one photo and one X-ray</span>}
      </>
    }}</Loaded>
  </li>
}
