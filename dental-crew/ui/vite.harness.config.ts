// Screenshot harness build (not shipped): `npx vite build --config vite.harness.config.ts` (from dental-crew/ui).
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
// 0.4.5: the harness lives in dental-dev/ui-harness so install does not copy it; react resolves from this ui/.
const harness = (p: string) => here(`../../dental-dev/ui-harness/${p}`)
export default defineConfig({
  root: harness('.'),
  base: './',
  plugins: [react()],
  resolve: { alias: [{ find: /^(react|react-dom)(\/.*)?$/, replacement: here('./node_modules/') + '$1$2' }, { find: '@kirocrew/app-sdk/ui', replacement: harness('ui-shim.tsx') }, { find: '@kirocrew/app-sdk', replacement: harness('sdk-shim.tsx') }] },
  build: { outDir: process.env.HARNESS_OUT ?? '/tmp/v04-ui-harness', emptyOutDir: true },
})
