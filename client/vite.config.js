import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 开发环境用根路径，生产环境用 /cryptomall/
const base = process.env.NODE_ENV === 'production' ? '/cryptomall/' : '/'

export default defineConfig({
  plugins: [react()],
  base,
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true
      },
      '/uploads': {
        target: 'http://localhost:3001',
        changeOrigin: true
      }
    }
  }
})
