import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_")
  const ocrApiBaseUrl = (env.VITE_OCR_API_BASE_URL || "http://127.0.0.1:8001")
    .replace(/\/+$/, "")

  return {
    plugins: [
      react(),
      tailwindcss(),
    ],
    server: {
      proxy: {
        "/api": {
          target: ocrApiBaseUrl,
          changeOrigin: true,
        },
      },
    },
  }
})
