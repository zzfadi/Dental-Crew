import { useEffect, useState } from "react"
// Screenshot harness only: stand-ins for @kirocrew/app-sdk hooks. Every API call answers 404,
// as when the backend is not installed, so the page shows its "backend did not answer" card.
// 0.4: the shim has get/post/put/patch/del and no request(), so a request() call in src fails the checks.
const theme = new URLSearchParams(window.location.search).get('theme') === 'dark' ? 'dark' : 'light'
// ?live=1: the page talks to harness/live_server.py on the same origin (the real backend on a temp data folder).
const live = new URLSearchParams(window.location.search).get('live') === '1'
const call = async (method: string, path: string, body?: unknown) => {
  if (!live) throw Object.assign(new Error('Not Found'), { status: 404, body: '{"error":"Not found.","code":"not_found"}' })
  const r = await fetch(path, { method, headers: body === undefined ? undefined : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  const text = await r.text()
  if (!r.ok) throw Object.assign(new Error(r.statusText), { status: r.status, body: text })
  return JSON.parse(text)
}
// api.raw(): the unparsed Response (images, form uploads); HTTP failures throw like the host's AppApiError.
const raw = async (path: string, init?: RequestInit) => {
  if (!live) throw Object.assign(new Error('Not Found'), { status: 404, body: '{"error":"Not found.","code":"not_found"}' })
  const r = await fetch(path, init)
  if (!r.ok) throw Object.assign(new Error(r.statusText), { status: r.status, body: await r.text() })
  return r
}
const api = {
  raw,
  get: (p: string) => call('GET', p), post: (p: string, b?: unknown) => call('POST', p, b), put: (p: string, b?: unknown) => call('PUT', p, b),
  patch: (p: string, b?: unknown) => call('PATCH', p, b), del: (p: string) => call('DELETE', p),
}
const w = window as unknown as { __chat: unknown[]; __toasts: string[]; __badge: number }
w.__chat = []; w.__toasts = []
// useAppInfo().active: ?noactive=1 is an older host (no flag); window.__setActive(false) hides the app surface.
const listeners = new Set<() => void>()
let active: boolean | undefined = new URLSearchParams(window.location.search).get('noactive') === '1' ? undefined : true
;(window as unknown as { __setActive: (v: boolean) => void }).__setActive = v => { active = v; listeners.forEach(f => f()) }
export const useAppInfo = () => {
  const [, force] = useState(0)
  useEffect(() => { const f = () => force(n => n + 1); listeners.add(f); return () => { listeners.delete(f) } }, [])
  return { name: 'dental-crew', version: 'harness', permissions: {}, active }
}
export const useAppApi = () => api
export const useTheme = () => ({ mode: theme, accent: '', colorTheme: 'default' })
export const useNotify = () => (m: string) => { w.__toasts.push(m) }
export const useNavBadge = () => (n: number) => { w.__badge = n }
export const useNavigate = () => (p: string) => { window.location.href = p }
export const useChatLauncher = () => ({ openChat: (o: unknown) => { w.__chat.push(o) } })
