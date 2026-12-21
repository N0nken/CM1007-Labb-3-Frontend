import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    allowedHosts: [
      'cm1007-labb3-frontend.app.cloud.cbh.kth.se'
    ]
  },
})
