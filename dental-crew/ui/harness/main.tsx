// Screenshot harness only: mounts the page (or the panel with ?panel=1) with the shims.
import { createRoot } from 'react-dom/client'
import DentalPage from '../src/index'
import PatientPanel from '../src/panel'
const q = new URLSearchParams(window.location.search)
if (q.get('theme') === 'dark') document.documentElement.classList.add('dark')
createRoot(document.getElementById('root')!).render(q.get('panel') ? <PatientPanel /> : <DentalPage />)
