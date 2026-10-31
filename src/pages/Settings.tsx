import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { db } from '../db'
import { seedSampleData } from '../lib/seed'
import ConfirmDialog from '../components/ConfirmDialog'
import Toast from '../components/Toast'
import { useLang } from '../lib/i18n'
import type { Lang } from '../lib/i18n'

const APP_VERSION = '1.0.0'
const IS_DEV = import.meta.env.DEV

type ThemePref = 'system' | 'light' | 'dark'

function getThemePref(): ThemePref {
  const v = localStorage.getItem('theme')
  if (v === 'light' || v === 'dark' || v === 'system') return v
  return 'system'
}

function setThemePref(pref: ThemePref) {
  localStorage.setItem('theme', pref)
  // Resolve and apply
  let resolved: 'light' | 'dark'
  if (pref === 'dark') resolved = 'dark'
  else if (pref === 'light') resolved = 'light'
  else resolved = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  document.documentElement.setAttribute('data-theme', resolved)
}

export default function Settings() {
  const nav = useNavigate()
  const { t, lang, setLang, appName, setAppName } = useLang()
  const [appNameInput, setAppNameInput] = useState(appName)
  const [toast, setToast] = useState('')
  const [showWipe, setShowWipe] = useState(false)
  const [showWipe2, setShowWipe2] = useState(false) // double-confirm
  const [themePref, setThemeState] = useState<ThemePref>(getThemePref)

  async function handleWipeAll() {
    await db.transaction('rw', [db.vehicles, db.drivers, db.assignments, db.trips, db.expenses, db.payments], async () => {
      await db.vehicles.clear()
      await db.drivers.clear()
      await db.assignments.clear()
      await db.trips.clear()
      await db.expenses.clear()
      await db.payments.clear()
    })
    localStorage.removeItem('lastBackup')
    setShowWipe2(false)
    setToast(t('dataWiped'))
  }

  async function handleSeed() {
    try {
      await seedSampleData()
      setToast(t('sampleAdded'))
    } catch (err) {
      setToast('Seed failed: ' + (err instanceof Error ? err.message : ''))
    }
  }

  function handleThemeChange(pref: ThemePref) {
    setThemePref(pref)
    setThemeState(pref)
  }

  function handleLangChange(l: Lang) {
    setLang(l)
  }

  const segBtnStyle = (active: boolean): React.CSSProperties => ({
    flex: 1,
    padding: '8px 12px',
    border: 'none',
    borderRadius: 8,
    background: active ? 'var(--primary)' : 'transparent',
    color: active ? '#fff' : 'var(--text-secondary)',
    fontSize: 14,
    fontWeight: 600,
    cursor: 'pointer',
    minHeight: 36,
    WebkitTapHighlightColor: 'transparent',
  })

  return (
    <>
      <div className="nav-header">
        <button className="back-btn" onClick={() => nav('/more')}>‹ {t('more')}</button>
        <span style={{ fontWeight: 700, fontSize: 18 }}>{t('settings')}</span>
      </div>

      {/* App Info */}
      <div className="settings-section">
        <p className="settings-section-title">{t('appSection')}</p>
        <div className="card" style={{ padding: '0 16px' }}>
          {/* App Name row */}
          <div className="settings-item" style={{ cursor: 'default', flexDirection: 'column', alignItems: 'flex-start', gap: 8 }}>
            <p className="settings-item-title">App Name</p>
            <div style={{ display: 'flex', gap: 8, width: '100%' }}>
              <input
                type="text"
                className="form-input"
                style={{ flex: 1, margin: 0 }}
                value={appNameInput}
                onChange={e => setAppNameInput(e.target.value)}
                onBlur={() => { if (appNameInput.trim()) setAppName(appNameInput.trim()) }}
                placeholder="Enter app name"
                maxLength={50}
              />
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const name = appNameInput.trim()
                  if (name) { setAppName(name); setToast('App name updated') }
                }}
              >
                Save
              </button>
            </div>
          </div>

          {/* Language row */}
          <div className="settings-item" style={{ cursor: 'default' }}>
            <p className="settings-item-title">{t('language')}</p>
            <div style={{ display: 'flex', background: 'var(--border)', borderRadius: 10, padding: 2 }}>
              <button style={segBtnStyle(lang === 'en')} onClick={() => handleLangChange('en')}>
                English
              </button>
              <button style={segBtnStyle(lang === 'mr')} onClick={() => handleLangChange('mr')}>
                मराठी
              </button>
            </div>
          </div>

          {/* Theme row */}
          <div className="settings-item" style={{ cursor: 'default' }}>
            <p className="settings-item-title">{t('theme')}</p>
            <div style={{ display: 'flex', background: 'var(--border)', borderRadius: 10, padding: 2 }}>
              <button style={segBtnStyle(themePref === 'system')} onClick={() => handleThemeChange('system')}>
                {t('themeSystem')}
              </button>
              <button style={segBtnStyle(themePref === 'light')} onClick={() => handleThemeChange('light')}>
                {t('themeLight')}
              </button>
              <button style={segBtnStyle(themePref === 'dark')} onClick={() => handleThemeChange('dark')}>
                {t('themeDark')}
              </button>
            </div>
          </div>

          {/* Version row */}
          <div className="settings-item" style={{ cursor: 'default' }}>
            <p className="settings-item-title">{t('version')}</p>
            <p className="text-secondary">{APP_VERSION}</p>
          </div>
        </div>
      </div>

      {/* Dev tools */}
      {IS_DEV && (
        <div className="settings-section">
          <p className="settings-section-title">{t('developerSection')}</p>
          <div className="card" style={{ padding: '0 16px' }}>
            <div className="settings-item" onClick={handleSeed}>
              <p className="settings-item-title">{t('addSampleData')}</p>
            </div>
          </div>
        </div>
      )}

      {/* Danger Zone */}
      <div className="settings-section">
        <p className="settings-section-title">{t('dangerZone')}</p>
        <div className="danger-section">
          <div className="settings-item" onClick={() => setShowWipe(true)}>
            <p className="settings-item-title" style={{ color: 'var(--danger)' }}>{t('wipeAllData')}</p>
          </div>
        </div>
      </div>

      {/* First wipe confirm */}
      {showWipe && (
        <ConfirmDialog
          title={t('wipeAll_confirm')}
          message={t('wipeAll_msg')}
          confirmLabel={t('wipeAll_btn')}
          confirmDanger
          onConfirm={() => { setShowWipe(false); setShowWipe2(true) }}
          onCancel={() => setShowWipe(false)}
        />
      )}

      {/* Second wipe confirm */}
      {showWipe2 && (
        <ConfirmDialog
          title={t('wipeAll_confirm2')}
          message={t('wipeAll_msg2')}
          confirmLabel={t('wipeAll_btn2')}
          confirmDanger
          onConfirm={handleWipeAll}
          onCancel={() => setShowWipe2(false)}
        />
      )}

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </>
  )
}
