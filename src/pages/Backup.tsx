import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { exportBackup, parseBackup, importBackup, getLastBackupDate } from '../lib/backup'
import ConfirmDialog from '../components/ConfirmDialog'
import Toast from '../components/Toast'
import { useLang } from '../lib/i18n'

export default function Backup() {
  const nav = useNavigate()
  const { t } = useLang()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [toast, setToast] = useState('')
  const [exporting, setExporting] = useState(false)
  const [importing, setImporting] = useState(false)
  const [importSummary, setImportSummary] = useState<{
    data: ReturnType<typeof parseBackup>
    summary: string
  } | null>(null)

  const lastBackup = getLastBackupDate()
  const lastBackupLabel = lastBackup
    ? lastBackup.toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    : null

  async function handleExport() {
    setExporting(true)
    try {
      await exportBackup()
      setToast(t('exportedSuccess'))
    } catch (err) {
      setToast(t('exportFailed') + (err instanceof Error ? err.message : ''))
    } finally {
      setExporting(false)
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      try {
        const data = parseBackup(ev.target?.result as string)
        const summary = [
          `${data.vehicles.length} vehicles`,
          `${data.drivers.length} drivers`,
          `${data.trips.length} trips`,
          `${data.expenses.length} expenses`,
          `${data.payments.length} payments`,
        ].join(', ')
        setImportSummary({ data, summary })
      } catch (err) {
        setToast(t('invalidBackup') + (err instanceof Error ? err.message : ''))
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  async function handleImportConfirm() {
    if (!importSummary) return
    setImporting(true)
    try {
      await importBackup(importSummary.data)
      setImportSummary(null)
      setToast(t('restoredSuccess'))
    } catch (err) {
      setToast(t('restoreFailed') + (err instanceof Error ? err.message : ''))
    } finally {
      setImporting(false)
    }
  }

  return (
    <>
      <div className="nav-header">
        <button className="back-btn" onClick={() => nav('/more')}>‹ {t('more')}</button>
        <span style={{ fontWeight: 700, fontSize: 18 }}>Backup &amp; Restore</span>
      </div>

      {/* Export */}
      <div className="settings-section">
        <p className="settings-section-title">Export</p>
        <div className="card" style={{ padding: 16 }}>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.5 }}>
            Save a copy of all your data — trips, expenses, vehicles, drivers — as a JSON file.
            Share it to another device or save it to Files / Google Drive.
          </p>
          <button
            className="btn btn-primary btn-full"
            onClick={handleExport}
            disabled={exporting}
            style={{ fontSize: 16 }}
          >
            {exporting ? 'Exporting…' : 'Export Backup'}
          </button>
          {lastBackupLabel && (
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', textAlign: 'center', marginTop: 10 }}>
              Last backup: {lastBackupLabel}
            </p>
          )}
          {!lastBackupLabel && (
            <p style={{ fontSize: 12, color: 'var(--warning)', textAlign: 'center', marginTop: 10 }}>
              No backup made yet
            </p>
          )}
        </div>
      </div>

      {/* Import */}
      <div className="settings-section">
        <p className="settings-section-title">Restore</p>
        <div className="card" style={{ padding: 16 }}>
          <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16, lineHeight: 1.5 }}>
            Pick a <strong>fleet-backup-*.json</strong> file exported from this app.
            All current data will be replaced with the backup.
          </p>
          <button
            className="btn btn-secondary btn-full"
            onClick={() => fileInputRef.current?.click()}
            style={{ fontSize: 16 }}
          >
            Choose Backup File…
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={handleFileSelect}
          />
        </div>
      </div>

      {/* How it works */}
      <div className="settings-section">
        <p className="settings-section-title">How to transfer to another device</p>
        <div className="card" style={{ padding: 16 }}>
          <ol style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.9, margin: 0, paddingLeft: 20 }}>
            <li>Tap <strong>Export Backup</strong> on this device</li>
            <li>Share or save the JSON file (WhatsApp, AirDrop, email, Google Drive…)</li>
            <li>Open the app on the new device</li>
            <li>Go to More → Backup &amp; Restore</li>
            <li>Tap <strong>Choose Backup File</strong> and pick the JSON</li>
          </ol>
        </div>
      </div>

      {importSummary && (
        <ConfirmDialog
          title={t('restoreBackup_confirm')}
          message={t('restoreBackup_msg', { summary: importSummary.summary })}
          confirmLabel={importing ? t('restoring') : t('restore')}
          confirmDanger
          onConfirm={handleImportConfirm}
          onCancel={() => setImportSummary(null)}
        />
      )}

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </>
  )
}
