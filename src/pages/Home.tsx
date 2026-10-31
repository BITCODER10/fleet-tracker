import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { currentYearMonth, daysUntil, todayISO, dayOfMonthLabel } from '../lib/dates'
import { formatINR } from '../lib/money'
import { getMonthSummary, getVehicleMonthSummaries } from '../lib/reports'
import { daysSinceBackup } from '../lib/backup'
import MonthPicker from '../components/MonthPicker'
import { useLang } from '../lib/i18n'

export default function Home() {
  const nav = useNavigate()
  const { t, appName } = useLang()
  const { year: cy, month: cm } = currentYearMonth()
  const [year, setYear] = useState(cy)
  const [month, setMonth] = useState(cm)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const dismiss = useCallback((key: string) => setDismissed(prev => new Set([...prev, key])), [])

  const summary = useLiveQuery(() => getMonthSummary(year, month), [year, month])
  const vehicleSummaries = useLiveQuery(() => getVehicleMonthSummaries(year, month), [year, month])
  const vehicles = useLiveQuery(() => db.vehicles.toArray())

  const backupAge = daysSinceBackup()

  // EMI alerts: due within 5 days
  const today = todayISO()
  const [, , todayDay] = today.split('-').map(Number)

  const emiAlerts = vehicles?.filter(v => {
    if (!v.active || !v.emiDueDay) return false
    const diff = v.emiDueDay - todayDay
    return diff >= 0 && diff <= 5
  }) ?? []

  const insuranceAlerts = vehicles?.filter(v => {
    if (!v.active || !v.insuranceExpiry) return false
    return daysUntil(v.insuranceExpiry) <= 30
  }) ?? []

  const pucAlerts = vehicles?.filter(v => {
    if (!v.active || !v.pucExpiry) return false
    return daysUntil(v.pucExpiry) <= 30
  }) ?? []

  const vehicleMap = Object.fromEntries(vehicles?.map(v => [v.id, v]) ?? [])

  return (
    <>
      <div className="page-header">
        <span className="page-title">{appName}</span>
      </div>

      <MonthPicker year={year} month={month} onChange={(y, m) => { setYear(y); setMonth(m) }} />

      {/* Alerts — each has an X to dismiss for the session */}
      {(backupAge === null || backupAge >= 7) && !dismissed.has('backup') && (
        <div className="alert alert-warning">
          <span>⚠️</span>
          <span style={{ flex: 1 }}>
            {backupAge === null ? t('noBackupYet') : t('backupOld', { n: backupAge })}
          </span>
          <button className="alert-dismiss" onClick={() => dismiss('backup')} aria-label="Dismiss">✕</button>
        </div>
      )}
      {emiAlerts.map(v => {
        const key = `emi-${v.id}`
        if (dismissed.has(key)) return null
        return (
          <div key={key} className="alert alert-warning">
            <span>💳</span>
            <span style={{ flex: 1 }}>{t('emiDue', { name: v.name, day: dayOfMonthLabel(v.emiDueDay!), amount: formatINR(v.emiAmount!) })}</span>
            <button className="alert-dismiss" onClick={() => dismiss(key)} aria-label="Dismiss">✕</button>
          </div>
        )
      })}
      {insuranceAlerts.map(v => {
        const key = `ins-${v.id}`
        if (dismissed.has(key)) return null
        const days = daysUntil(v.insuranceExpiry!)
        return (
          <div key={key} className="alert alert-warning">
            <span>📋</span>
            <span style={{ flex: 1 }}>
              {days < 0 ? t('insuranceExpired', { name: v.name }) : t('insuranceExpires', { name: v.name, n: days })}
            </span>
            <button className="alert-dismiss" onClick={() => dismiss(key)} aria-label="Dismiss">✕</button>
          </div>
        )
      })}
      {pucAlerts.map(v => {
        const key = `puc-${v.id}`
        if (dismissed.has(key)) return null
        const days = daysUntil(v.pucExpiry!)
        return (
          <div key={key} className="alert alert-warning">
            <span>🔍</span>
            <span style={{ flex: 1 }}>
              {days < 0 ? `PUC for ${v.name} has expired` : `PUC for ${v.name} expires in ${days} day(s)`}
            </span>
            <button className="alert-dismiss" onClick={() => dismiss(key)} aria-label="Dismiss">✕</button>
          </div>
        )
      })}

      {/* Summary cards */}
      {summary ? (
        <>
          <div className="card-grid-2">
            <div className="stat-card">
              <p className="stat-label">{t('income')}</p>
              <p className="stat-value positive">{formatINR(summary.income)}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">{t('expenses_label')}</p>
              <p className="stat-value negative">{formatINR(summary.expenseTotal)}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">{t('netProfit')}</p>
              <p className={`stat-value ${summary.netProfit >= 0 ? 'positive' : 'negative'}`}>
                {formatINR(summary.netProfit)}
              </p>
            </div>
            <div className="stat-card">
              <p className="stat-label">{t('pending')}</p>
              <p className="stat-value" style={{ color: summary.pending > 0 ? '#d97706' : undefined }}>
                {formatINR(summary.pending)}
              </p>
            </div>
          </div>

          {/* Per-vehicle breakdown */}
          {vehicleSummaries && vehicleSummaries.length > 0 && (
            <div className="card">
              <p className="section-title" style={{ marginTop: 0 }}>{t('byVehicle')}</p>
              {vehicleSummaries.map(vs => {
                const v = vehicleMap[vs.vehicleId]
                if (!v) return null
                return (
                  <div key={vs.vehicleId} className="list-item" onClick={() => nav(`/fleet/vehicles/${vs.vehicleId}`)} style={{ cursor: 'pointer' }}>
                    <div className="list-item-left">
                      <p className="list-item-title">{v.name}</p>
                      <p className="list-item-sub">{v.regNumber}</p>
                    </div>
                    <div className="list-item-right">
                      <p className={`list-item-amount ${vs.profit >= 0 ? 'text-success' : 'text-danger'}`}>
                        {formatINR(vs.profit)}
                      </p>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{t('profit')}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </>
      ) : (
        <div className="card"><p style={{ color: 'var(--text-secondary)', textAlign: 'center' }}>Loading…</p></div>
      )}

      {/* Quick actions */}
      <div className="quick-actions">
        <button className="btn btn-primary btn-lg btn-full" onClick={() => nav('/trips/new')}>
          {t('addTrip')}
        </button>
      </div>
    </>
  )
}
