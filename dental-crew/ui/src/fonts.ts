// Atkinson Hyperlegible Next (text) and Mono (numbers, tooth labels, IDs): SIL OFL 1.1, see fonts/OFL.txt.
// Latin subset, variable weight 200-800. Inlined as data URLs (the dashboard CSP allows font-src data:), so the
// page needs no font request and works offline.
import next from './fonts/atkinson-hyperlegible-next-latin-wght.woff2?inline'
import mono from './fonts/atkinson-hyperlegible-mono-latin-wght.woff2?inline'

export const FONT_CSS = `
@font-face{font-family:"Atkinson Hyperlegible Next";src:url(${next}) format("woff2");font-weight:200 800;font-style:normal;font-display:swap}
@font-face{font-family:"Atkinson Hyperlegible Mono";src:url(${mono}) format("woff2");font-weight:200 800;font-style:normal;font-display:swap}
`
