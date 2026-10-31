import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import App from './App.tsx'
import { LangProvider } from './lib/i18n'

// vite-plugin-pwa virtual module — registers the service worker
// and exposes callbacks for update events
import { registerSW } from 'virtual:pwa-register'

// On new SW activation, reload immediately (autoUpdate mode)
registerSW({
  onOfflineReady() {
    console.log('[PWA] App ready to work offline')
  },
})

// ── Theme initialisation ──────────────────────────────────────────────────────
// Read stored preference ('system' | 'light' | 'dark'), resolve to actual theme,
// and set data-theme on <html>. Also keep in sync when system preference changes.
function resolveTheme(pref: string): 'light' | 'dark' {
  if (pref === 'dark') return 'dark'
  if (pref === 'light') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme() {
  const pref = localStorage.getItem('theme') ?? 'system'
  document.documentElement.setAttribute('data-theme', resolveTheme(pref))
}

applyTheme()

// When the OS toggles while the user has chosen 'system', update the attribute.
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if ((localStorage.getItem('theme') ?? 'system') === 'system') {
    applyTheme()
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LangProvider>
      <App />
    </LangProvider>
  </StrictMode>,
)
