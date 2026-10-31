import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { useLang } from '../lib/i18n'

export default function Fleet() {
  const nav = useNavigate()
  const { t } = useLang()
  const [tab, setTab] = useState<'vehicles' | 'drivers'>('vehicles')

  const vehicles = useLiveQuery(() => db.vehicles.toArray())
  const drivers = useLiveQuery(() => db.drivers.toArray())
  const assignments = useLiveQuery(() => db.assignments.toArray())

  // For each vehicle, find its current driver
  function currentDriverFor(vehicleId: number) {
    const a = assignments?.find(a => a.vehicleId === vehicleId && !a.to)
    if (!a) return null
    return drivers?.find(d => d.id === a.driverId) ?? null
  }

  // For each driver, find their current vehicle
  function currentVehicleFor(driverId: number) {
    const a = assignments?.find(a => a.driverId === driverId && !a.to)
    if (!a) return null
    return vehicles?.find(v => v.id === a.vehicleId) ?? null
  }

  const activeVehicles = (vehicles ?? []).filter(v => v.active)
  const activeDrivers = (drivers ?? []).filter(d => d.active)

  return (
    <>
      <div className="page-header">
        <span className="page-title">{t('fleet')}</span>
        <button className="btn btn-primary btn-sm" onClick={() => nav('/fleet/assign')}>
          {t('assignDriver_btn')}
        </button>
      </div>

      <div className="segment">
        <button className={`segment-btn ${tab === 'vehicles' ? 'active' : ''}`} onClick={() => setTab('vehicles')}>
          {t('vehicles_tab', { n: activeVehicles.length })}
        </button>
        <button className={`segment-btn ${tab === 'drivers' ? 'active' : ''}`} onClick={() => setTab('drivers')}>
          {t('drivers_tab', { n: activeDrivers.length })}
        </button>
      </div>

      {tab === 'vehicles' && (
        <>
          {activeVehicles.length === 0 ? (
            <div className="empty">
              <p className="empty-icon">🚗</p>
              <p className="empty-title">{t('noVehicles')}</p>
              <p className="empty-sub">{t('addFirstVehicle')}</p>
            </div>
          ) : (
            <div className="card" style={{ padding: '0 16px' }}>
              {activeVehicles.map(v => {
                const driver = currentDriverFor(v.id!)
                return (
                  <div
                    key={v.id}
                    className="list-item"
                    onClick={() => nav(`/fleet/vehicles/${v.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="list-item-left">
                      <p className="list-item-title">{v.type === 'truck' ? '🚛' : '🚗'} {v.name}</p>
                      <p className="list-item-sub">
                        {v.regNumber}
                        {driver ? ` · ${driver.name}` : ` · ${t('noDriverAssigned')}`}
                      </p>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ marginLeft: 8 }}
                      onClick={e => { e.stopPropagation(); nav(`/fleet/vehicles/${v.id}/edit`) }}
                      aria-label={`Edit ${v.name}`}
                    >
                      Edit
                    </button>
                  </div>
                )
              })}
            </div>
          )}
          <button className="btn btn-secondary btn-full" style={{ marginTop: 12 }} onClick={() => nav('/fleet/vehicles/new')}>
            {t('addVehicle')}
          </button>
        </>
      )}

      {tab === 'drivers' && (
        <>
          {activeDrivers.length === 0 ? (
            <div className="empty">
              <p className="empty-icon">👤</p>
              <p className="empty-title">{t('noDrivers')}</p>
              <p className="empty-sub">{t('addFirstDriver')}</p>
            </div>
          ) : (
            <div className="card" style={{ padding: '0 16px' }}>
              {activeDrivers.map(d => {
                const vehicle = currentVehicleFor(d.id!)
                return (
                  <div
                    key={d.id}
                    className="list-item"
                    onClick={() => nav(`/fleet/drivers/${d.id}`)}
                    style={{ cursor: 'pointer' }}
                  >
                    <div className="list-item-left">
                      <p className="list-item-title">👤 {d.name}</p>
                      <p className="list-item-sub">
                        {vehicle ? vehicle.name : t('noVehicleAssigned')}
                        {d.phone ? ` · ${d.phone}` : ''}
                      </p>
                    </div>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ marginLeft: 8 }}
                      onClick={e => { e.stopPropagation(); nav(`/fleet/drivers/${d.id}/edit`) }}
                      aria-label={`Edit ${d.name}`}
                    >
                      Edit
                    </button>
                  </div>
                )
              })}
            </div>
          )}
          <button className="btn btn-secondary btn-full" style={{ marginTop: 12 }} onClick={() => nav('/fleet/drivers/new')}>
            {t('addDriver')}
          </button>
        </>
      )}
    </>
  )
}
