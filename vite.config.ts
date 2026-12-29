import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // The whole course works offline, recordings included.
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3,txt}'], navigateFallbackDenylist: [/licenses\.txt$/] },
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
