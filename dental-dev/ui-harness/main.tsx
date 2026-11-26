// Screenshot harness only: mounts the page with the shims. window.__unmount() / __remount() stand in for
// the host leaving and re-opening the app page; the mock store (like the backend) keeps its data.
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import DentalPage from '../../dental-crew/ui/src/index'
import { runIdOf, toApiError } from '../../dental-crew/ui/src/api'
// For the error-shape check in v04-checks.mjs.
Object.assign(window, { __runIdOf: (body: string) => runIdOf(toApiError({ status: 409, body })), __codeOf: (body: string) => toApiError({ status: 409, body }).code })
const q = new URLSearchParams(window.location.search)
if (q.get('theme') === 'dark') document.documentElement.classList.add('dark')
function Host() {
  const [on, setOn] = useState(true)
  const w = window as unknown as { __unmount: () => void; __remount: () => void }
  w.__unmount = () => setOn(false); w.__remount = () => setOn(true)
  return on ? <DentalPage /> : <div id="away">Another dashboard page</div>
}
createRoot(document.getElementById('root')!).render(<Host />)
