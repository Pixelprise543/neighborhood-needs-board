import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Neighborhood Needs',
        short_name: 'Needs',
        theme_color: '#059669',
        background_color: '#f7faf8',
        display: 'standalone',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        runtimeCaching: [
          { urlPattern: /^https:\/\/api\.groq\.com\/.*/, handler: 'NetworkOnly' },
          { urlPattern: /^https:\/\/.*\.supabase\.co\/.*/, handler: 'NetworkOnly' },
          { urlPattern: /^https:\/\/nominatim\.openstreetmap\.org\/.*/, handler: 'StaleWhileRevalidate' },
        ],
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'src'),
    },
  },
  server: { port: 5173 },
})
