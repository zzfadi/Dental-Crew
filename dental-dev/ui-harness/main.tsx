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
  const page = on ? <DentalPage /> : <div id="away">Another dashboard page</div>
  // ?frame=host mounts the page the way the dashboard does: under a title bar, as a child of main#main-content,
  // a flex column that scrolls. A plain page let the 0.6.0 footer bug through (the page shrank to one screen).
  return q.get('frame') === 'host'
    ? <div className="kc-host"><div className="kc-host-bar">Dental</div><main id="main-content" className="kc-host-main">{page}</main></div>
    : page
}
createRoot(document.getElementById('root')!).render(<Host />)
