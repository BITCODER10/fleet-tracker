import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  const appName      = env.VITE_APP_NAME        || 'Fleet Tracker'
  const appShortName = env.VITE_APP_SHORT_NAME  || 'Fleet'
  const appDesc      = env.VITE_APP_DESCRIPTION || 'Trips, expenses and cash flow tracker'
  const basePath     = env.VITE_BASE_PATH       || '/'
  const themeColor   = env.VITE_THEME_COLOR     || '#1e40af'

  return {
    base: basePath,
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['apple-touch-icon.png'],
        manifest: {
          name: appName,
          short_name: appShortName,
          description: appDesc,
          display: 'standalone',
          orientation: 'portrait',
          start_url: basePath,
          scope: basePath,
          background_color: '#ffffff',
          theme_color: themeColor,
          icons: [
            { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: { cleanupOutdatedCaches: true, navigateFallback: 'index.html' },
      }),
    ],
  }
})
