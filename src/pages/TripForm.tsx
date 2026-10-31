import { useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { Trip } from '../db'
import { todayISO } from '../lib/dates'
import Toast from '../components/Toast'
import { useLang } from '../lib/i18n'

export default function TripForm() {
  const nav = useNavigate()
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { t } = useLang()

  const vehicles = useLiveQuery(() => db.vehicles.filter(v => v.active).toArray())
  const drivers = useLiveQuery(() => db.drivers.filter(d => d.active).toArray())
  const assignments = useLiveQuery(() => db.assignments.toArray())

  const [date, setDate] = useState(todayISO())
  const [vehicleId, setVehicleId] = useState('')
  const [driverId, setDriverId] = useState('')
  const [customer, setCustomer] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [km, setKm] = useState('')
  const [income, setIncome] = useState('')
  const [received, setReceived] = useState('')
  const [notes, setNotes] = useState('')
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)

  // Load existing trip when editing
  useEffect(() => {
    if (!isEdit || !id) return
    db.trips.get(Number(id)).then(trip => {
      if (!trip) return
      setDate(trip.date)
      setVehicleId(String(trip.vehicleId))
      setDriverId(trip.driverId ? String(trip.driverId) : '')
      setCustomer(trip.customer ?? '')
      setFrom(trip.from ?? '')
      setTo(trip.to ?? '')
      setKm(trip.km ? String(trip.km) : '')
      setIncome(String(trip.income))
      setReceived(String(trip.received))
      setNotes(trip.notes ?? '')
    })
  }, [id, isEdit])

  // Auto-fill driver from current vehicle assignment
  useEffect(() => {
    if (!vehicleId || !assignments || isEdit) return
    const active = assignments.find(a => a.vehicleId === Number(vehicleId) && !a.to)
    if (active) setDriverId(String(active.driverId))
  }, [vehicleId, assignments, isEdit])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!vehicleId) { setToast('Please select a vehicle'); return }
    if (!income) { setToast('Please enter income amount'); return }

    setSaving(true)
    const data: Omit<Trip, 'id'> = {
      date,
      vehicleId: Number(vehicleId),
      driverId: driverId ? Number(driverId) : undefined,
      customer: customer.trim() || undefined,
      from: from.trim() || undefined,
      to: to.trim() || undefined,
      km: km ? Number(km) : undefined,
      income: Number(income),
      received: Number(received) || 0,
      notes: notes.trim() || undefined,
    }

    if (isEdit) {
      await db.trips.update(Number(id), data)
      nav(`/trips/${id}`, { replace: true })
    } else {
      const newId = await db.trips.add(data)
      nav(`/trips/${newId}`, { replace: true })
    }
    setSaving(false)
  }

  return (
    <>
      <div className="nav-header">
        <button className="back-btn" onClick={() => nav(-1)}>‹ Back</button>
        <span style={{ fontWeight: 700, fontSize: 18 }}>{isEdit ? t('editTrip_title') : t('addTrip_title')}</span>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="card">
          <div className="form-group">
            <label className="form-label" htmlFor="trip-date">{t('date')}</label>
            <input
              id="trip-date"
              type="date"
              className="form-input"
              value={date}
              onChange={e => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="trip-vehicle">{t('vehicle')}</label>
            <select
              id="trip-vehicle"
              className="form-input"
              value={vehicleId}
              onChange={e => setVehicleId(e.target.value)}
              required
            >
              <option value="">{t('selectVehicle')}</option>
              {(vehicles ?? []).map(v => (
                <option key={v.id} value={v.id}>{v.name} – {v.regNumber}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="trip-driver">{t('driver')}</label>
            <select
              id="trip-driver"
              className="form-input"
              value={driverId}
              onChange={e => setDriverId(e.target.value)}
            >
              <option value="">{t('noDriver')}</option>
              {(drivers ?? []).map(d => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="trip-customer">{t('customer')}</label>
            <input
              id="trip-customer"
              type="text"
              className="form-input"
              value={customer}
              onChange={e => setCustomer(e.target.value)}
              placeholder="Customer name"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="trip-from">{t('from')}</label>
              <input id="trip-from" type="text" className="form-input" value={from} onChange={e => setFrom(e.target.value)} placeholder="Origin" />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="trip-to">{t('to_label')}</label>
              <input id="trip-to" type="text" className="form-input" value={to} onChange={e => setTo(e.target.value)} placeholder="Destination" />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="trip-km">{t('distanceKm')}</label>
            <input
              id="trip-km"
              type="number"
              inputMode="decimal"
              className="form-input"
              value={km}
              onChange={e => setKm(e.target.value)}
              placeholder="0"
              min="0"
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label" htmlFor="trip-income">{t('totalFare')}</label>
              <input
                id="trip-income"
                type="number"
                inputMode="decimal"
                className="form-input"
                value={income}
                onChange={e => setIncome(e.target.value)}
                placeholder="0"
                min="0"
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="trip-received">{t('received')}</label>
              <input
                id="trip-received"
                type="number"
                inputMode="decimal"
                className="form-input"
                value={received}
                onChange={e => setReceived(e.target.value)}
                placeholder="0"
                min="0"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="trip-notes">{t('notes')}</label>
            <textarea
              id="trip-notes"
              className="form-input form-textarea"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Optional notes"
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={saving}>
            {saving ? t('saving') : isEdit ? t('saveChanges') : t('addTrip_title')}
          </button>
        </div>
      </form>

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </>
  )
}
