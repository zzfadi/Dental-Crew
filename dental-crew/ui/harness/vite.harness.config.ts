// Screenshot harness build (not shipped): `npx vite build --config harness/vite.harness.config.ts`.
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
const here = (p: string) => fileURLToPath(new URL(p, import.meta.url))
export default defineConfig({
  root: here('.'),
  base: './',
  plugins: [react()],
  resolve: { alias: [{ find: '@kirocrew/app-sdk/ui', replacement: here('./ui-shim.tsx') }, { find: '@kirocrew/app-sdk', replacement: here('./sdk-shim.tsx') }] },
  build: { outDir: process.env.HARNESS_OUT ?? '/tmp/v04-ui-harness', emptyOutDir: true },
})
