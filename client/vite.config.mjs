import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: { outDir: 'build' },
  server: { port: 3000, proxy: { '/getBookInfo': 'http://localhost:3001', '/books': 'http://localhost:3001' } },
  test: { environment: 'jsdom', globals: true },
})
