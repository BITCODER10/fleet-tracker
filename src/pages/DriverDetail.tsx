import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { formatDisplayDate } from '../lib/dates'
import { formatINR } from '../lib/money'
import { useLang } from '../lib/i18n'
import ConfirmDialog from '../components/ConfirmDialog'

export default function DriverDetail() {
  const nav = useNavigate()
  const { id } = useParams()
  const driverId = Number(id)
  const { t } = useLang()
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const driver = useLiveQuery(() => db.drivers.get(driverId), [driverId])
  const assignments = useLiveQuery(() =>
    db.assignments.where('driverId').equals(driverId).toArray()
      .then(as => as.sort((a, b) => b.from.localeCompare(a.from))),
    [driverId]
  )
  const vehicles = useLiveQuery(() => db.vehicles.toArray())

  // Check whether any records exist — enables hard delete when false
  const hasRecords = useLiveQuery(async () => {
    const [trips, assignments] = await Promise.all([
      db.trips.where('driverId').equals(driverId).count(),
      db.assignments.where('driverId').equals(driverId).count(),
    ])
    return trips > 0 || assignments > 0
  }, [driverId])

  async function handleHardDelete() {
    await db.drivers.delete(driverId)
    nav('/fleet', { replace: true })
  }

  if (!driver) return <div className="empty"><p className="empty-sub">Loading…</p></div>

  const vehicleMap = Object.fromEntries(vehicles?.map(v => [v.id, v]) ?? [])
  const currentAssignment = assignments?.find(a => !a.to)
  const currentVehicle = currentAssignment ? vehicleMap[currentAssignment.vehicleId] : null

  return (
    <>
      <div className="nav-header">
        <button className="back-btn" onClick={() => nav('/fleet')}>‹ {t('fleet')}</button>
        <button className="btn btn-ghost btn-sm" onClick={() => nav(`/fleet/drivers/${driverId}/edit`)}>Edit</button>
      </div>

      <div className="card">
        <p style={{ fontSize: 22, fontWeight: 800 }}>👤 {driver.name}</p>
        {driver.phone && <p style={{ color: 'var(--text-secondary)', marginBottom: 8 }}>{driver.phone}</p>}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 8 }}>
          <div>
            <p className="stat-label">{t('currentVehicle')}</p>
            <p style={{ fontWeight: 600 }}>{currentVehicle?.name ?? t('unassigned')}</p>
          </div>
          {driver.monthlySalary && (
            <div>
              <p className="stat-label">{t('monthlySalary')}</p>
              <p style={{ fontWeight: 600 }}>{formatINR(driver.monthlySalary)}</p>
            </div>
          )}
        </div>
      </div>

      <p className="section-title">{t('assignmentHistory')}</p>
      <div className="card" style={{ padding: '0 16px' }}>
        {(assignments ?? []).length === 0 ? (
          <p style={{ padding: 16, color: 'var(--text-secondary)', textAlign: 'center' }}>{t('noAssignments')}</p>
        ) : (assignments ?? []).map(a => {
          const vehicle = vehicleMap[a.vehicleId]
          return (
            <div key={a.id} className="list-item">
              <div className="list-item-left">
                <p className="list-item-title">{vehicle?.name ?? 'Unknown vehicle'}</p>
                <p className="list-item-sub">{formatDisplayDate(a.from)} – {a.to ? formatDisplayDate(a.to) : t('present')}</p>
              </div>
              {!a.to && <span className="badge badge-paid">Current</span>}
            </div>
          )
        })}
      </div>

      <div style={{ marginTop: 12 }}>
        <button className="btn btn-secondary btn-full" onClick={() => nav('/fleet/assign')}>
          {t('changeAssignment')}
        </button>
      </div>

      {/* Hard delete — only when driver has zero records */}
      {hasRecords === false && (
        <div style={{ marginTop: 24 }}>
          <button
            className="btn btn-ghost"
            style={{ color: 'var(--danger)', fontSize: 14 }}
            onClick={() => setShowDeleteConfirm(true)}
          >
            Delete Driver Permanently
          </button>
        </div>
      )}

      {showDeleteConfirm && (
        <ConfirmDialog
          title="Delete Driver?"
          message={`"${driver.name}" has no trips or assignments. This will permanently remove them from the app.`}
          confirmLabel="Delete"
          confirmDanger
          onConfirm={handleHardDelete}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </>
  )
}
