import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Host modules come from the dashboard import map, so they stay external.
const HOST_MODULES = ['react', 'react-dom', 'react/jsx-runtime', '@kirocrew/app-sdk', '@kirocrew/app-sdk/ui']

export default defineConfig({
  plugins: [react()],
  build: {
    lib: { entry: 'src/index.tsx', formats: ['es'], fileName: () => 'index.mjs' },
    outDir: 'dist',
    emptyOutDir: true,
    minify: false, // committed bundle stays reviewable
    rollupOptions: { external: HOST_MODULES },
  },
})
