import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Host modules come from the dashboard import map, so they stay external.
const HOST_MODULES = ['react', 'react-dom', 'react/jsx-runtime', '@kirocrew/app-sdk', '@kirocrew/app-sdk/ui']

// One self-contained entry: `vite build` makes dist/index.mjs (the page). 0.4 has no chat panel tab.
export default defineConfig({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    lib: { entry: { index: 'src/index.tsx' }, formats: ['es'], fileName: (_f, name) => `${name}.mjs` },
    outDir: 'dist',
    emptyOutDir: true,
    minify: false, // committed bundle stays reviewable
    rollupOptions: { external: HOST_MODULES },
  },
})
