// API client for docs/CONTRACT.md (App routes) and V0.4-SPEC section 4. Same functions for the real backend and the
// mock adapter: only the transport differs.
import type * as T from './types'

export const BASE = '/api/apps/dental-crew'
export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export type Transport = (method: Method, path: string, body?: unknown) => Promise<unknown>
// Binary answers and bodies (images): api.raw() in the dashboard, so no image goes through JSON.
export type RawTransport = (method: Method, path: string, body?: BodyInit) => Promise<Response>

export class ApiError extends Error {
  constructor(public status: number, message: string, public code: string, public details?: unknown) { super(message) }
}

// Turns an AppApiError (status + raw body) into one shape. App routes answer {error:"text", code, details?}
// (docs/CONTRACT.md 0.4, as 0.3.4); a nested {error:{code,message}} is read too. A 409 run_in_progress
// carries run_id in details; a top-level run_id is read too.
export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e
  const any = e as { status?: number; body?: string; message?: string }
  let msg = 'We could not reach Dental. Try again, or check About.', code = any.status === 413 ? 'too_large' : 'unknown'
  let details: Record<string, unknown> | undefined
  try {
    const j = JSON.parse(any.body ?? '')
    if (j.error && typeof j.error === 'object') { msg = j.error.message ?? msg; code = j.error.code ?? code; details = { ...j.error, ...j } }
    else { if (typeof j.error === 'string') msg = j.error; if (j.code) code = j.code; details = j.details && typeof j.details === 'object' ? { ...j, ...j.details } : j }
  } catch { /* not JSON */ }
  return new ApiError(any.status ?? 0, msg, code, details)
}
// details.run_id first (contract), then a top-level run_id.
export const runIdOf = (e: ApiError) => { const d = e.details as { run_id?: unknown } | undefined; return typeof d?.run_id === 'string' ? d.run_id : null }

const q = (o: Record<string, string | boolean | undefined | null>) => {
  const s = Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')
  return s ? `?${s}` : ''
}

export function makeClient(t: Transport, raw: RawTransport) {
  const g = <R>(p: string) => t('GET', p) as Promise<R>
  const blob = (p: string) => raw('GET', p).then(r => r.blob())
  const w = <R>(m: Method, p: string, b?: unknown) => t(m, p, b) as Promise<R>
  return {
    health: () => g<T.Health>('/health'),
    practice: () => g<T.Practice>('/practice'),
    // Gateway config route (V0.4-SPEC section 7): GET answers {} when nothing is saved; PUT replaces the whole object.
    config: () => g<T.AppConfig>('/config'),
    putConfig: (b: T.AppConfig) => w<{ ok: boolean }>('PUT', '/config', b),
    huddle: (date?: string) => g<T.Huddle>(`/huddle${q({ date })}`),
    counts: () => g<{ findings_draft: number; claims_draft: number; messages_draft: number; runs_active: number }>('/counts'),
    patients: (f: { q?: string; provider_id?: string; has_alert?: boolean }) => g<{ patients: T.PatientRow[] }>(`/patients${q({ q: f.q, provider_id: f.provider_id, has_alert: f.has_alert || undefined })}`),
    credits: () => g<{ credits: T.Credit[]; note: string }>('/credits'),
    patient: (id: string) => g<{ files?: T.PatientFile[]; patient: T.Patient; treatment_plans: T.Plan[]; appointments: T.Appointment[]; claims: T.Claim[]; images: { image: T.Img; current_analysis_id: string | null; findings_draft: number }[] }>(`/patients/${id}`),
    addNote: (id: string, b: { user_id: string; kind: string; title: string; text: string }) => w<{ note: T.Note }>('POST', `/patients/${id}/notes`, b),
    appointments: (from: string, to: string) => g<{ appointments: T.Appointment[] }>(`/appointments${q({ from, to })}`),
    patchAppointment: (id: string, b: { user_id: string; status: string }) => w<{ appointment: T.Appointment }>('PATCH', `/appointments/${id}`, b),
    plans: (patient_id: string) => g<{ treatment_plans: T.Plan[]; estimate_note: string }>(`/treatment-plans${q({ patient_id })}`),
    image: (id: string) => g<T.ImageDetail>(`/images/${id}`),
    imageFile: (id: string) => blob(`/images/${id}/file`),
    analyses: (id: string) => g<{ analyses: { analysis: T.Analysis; findings: T.Finding[] }[] }>(`/images/${id}/analyses`),
    acceptFinding: (id: string, user_id: string) => w<{ finding: T.Finding }>('POST', `/findings/${id}/accept`, { user_id }),
    rejectFinding: (id: string, user_id: string, reason?: string) => w<{ finding: T.Finding }>('POST', `/findings/${id}/reject`, { user_id, reason: reason || undefined }),
    startRun: (b: { user_id: string; action: T.Action; patient_id: string; image_id?: string | null; claim_id?: string | null; message_id?: string | null; compare_image_id?: string | null; question?: string | null; provider_notice_ack: true }) => w<{ run: T.Run }>('POST', '/runs', b),
    runs: (limit = 50) => g<{ runs: T.Run[] }>(`/runs${q({ limit: String(limit) })}`),
    run: (id: string) => g<{ run: T.Run }>(`/runs/${id}`),
    debugRuns: () => g<{ runs: T.DebugRun[] }>('/debug/runs'),
    // Owner only: loads <test-data folder>/practice/ into an empty store (409 conflict when it holds patients).
    loadTestPractice: () => w<{ ok: boolean; patients: number; images: number }>('POST', '/debug/load-test-practice', {}),
    debugRun: (id: string) => g<{ run: T.DebugRun; reply: string | null; prompt: string | null }>(`/debug/runs/${id}`),
    cancelRun: (id: string, user_id: string) => w<{ run: T.Run }>('POST', `/runs/${id}/cancel`, { user_id }),
    acceptNote: (id: string, user_id: string, text?: string) => w<{ note: T.Note }>('POST', `/notes/${id}/accept`, { user_id, text }),
    rejectNote: (id: string, user_id: string) => w<{ note: T.Note }>('POST', `/notes/${id}/reject`, { user_id }),
    claims: () => g<{ claims: T.Claim[] }>('/claims'),
    claim: (id: string) => g<{ claim: T.Claim; packet: T.Packet | null; plan_items: T.PlanItem[]; accepted_findings: T.Finding[]; fact_label: string; drafts_pending?: number }>(`/claims/${id}`),
    createClaim: (b: { user_id: string; patient_id: string; plan_item_ids: string[]; analysis_id?: string | null }) => w<{ claim: T.Claim }>('POST', '/claims', b),
    acceptClaim: (id: string, user_id: string) => w<{ claim: T.Claim }>('POST', `/claims/${id}/accept`, { user_id }),
    rejectClaim: (id: string, user_id: string, reason?: string) => w<{ claim: T.Claim }>('POST', `/claims/${id}/reject`, { user_id, reason }),
    patchClaim: (id: string, b: { user_id: string; status: string }) => w<{ claim: T.Claim }>('PATCH', `/claims/${id}`, b),
    messages: () => g<{ messages: T.Message[] }>('/messages'),
    patchMessage: (id: string, b: { user_id: string; body?: string; status?: string }) => w<{ message: T.Message }>('PATCH', `/messages/${id}`, b),
    acceptMessage: (id: string, user_id: string, body?: string) => w<{ message: T.Message }>('POST', `/messages/${id}/accept`, { user_id, body }),
    rejectMessage: (id: string, user_id: string) => w<{ message: T.Message }>('POST', `/messages/${id}/reject`, { user_id }),
    halloween: () => g<{ items: T.HalloweenItem[]; consent_patients: string[] }>('/halloween'),
    // The booth upload: a multipart form with the JPEGs as raw parts (backend portrait.read_booth_form).
    startPortrait: (body: { user_id: string; face: Blob; xray?: Blob; patient_id?: string; xray_image_id?: string; look: string; consent: boolean; provider_notice_ack: boolean }) => {
      const form = new FormData()
      for (const [k, v] of Object.entries(body)) if (v !== undefined) v instanceof Blob ? form.append(k, v, `${k}.jpg`) : form.append(k, String(v))
      return raw('POST', '/halloween/portraits', form).then(r => r.json() as Promise<{ run: T.Run }>)
    },
    portraitFile: (id: string) => blob(`/halloween/${id}/portrait`),
    keepHalloween: (id: string, user_id: string) => w('POST', `/halloween/${id}/accept`, { user_id }),
    discardHalloween: (id: string, user_id: string) => w('POST', `/halloween/${id}/reject`, { user_id }),
    reseed: (user_id: string) => w<{ ok: boolean; backup: string }>('POST', '/admin/reseed', { user_id, confirm: 'RESEED' }),
  }
}
export type Client = ReturnType<typeof makeClient>

// Real transport over useAppApi() get/post/put/patch/del (V0.4-SPEC section 8: no request()).
export interface HostApi {
  get<R>(p: string): Promise<R>; post<R>(p: string, b?: unknown): Promise<R>; put<R>(p: string, b?: unknown): Promise<R>
  patch<R>(p: string, b?: unknown): Promise<R>; del<R>(p: string): Promise<R>; raw(p: string, init?: RequestInit): Promise<Response>
}
export function realRaw(api: HostApi): RawTransport {
  return async (method, path, body) => {
    try { return await api.raw(BASE + path, { method, body }) } catch (e) { throw toApiError(e) }
  }
}
export function realTransport(api: HostApi): Transport {
  return async (method, path, body) => {
    const url = BASE + path
    try {
      switch (method) {
        case 'GET': return await api.get(url)
        case 'POST': return await api.post(url, body)
        case 'PUT': return await api.put(url, body)
        case 'PATCH': return await api.patch(url, body)
        default: return await api.del(url)
      }
    } catch (e) { throw toApiError(e) }
  }
}

// URL flags. In the dashboard the query may sit before or inside the hash.
export function flag(name: string): string | null {
  const s = new URLSearchParams(window.location.search)
  if (s.has(name)) return s.get(name)
  const h = window.location.hash.split('?')[1]
  return h ? new URLSearchParams(h).get(name) : null
}
