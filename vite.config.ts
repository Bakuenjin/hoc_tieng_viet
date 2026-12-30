import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // A new version waits until lib/fresh.ts lets it take over.
      registerType: 'prompt',
      injectRegister: false,
      // The app itself is stored at once. The recordings of a chapter follow when it is opened, see lib/offline.ts, and stay for good.
      workbox: {
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,txt}'],
        navigateFallbackDenylist: [/licenses\.txt$/],
        maximumFileSizeToCacheInBytes: 6_000_000,
        runtimeCaching: [{ urlPattern: /\/audio\/[0-9a-f]+\.mp3/, handler: 'CacheFirst', options: { cacheName: 'recordings', rangeRequests: true, cacheableResponse: { statuses: [200] } } }],
      },
      manifest: {
        name: 'Học tiếng Việt',
        short_name: 'Tiếng Việt',
        description: 'Northern Vietnamese: words, grammar, tones and texts that build on each other.',
        lang: 'en',
        display: 'standalone',
        start_url: '.',
        background_color: '#FEFEFF',
        theme_color: '#2B1B5E',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
