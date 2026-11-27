
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/recommend': 'http://127.0.0.1:5000',
      '/health': 'http://127.0.0.1:5000',
      '/signup': 'http://127.0.0.1:5000',
      '/login': 'http://127.0.0.1:5000',
      '/register': 'http://127.0.0.1:5000',
    },
  },
})
