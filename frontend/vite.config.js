import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// In development the React app runs on :5173 and forwards /api calls to the Spring Boot backend
// (port 8081 by default, or NEXTIN_API=http://localhost:PORT), so the browser sees one origin and no CORS
// setup is needed.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': process.env.NEXTIN_API ?? 'http://localhost:8081',
    },
  },
})
