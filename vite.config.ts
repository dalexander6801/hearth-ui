/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// hearth-services runs separately; proxying keeps the browser on one origin in development, so
// the SignalR WebSocket and the REST calls need no CORS.
const apiTarget = process.env.HEARTH_API_URL ?? 'http://localhost:5210'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5177,
    strictPort: true,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
      '/hub': { target: apiTarget, changeOrigin: true, ws: true },
    },
  },
  test: {
    environment: 'node',
  },
})
