// "Patient" chat panel tab (dist/panel.mjs): read-only view of GET /context.
import { useEffect, useState } from 'react'
import { useAppApi, useNavigate, useTheme } from '@kirocrew/app-sdk'
import { Btn, Skeleton } from '@kirocrew/app-sdk/ui'
import { ApiError, flag, makeClient, realTransport, toApiError } from './api'
import { Credit, fmtDate, fmtTime } from './shared'
import { CSS } from './styles'
import type * as T from './types'

interface View { patient: T.Patient | null; next: T.Appointment | null; img: T.ImageDetail | null; url: string | null; unset: boolean }

export default function PatientPanel() {
  const appApi = useAppApi()
  const nav = useNavigate()
  const dark = useTheme().mode === 'dark'
  const [v, setV] = useState<View | null>(null)
  const [err, setErr] = useState<ApiError | null>(null)
  const [n, setN] = useState(0)
  useEffect(() => {
    let off = false
    ;(async () => {
      try {
        // shortcut: no mock adapter here; the page's mock lives in its own tab memory, so the panel has nothing to read without a backend.
        const api = makeClient(realTransport(appApi))
        if (flag('mock') === '1') throw new ApiError(404, 'The Patient tab needs the Dental backend. Mock data stays on the Dental page.', 'mock_only')
        await api.health()
        const c = await api.getContext()
        const pd = c.patient_id ? await api.patient(c.patient_id) : null
        const img = c.image_id ? await api.image(c.image_id) : null
        let unset = false
        const url = c.image_id ? (await api.imageFile(c.image_id).catch(e => { unset = toApiError(e).code === 'test_data_root_unset'; return null }))?.data_url ?? null : null
        const next = pd?.appointments.filter(a => !['done', 'cancelled'].includes(a.status)).sort((a, b) => a.start.localeCompare(b.start))[0] ?? null
        if (!off) setV({ patient: pd?.patient ?? null, next, img, url, unset })
      } catch (e) { if (!off) setErr(toApiError(e)) }
    })()
    const h = setTimeout(() => setN(n + 1), 15000)
    return () => { off = true; clearTimeout(h) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n])
  const p = v?.patient
  const counts = v?.img ? ['draft', 'accepted', 'rejected'].map(s => `${v.img!.findings.filter(f => f.state === s).length} ${s}`).join(' · ') : ''
  return (
    <div className={`dc-root dc-panel${dark ? ' dc-dark' : ''}`}>
      <style>{CSS}</style>
      <div className="dc-synth" role="note"><strong>SYNTHETIC DEMO</strong> — made-up patients, public test images</div>
      <div className="dc-stack dc-pad">
        {err ? <div className="dc-inline-err" role="alert">{err.message} <code className="dc-code">{err.code}</code> <Btn onClick={() => { setErr(null); setN(n + 1) }}>Try again</Btn></div>
          : !v ? <><Skeleton className="dc-sk-row" /><Skeleton className="dc-sk-row" /></>
          : !p ? <p className="dc-muted">No patient open in Dental. Open a chart there and it shows here.</p>
          : <>
            <div><strong>{p.first_name} {p.last_name}</strong> <span className="dc-meta">· {p.age} · {p.id} (synthetic)</span></div>
            {p.medical_alerts.length > 0 && <div className="dc-alerts">{p.medical_alerts.map(a => <span key={a.text}>⚠ {a.text}</span>)}</div>}
            <div className="dc-meta">{v.next ? `Next visit: ${fmtDate(v.next.start)} ${fmtTime(v.next.start)}` : 'No visit booked'}</div>
            {v.img && <div className="dc-panel-img">{v.url && <img src={v.url} alt={`${v.img.image.type} ${v.img.image.id}`} />}{v.url && <Credit d={v.img} small />}{!v.url && v.unset && <div className="dc-unset-note dc-unset-sm" role="note">The test-data folder is not set. Set it in Dental → About → Settings.</div>}<div className="dc-meta">{v.img.image.id} · AI findings: {counts}</div></div>}
            <Btn primary onClick={() => nav(`/apps/dental-crew#/patients/${p.id}`)}>Open in Dental</Btn>
          </>}
      </div>
    </div>
  )
}
