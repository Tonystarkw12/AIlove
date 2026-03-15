import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: parseInt(process.env.PORT || '5175'),
    host: true,
    allowedHosts: [
      'loveai.201014.xyz',
      '192.168.0.14',
      'localhost',
    ],
  },
})