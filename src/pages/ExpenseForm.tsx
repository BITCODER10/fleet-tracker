import { useState, useEffect } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { Expense, ExpenseCategory } from '../db'
import { todayISO } from '../lib/dates'
import Toast from '../components/Toast'
import ConfirmDialog from '../components/ConfirmDialog'
import { useLang } from '../lib/i18n'

const CATEGORIES: { key: ExpenseCategory; label: string; icon: string }[] = [
  // Vehicle running costs
  { key: 'fuel',             label: 'Fuel',               icon: '⛽' },
  { key: 'toll',             label: 'Toll',                icon: '🛣️' },
  { key: 'parking',          label: 'Parking',             icon: '🅿️' },
  { key: 'border_tax',       label: 'Border / State Tax',  icon: '🛂' },
  // Driver costs
  { key: 'driver_commission', label: 'Driver Commission',  icon: '💵' },
  { key: 'driver_batta',     label: 'Batta / Allowance',  icon: '🍱' },
  { key: 'food',             label: 'Food & Meals',        icon: '🍽️' },
  { key: 'night_halt',       label: 'Night Halt',          icon: '🏨' },
  // Trip logistics
  { key: 'loading',          label: 'Loading / Unloading', icon: '📦' },
  { key: 'permit',           label: 'Permit',              icon: '📜' },
  // Vehicle maintenance
  { key: 'maintenance',      label: 'Maintenance',         icon: '🔧' },
  { key: 'tyres',            label: 'Tyres',               icon: '🛞' },
  { key: 'cleaning',         label: 'Cleaning',            icon: '🧹' },
  // Compliance & fixed
  { key: 'insurance',        label: 'Insurance',           icon: '📋' },
  { key: 'puc',              label: 'PUC',                 icon: '🔍' },
  { key: 'challan',          label: 'Challan / Fine',      icon: '⚠️' },
  { key: 'emi',              label: 'EMI',                 icon: '💳' },
  { key: 'driver_salary',    label: 'Driver Salary',       icon: '💰' },
  { key: 'other',            label: 'Other',               icon: '📌' },
]

export default function ExpenseForm() {
  const nav = useNavigate()
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const linkedTripId = searchParams.get('tripId')
  const isEdit = Boolean(id)
  const { t } = useLang()

  const vehicles = useLiveQuery(() => db.vehicles.filter(v => v.active).toArray())

  // Load the linked trip if tripId is provided
  const linkedTrip = useLiveQuery(
    () => linkedTripId ? db.trips.get(Number(linkedTripId)) : undefined,
    [linkedTripId]
  )

  const [date, setDate] = useState(todayISO())
  const [vehicleId, setVehicleId] = useState('')
  const [category, setCategory] = useState<ExpenseCategory>('fuel')
  const [amount, setAmount] = useState('')
  const [notes, setNotes] = useState('')
  const [toast, setToast] = useState('')
  const [saving, setSaving] = useState(false)
  const [showDelete, setShowDelete] = useState(false)

  // Pre-fill vehicle and date from linked trip
  useEffect(() => {
    if (linkedTrip && !isEdit) {
      setVehicleId(String(linkedTrip.vehicleId))
      setDate(linkedTrip.date)
    }
  }, [linkedTrip, isEdit])

  // Load existing expense when editing
  useEffect(() => {
    if (!isEdit || !id) return
    db.expenses.get(Number(id)).then(e => {
      if (!e) return
      setDate(e.date)
      setVehicleId(e.vehicleId ? String(e.vehicleId) : '')
      setCategory(e.category)
      setAmount(String(e.amount))
      setNotes(e.notes ?? '')
    })
  }, [id, isEdit])

  function goBack() {
    if (linkedTripId) {
      nav(`/trips/${linkedTripId}`, { replace: true })
    } else {
      nav('/expenses', { replace: true })
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!amount || Number(amount) <= 0) { setToast('Enter a valid amount'); return }
    setSaving(true)
    const data: Omit<Expense, 'id'> = {
      date,
      vehicleId: vehicleId ? Number(vehicleId) : undefined,
      tripId: linkedTripId ? Number(linkedTripId) : (isEdit ? undefined : undefined),
      category,
      amount: Number(amount),
      notes: notes.trim() || undefined,
    }

    if (isEdit) {
      // Preserve the original tripId when editing
      const existing = await db.expenses.get(Number(id))
      const finalData = { ...data, tripId: existing?.tripId }
      await db.expenses.update(Number(id), finalData)
    } else {
      await db.expenses.add(data)
    }
    goBack()
    setSaving(false)
  }

  async function handleDelete() {
    await db.expenses.delete(Number(id))
    goBack()
  }

  const isLinked = Boolean(linkedTripId && linkedTrip)

  return (
    <>
      <div className="nav-header">
        <button className="back-btn" onClick={goBack}>‹ {isLinked ? 'Trip' : 'Back'}</button>
        <span style={{ fontWeight: 700, fontSize: 18 }}>{isEdit ? t('editExpense_title') : t('addExpense_title')}</span>
      </div>

      {/* Trip context banner */}
      {isLinked && (
        <div style={{
          background: 'var(--primary)', color: '#fff',
          padding: '10px 16px', fontSize: 13, marginBottom: 0,
          borderRadius: 'var(--radius)', margin: '0 0 12px',
        }}>
          <strong>Trip #{linkedTrip!.id}</strong>
          {linkedTrip!.customer ? ` · ${linkedTrip!.customer}` : ''}
          {linkedTrip!.from && linkedTrip!.to ? ` · ${linkedTrip!.from} → ${linkedTrip!.to}` : ''}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="card">
          {/* Only show vehicle selector for non-trip expenses */}
          {!isLinked && (
            <div className="form-group">
              <label className="form-label" htmlFor="exp-vehicle">{t('vehicleOptional')}</label>
              <select id="exp-vehicle" className="form-input" value={vehicleId} onChange={e => setVehicleId(e.target.value)}>
                <option value="">{t('generalAllVehicles')}</option>
                {(vehicles ?? []).map(v => (
                  <option key={v.id} value={v.id}>{v.name}</option>
                ))}
              </select>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" id="exp-category-label">{t('category')}</label>
            <div className="category-grid" role="group" aria-labelledby="exp-category-label">
              {CATEGORIES.map(c => (
                <button
                  key={c.key}
                  type="button"
                  className={`category-btn ${category === c.key ? 'selected' : ''}`}
                  onClick={() => setCategory(c.key)}
                  aria-pressed={category === c.key}
                >
                  <span className="category-icon" aria-hidden="true">{c.icon}</span>
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="exp-date">{t('date')}</label>
            <input id="exp-date" type="date" className="form-input" value={date} onChange={e => setDate(e.target.value)} required />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="exp-amount">Amount (₹) *</label>
            <input
              id="exp-amount"
              type="number"
              inputMode="decimal"
              className="form-input"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="0"
              min="0"
              required
              style={{ fontSize: 20, fontWeight: 700 }}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="exp-notes">{t('notes')}</label>
            <textarea
              id="exp-notes"
              className="form-input form-textarea"
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Optional notes"
            />
          </div>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={saving}>
            {saving ? t('saving') : isEdit ? t('saveChanges') : t('addExpense_title')}
          </button>
        </div>
      </form>

      {isEdit && (
        <div style={{ marginTop: 24 }}>
          <button className="btn btn-ghost" style={{ color: 'var(--danger)', fontSize: 14 }} onClick={() => setShowDelete(true)}>
            {t('deleteExpense')}
          </button>
        </div>
      )}

      {showDelete && (
        <ConfirmDialog
          title={t('deleteExpense_confirm')}
          message={t('deleteExpense_msg')}
          confirmLabel="Delete"
          confirmDanger
          onConfirm={handleDelete}
          onCancel={() => setShowDelete(false)}
        />
      )}

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </>
  )
}
