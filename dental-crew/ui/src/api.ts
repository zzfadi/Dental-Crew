// API client for docs/API.md §3. Same functions for the real backend and the mock adapter (API §8):
// only the transport differs.
import type * as T from './types'

export const BASE = '/api/apps/dental-crew'
export type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
export type Transport = (method: Method, path: string, body?: unknown) => Promise<unknown>

export class ApiError extends Error {
  constructor(public status: number, message: string, public code: string, public details?: unknown) { super(message) }
}

// Turns an AppApiError (status + raw body) into the API's {error, code} shape.
export function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e
  const any = e as { status?: number; body?: string; message?: string }
  let msg = 'We could not reach Dental. Try again, or check About.', code = 'unknown'
  try { const j = JSON.parse(any.body ?? ''); if (j.error) msg = j.error; if (j.code) code = j.code } catch { /* not JSON */ }
  return new ApiError(any.status ?? 0, msg, code)
}

const q = (o: Record<string, string | boolean | undefined | null>) => {
  const s = Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')
  return s ? `?${s}` : ''
}

export function makeClient(t: Transport) {
  const g = <R>(p: string) => t('GET', p) as Promise<R>
  const w = <R>(m: Method, p: string, b?: unknown) => t(m, p, b) as Promise<R>
  return {
    health: () => g<{ ok: boolean; test_data_root_set: boolean; test_data_root_ok?: boolean; degraded?: string | null }>('/health'),
    practice: () => g<T.Practice>('/practice'),
    settings: () => g<T.Settings>('/settings'),
    putSettings: (b: Partial<T.Settings> & { user_id: string }) => w<T.Settings>('PUT', '/settings', b),
    putContext: (b: { patient_id: string | null; image_id: string | null; screen: string | null }) => w('PUT', '/context', b),
    getContext: () => g<{ patient_id: string | null; image_id: string | null; screen: string | null }>('/context'),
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
    imageFile: (id: string) => g<{ mime: string; bytes: number | null; data_url: string }>(`/images/${id}/file`),
    analyses: (id: string) => g<{ analyses: { analysis: T.Analysis; findings: T.Finding[] }[] }>(`/images/${id}/analyses`),
    acceptFinding: (id: string, user_id: string) => w<{ finding: T.Finding }>('POST', `/findings/${id}/accept`, { user_id }),
    rejectFinding: (id: string, user_id: string, reason?: string) => w<{ finding: T.Finding }>('POST', `/findings/${id}/reject`, { user_id, reason: reason || undefined }),
    startRun: (b: { user_id: string; action: T.Action; patient_id: string; image_id?: string | null; claim_id?: string | null; message_id?: string | null; compare_image_id?: string | null; question?: string | null; provider_notice_ack: true }) => w<{ run: T.Run }>('POST', '/runs', b),
    run: (id: string) => g<{ run: T.Run }>(`/runs/${id}`),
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
    keepHalloween: (id: string, user_id: string) => w('POST', `/halloween/${id}/accept`, { user_id }),
    discardHalloween: (id: string, user_id: string) => w('POST', `/halloween/${id}/reject`, { user_id }),
    reseed: (user_id: string) => w<{ ok: boolean; backup: string }>('POST', '/admin/reseed', { user_id, confirm: 'RESEED' }),
  }
}
export type Client = ReturnType<typeof makeClient>

// Real transport over useAppApi().
export function realTransport(api: { request<R>(p: string, init?: RequestInit): Promise<R> }): Transport {
  return async (method, path, body) => {
    try {
      return await api.request(BASE + path, { method, headers: body === undefined ? undefined : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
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
