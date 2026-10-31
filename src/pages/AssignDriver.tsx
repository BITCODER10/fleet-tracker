import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { todayISO } from '../lib/dates'
import Toast from '../components/Toast'
import { useLang } from '../lib/i18n'

export default function AssignDriver() {
  const nav = useNavigate()
  const { t } = useLang()

  const vehicles = useLiveQuery(() => db.vehicles.filter(v => v.active).toArray())
  const drivers = useLiveQuery(() => db.drivers.filter(d => d.active).toArray())

  const [vehicleId, setVehicleId] = useState('')
  const [driverId, setDriverId] = useState('')
  const [effectiveDate, setEffectiveDate] = useState(todayISO())
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!vehicleId) { setToast('Select a vehicle'); return }
    if (!driverId) { setToast('Select a driver'); return }

    setSaving(true)
    const vId = Number(vehicleId)
    const dId = Number(driverId)

    await db.transaction('rw', [db.assignments], async () => {
      // Auto-close any open assignment for this vehicle
      const openVehicleAssign = await db.assignments
        .where('vehicleId').equals(vId)
        .filter(a => !a.to)
        .first()
      if (openVehicleAssign) {
        await db.assignments.update(openVehicleAssign.id!, { to: effectiveDate })
      }

      // Auto-close any open assignment for this driver (one driver, one vehicle at a time)
      const openDriverAssign = await db.assignments
        .where('driverId').equals(dId)
        .filter(a => !a.to)
        .first()
      if (openDriverAssign) {
        await db.assignments.update(openDriverAssign.id!, { to: effectiveDate })
      }

      // Create new assignment
      await db.assignments.add({ vehicleId: vId, driverId: dId, from: effectiveDate })
    })

    setSaving(false)
    nav(`/fleet/vehicles/${vId}`, { replace: true })
  }

  return (
    <>
      <div className="nav-header">
        <button className="back-btn" onClick={() => nav(-1)}>‹ Back</button>
        <span style={{ fontWeight: 700, fontSize: 18 }}>{t('assignDriver_title')}</span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="form-group">
            <label className="form-label" htmlFor="assign-vehicle">{t('vehicle')}</label>
            <select id="assign-vehicle" className="form-input" value={vehicleId} onChange={e => setVehicleId(e.target.value)} required>
              <option value="">{t('selectVehicle')}</option>
              {(vehicles ?? []).map(v => (
                <option key={v.id} value={v.id}>{v.name} – {v.regNumber}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="assign-driver">{t('driver')} *</label>
            <select id="assign-driver" className="form-input" value={driverId} onChange={e => setDriverId(e.target.value)} required>
              <option value="">{t('selectDriver')}</option>
              {(drivers ?? []).map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="assign-date">{t('effectiveDate')}</label>
            <input id="assign-date" type="date" className="form-input" value={effectiveDate} onChange={e => setEffectiveDate(e.target.value)} required />
          </div>

          <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
            {t('assignNote')}
          </p>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={saving}>
            {saving ? t('saving') : t('assignDriver_title')}
          </button>
        </div>
      </form>

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </>
  )
}
