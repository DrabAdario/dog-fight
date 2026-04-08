import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub project Pages: set VITE_BASE="/<repo>/" when building (see `.github/workflows/pages.yml`).
const base = process.env.VITE_BASE ?? '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react()],
  server: {
    proxy: {
      '/dog-api': {
        target: 'https://dog.ceo',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/dog-api/, ''),
      },
    },
  },
})
