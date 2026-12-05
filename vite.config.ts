import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.svg', 'offline.html'],
      manifest: {
        name: 'SpendSync',
        short_name: 'SpendSync',
        description: 'Private, offline-ready personal finance tracking synchronized with your Google Sheet.',
        theme_color: '#2563eb',
        background_color: '#f8fafc',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        orientation: 'portrait-primary',
        icons: [
          { src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
        shortcuts: [
          { name: 'Add expense', short_name: 'Expense', url: '/transactions/new?type=expense', icons: [{ src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
          { name: 'Add income', short_name: 'Income', url: '/transactions/new?type=income', icons: [{ src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
          { name: 'View transactions', short_name: 'Transactions', url: '/transactions', icons: [{ src: '/icons/icon.svg', sizes: 'any', type: 'image/svg+xml' }] },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
        // OAuth returns through a full-page navigation. Always load a fresh app
        // shell there so an older service worker cannot request removed chunks.
        navigateFallbackDenylist: [/^\/api(?:\/|$)/, /^\/auth\/complete(?:\/|$)/],
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        runtimeCaching: [],
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  server: { port: 5173 },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/[\\/]node_modules[\\/](react|react-dom|react-router|react-router-dom)[\\/]/.test(id)) return 'react-vendor'
          if (id.includes('node_modules/motion') || id.includes('node_modules/framer-motion')) return 'motion-vendor'
          if (id.includes('node_modules/lucide-react')) return 'icons-vendor'
          if (/[\\/]node_modules[\\/](dexie|dexie-react-hooks|zustand|@tanstack)[\\/]/.test(id)) return 'data-vendor'
          if (/[\\/]node_modules[\\/](zod|react-hook-form|@hookform)[\\/]/.test(id)) return 'forms-vendor'
          return undefined
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    exclude: ['e2e/**'],
  },
})
