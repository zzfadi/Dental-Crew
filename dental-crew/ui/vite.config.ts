import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

// Host modules come from the dashboard import map, so they stay external.
const HOST_MODULES = ['react', 'react-dom', 'react/jsx-runtime', '@kirocrew/app-sdk', '@kirocrew/app-sdk/ui']

// One self-contained entry: `vite build` makes dist/index.mjs (the page). 0.4 has no chat panel tab.
export default defineConfig({
  plugins: [react()],
  // The shipped page holds no test data: the mock (which loads test-data/practice/) is swapped for a stub.
  resolve: { alias: [{ find: /^\.\/mock$/, replacement: fileURLToPath(new URL('./src/mock-off.ts', import.meta.url)) }] },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    lib: { entry: { index: 'src/index.tsx' }, formats: ['es'], fileName: (_f, name) => `${name}.mjs` },
    outDir: 'dist',
    emptyOutDir: true,
    minify: false, // committed bundle stays reviewable
    rollupOptions: { external: HOST_MODULES },
  },
})
