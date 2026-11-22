// Screenshot harness only: stand-ins for @kirocrew/app-sdk hooks. Every API call answers 404,
// as when the backend is not installed, so the page switches to its mock adapter by itself.
const theme = new URLSearchParams(window.location.search).get('theme') === 'dark' ? 'dark' : 'light'
const api = {
  request: () => Promise.reject(Object.assign(new Error('Not Found'), { status: 404, body: '{"error":"Not found.","code":"not_found"}' })),
  get: () => api.request(), post: () => api.request(), put: () => api.request(), patch: () => api.request(), del: () => api.request(),
}
const w = window as unknown as { __chat: unknown[]; __toasts: string[]; __badge: number }
w.__chat = []; w.__toasts = []
export const useAppApi = () => api
export const useTheme = () => ({ mode: theme, accent: '', colorTheme: 'default' })
export const useNotify = () => (m: string) => { w.__toasts.push(m) }
export const useNavBadge = () => (n: number) => { w.__badge = n }
export const useNavigate = () => (p: string) => { window.location.href = p }
export const useChatLauncher = () => ({ openChat: (o: unknown) => { w.__chat.push(o) } })
