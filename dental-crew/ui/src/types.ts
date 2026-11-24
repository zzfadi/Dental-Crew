// Shapes from docs/API.md §1. Only the fields the UI reads are typed.
export type Conf = 'low' | 'medium' | 'high'
export interface ToothRef { tooth: string | null; tooth_universal?: string | null }
export interface Alert { kind: string; text: string; severity: string }
export interface Img { id: string; path: string; type: 'xray' | 'photo'; taken_on: string; result_path?: string | null; demo_link?: boolean }
export interface Note { id: string; date: string; author_id: string | null; kind: string; title: string; text?: string; path?: string; state?: string; source?: string }
export interface PerioRow extends ToothRef { probing_depth_mm: Record<string, number>; bleeding_on_probing: string[]; recession_mm: number; mobility: number }
export interface Condition extends ToothRef { status: 'healthy' | 'watch' | 'treat' | 'done'; label: string; source: string }
export interface Patient {
  id: string; first_name: string; last_name: string; preferred_name?: string; age: number
  primary_provider_id: string; medical_alerts: Alert[]; conditions: Condition[]; images: Img[]; notes: Note[]
  perio_chart: { exam_date: string; examiner_id: string; rows: PerioRow[] } | null
  recall_due: string | null; consent: { halloween: boolean; halloween_recorded_by?: string; halloween_recorded_at?: string }
  insurance?: { carrier: string }
}
export interface Person { id: string; name: string; role: 'dentist' | 'hygienist' | 'front_desk' | 'office_manager'; color?: string }
export interface Chair { id: string; name: string; kind: string }
export interface Appointment { id: string; patient_id: string; provider_id: string; chair_id: string; start: string; minutes: number; kind: string; status: string; note?: string; patient_name?: string; alerts?: number }
export interface PlanItem extends ToothRef { id: string; surface: string | null; plan_wording: string; plain_language: string; status: string; estimate: { fee: number; insurance: number; patient: number } | null }
export interface Plan { id: string; patient_id: string; status: string; created_on: string; phases: { n: number; name: string; items: PlanItem[] }[] }
export interface Claim { id: string; patient_id: string; plan_item_ids: string[]; carrier: string; status: string; packet_path?: string | null; updated_on: string; patient_name?: string; packet_state?: string | null; payer_note?: string; amount_billed?: number }
export interface Packet { state: string; markdown: string; run_id: string | null; created_at: string; accepted_by: string | null; accepted_at: string | null }
export interface Message { id: string; patient_id: string; kind: string; channel: string; status: string; due: string; body: string; draft_from?: string | null; patient_name?: string; state?: string }
export interface HalloweenItem { id: string; patient_id: string; status: string; title: string | null; caption: string | null; poem: string | null; costume: string | null; svg: string | null; content_path?: string | null; svg_path?: string | null }
export interface ResultFinding extends ToothRef { finding: string; confidence: Conf; location_note?: string }
export interface AnalysisResult { image_path: string; image_type: string; findings: ResultFinding[]; notes_considered: string[]; follow_ups: string[]; disclaimer: string }
export interface Analysis { id: string; image_id: string; patient_id: string | null; source: string; run_id: string | null; created_at: string; result: AnalysisResult; finding_ids: string[]; review: string }
export interface Finding extends ResultFinding { id: string; analysis_id: string; image_id: string; patient_id: string | null; index: number; state: 'draft' | 'accepted' | 'rejected'; decided_by: string | null; decided_at: string | null; reject_reason: string | null; seeded?: boolean }
export type Action = 'analyze_image' | 'draft_claim_packet' | 'draft_note' | 'draft_post_op' | 'halloween'
export interface Run { id: string; action: Action; state: 'queued' | 'running' | 'saving' | 'succeeded' | 'failed' | 'cancelled'; patient_id: string; image_id: string | null; created_at: string; output: { kind: string; id: string } | null; error: { code: string; message: string } | null }
export interface Practice { practice: { name: string; closed_dates: string[] }; today: string; week: { start: string; end: string }; providers: Person[]; staff: Person[]; chairs: Chair[]; notice: string }
export interface Huddle {
  date: string; closed: boolean
  stats: { appointments: number; unconfirmed: number; alerts: number; ai_drafts: number; claims_to_review: number; recalls_due: number }
  appointments: { appointment: Appointment; patient: { id: string; name: string; age: number }; alerts: Alert[]; flags: string[] }[]
  needs_you: { kind: string; patient_id?: string; image_id?: string; count?: number; claim_id?: string; message_id?: string; patient_name?: string | null; image_type?: string | null; taken_on?: string | null }[]
}
export interface PatientRow { id: string; name: string; preferred_name?: string; age: number; primary_provider_id: string; alerts: number; next_appointment: { id: string; start: string } | null; recall_due: string | null; images: number; findings_draft: number }
export interface ImageDetail { image: Img; patient_id: string | null; license: string | null; author: string | null; source_url: string | null; license_url?: string | null; view_label?: string; current_analysis: Analysis | null; findings: Finding[]; pair_note_paths: string[] }
export interface Credit { author: string | null; license: string; license_url: string | null; source_url: string | null; images: number }
export interface PatientFile { path: string; type: string; labels: string }
export interface Settings { test_data_root: string; provider_notice_text: string }
