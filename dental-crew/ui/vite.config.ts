import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Host modules come from the dashboard import map, so they stay external.
const HOST_MODULES = ['react', 'react-dom', 'react/jsx-runtime', '@kirocrew/app-sdk', '@kirocrew/app-sdk/ui']

// Two self-contained entries (spec review 13): `vite build` makes dist/index.mjs (the page),
// `vite build --mode panel` adds dist/panel.mjs (the "Patient" chat panel tab). Separate builds keep
// each file free of shared chunks, so the host loads one file per surface.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    lib: mode === 'panel'
      ? { entry: { panel: 'src/panel.tsx' }, formats: ['es'], fileName: (_f, name) => `${name}.mjs` }
      : { entry: { index: 'src/index.tsx' }, formats: ['es'], fileName: (_f, name) => `${name}.mjs` },
    outDir: 'dist',
    emptyOutDir: mode !== 'panel',
    minify: false, // committed bundle stays reviewable
    rollupOptions: { external: HOST_MODULES },
  },
}))
