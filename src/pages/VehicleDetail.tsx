import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { formatDisplayDate, currentYearMonth, monthStart, monthEnd } from '../lib/dates'
import { formatINR } from '../lib/money'
import { useLang } from '../lib/i18n'
import ConfirmDialog from '../components/ConfirmDialog'

export default function VehicleDetail() {
  const nav = useNavigate()
  const { id } = useParams()
  const vehicleId = Number(id)
  const { t } = useLang()

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const vehicle = useLiveQuery(() => db.vehicles.get(vehicleId), [vehicleId])
  const assignments = useLiveQuery(() =>
    db.assignments.where('vehicleId').equals(vehicleId).toArray()
      .then(as => as.sort((a, b) => b.from.localeCompare(a.from))),
    [vehicleId]
  )
  const drivers = useLiveQuery(() => db.drivers.toArray())

  // Check whether any records exist — enables hard delete when false
  const hasRecords = useLiveQuery(async () => {
    const [trips, expenses, assignments] = await Promise.all([
      db.trips.where('vehicleId').equals(vehicleId).count(),
      db.expenses.where('vehicleId').equals(vehicleId).count(),
      db.assignments.where('vehicleId').equals(vehicleId).count(),
    ])
    return trips > 0 || expenses > 0 || assignments > 0
  }, [vehicleId])

  const { year: cy, month: cm } = currentYearMonth()
  const [numMonths] = useState(6)

  // Last N months of profit summary
  const profitRows = useLiveQuery(async () => {
    const rows: { label: string; income: number; expenses: number }[] = []
    let y = cy, m = cm
    for (let i = 0; i < numMonths; i++) {
      const start = monthStart(y, m)
      const end = monthEnd(y, m)
      const [trips, expenses] = await Promise.all([
        db.trips.where('date').between(start, end, true, true)
          .filter(t => t.vehicleId === vehicleId).toArray(),
        db.expenses.where('date').between(start, end, true, true)
          .filter(e => e.vehicleId === vehicleId).toArray(),
      ])
      const income = trips.reduce((s, t) => s + t.income, 0)
      const exp = expenses.reduce((s, e) => s + e.amount, 0)
      const d = new Date(y, m - 1, 1)
      rows.unshift({ label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }), income, expenses: exp })
      if (m === 1) { y--; m = 12 } else m--
    }
    return rows
  }, [vehicleId, numMonths])

  async function handleHardDelete() {
    await db.vehicles.delete(vehicleId)
    nav('/fleet', { replace: true })
  }

  if (!vehicle) return <div className="empty"><p className="empty-sub">Loading…</p></div>

  const driverMap = Object.fromEntries(drivers?.map(d => [d.id, d]) ?? [])
  const currentAssignment = assignments?.find(a => !a.to)
  const currentDriver = currentAssignment ? driverMap[currentAssignment.driverId] : null

  return (
    <>
      <div className="nav-header">
        <button className="back-btn" onClick={() => nav('/fleet')}>‹ {t('fleet')}</button>
        <button className="btn btn-ghost btn-sm" onClick={() => nav(`/fleet/vehicles/${vehicleId}/edit`)}>Edit</button>
      </div>

      <div className="card">
        <p style={{ fontSize: 22, fontWeight: 800 }}>{vehicle.type === 'truck' ? '🚛' : '🚗'} {vehicle.name}</p>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 12 }}>{vehicle.regNumber}</p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div>
            <p className="stat-label">{t('currentDriver')}</p>
            <p style={{ fontWeight: 600 }}>{currentDriver?.name ?? t('unassigned')}</p>
          </div>
          {vehicle.emiAmount && (
            <div>
              <p className="stat-label">{t('monthlyEMI')}</p>
              <p style={{ fontWeight: 600 }}>{formatINR(vehicle.emiAmount)} · {vehicle.emiDueDay}th</p>
            </div>
          )}
          {vehicle.insuranceExpiry && (
            <div>
              <p className="stat-label">{t('insuranceExpiry')}</p>
              <p style={{ fontWeight: 600 }}>{formatDisplayDate(vehicle.insuranceExpiry)}</p>
            </div>
          )}
          {vehicle.pucExpiry && (
            <div>
              <p className="stat-label">PUC Expiry</p>
              <p style={{ fontWeight: 600 }}>{formatDisplayDate(vehicle.pucExpiry)}</p>
            </div>
          )}
        </div>

        {vehicle.notes && <p style={{ marginTop: 12, fontSize: 14, color: 'var(--text-secondary)' }}>{vehicle.notes}</p>}
      </div>

      {/* Month-wise profit */}
      <p className="section-title">{t('monthlyPerformance')}</p>
      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap" style={{ padding: '0 16px' }}>
          <table>
            <thead>
              <tr>
                <th>{t('month')}</th>
                <th className="td-right">{t('income')}</th>
                <th className="td-right">{t('expenses_label')}</th>
                <th className="td-right">{t('profit')}</th>
              </tr>
            </thead>
            <tbody>
              {(profitRows ?? []).map(row => {
                const profit = row.income - row.expenses
                return (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td className="td-right text-success">{formatINR(row.income)}</td>
                    <td className="td-right text-danger">{formatINR(row.expenses)}</td>
                    <td className={`td-right ${profit >= 0 ? 'text-success' : 'text-danger'}`}>{formatINR(profit)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Assignment history */}
      <p className="section-title">{t('assignmentHistory')}</p>
      <div className="card" style={{ padding: '0 16px' }}>
        {(assignments ?? []).length === 0 ? (
          <p style={{ padding: 16, color: 'var(--text-secondary)', textAlign: 'center' }}>{t('noAssignments')}</p>
        ) : (assignments ?? []).map(a => {
          const driver = driverMap[a.driverId]
          return (
            <div key={a.id} className="list-item">
              <div className="list-item-left">
                <p className="list-item-title">{driver?.name ?? 'Unknown driver'}</p>
                <p className="list-item-sub">{formatDisplayDate(a.from)} – {a.to ? formatDisplayDate(a.to) : t('present')}</p>
              </div>
              {!a.to && <span className="badge badge-paid">Current</span>}
            </div>
          )
        })}
      </div>

      <div style={{ marginTop: 12 }}>
        <button className="btn btn-secondary btn-full" onClick={() => nav('/fleet/assign')}>
          {t('changeDriverAssignment')}
        </button>
      </div>

      {/* Hard delete — only when vehicle has zero records */}
      {hasRecords === false && (
        <div style={{ marginTop: 24 }}>
          <button
            className="btn btn-ghost"
            style={{ color: 'var(--danger)', fontSize: 14 }}
            onClick={() => setShowDeleteConfirm(true)}
          >
            Delete Vehicle Permanently
          </button>
        </div>
      )}

      {showDeleteConfirm && (
        <ConfirmDialog
          title="Delete Vehicle?"
          message={`"${vehicle.name}" has no trips or expenses. This will permanently remove it from the app.`}
          confirmLabel="Delete"
          confirmDanger
          onConfirm={handleHardDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </>
  )
}
