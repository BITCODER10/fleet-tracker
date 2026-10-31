import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { ExpenseCategory } from '../db'
import { formatDisplayDate, todayISO } from '../lib/dates'
import { formatINR, pendingAmount } from '../lib/money'
import ConfirmDialog from '../components/ConfirmDialog'
import Toast from '../components/Toast'
import { useLang } from '../lib/i18n'

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  fuel: 'Fuel', toll: 'Toll', maintenance: 'Maintenance', tyres: 'Tyres',
  insurance: 'Insurance', emi: 'EMI', driver_salary: 'Driver Salary',
  driver_batta: 'Batta', driver_commission: 'Driver Commission',
  parking: 'Parking', challan: 'Challan', food: 'Food & Meals',
  border_tax: 'Border / State Tax', permit: 'Permit', loading: 'Loading / Unloading',
  night_halt: 'Night Halt', cleaning: 'Cleaning', puc: 'PUC', other: 'Other',
}

const CATEGORY_ICONS: Record<ExpenseCategory, string> = {
  fuel: '⛽', toll: '🛣️', maintenance: '🔧', tyres: '🛞', insurance: '📋',
  emi: '💳', driver_salary: '💰', driver_batta: '🍱', driver_commission: '💵',
  parking: '🅿️', challan: '⚠️', food: '🍽️', border_tax: '🛂', permit: '📜',
  loading: '📦', night_halt: '🏨', cleaning: '🧹', puc: '🔍', other: '📌',
}

export default function TripDetail() {
  const nav = useNavigate()
  const { id } = useParams()
  const tripId = Number(id)
  const { t } = useLang()

  const trip = useLiveQuery(() => db.trips.get(tripId), [tripId])
  const vehicle = useLiveQuery(() => trip ? db.vehicles.get(trip.vehicleId) : undefined, [trip])
  const driver = useLiveQuery(() => trip?.driverId ? db.drivers.get(trip.driverId) : undefined, [trip])
  const payments = useLiveQuery(() => db.payments.where('tripId').equals(tripId).toArray(), [tripId])
  const expenses = useLiveQuery(() =>
    db.expenses.where('tripId').equals(tripId).toArray()
      .then(es => es.sort((a, b) => a.date.localeCompare(b.date))),
    [tripId]
  )

  const [showDeleteTrip, setShowDeleteTrip] = useState(false)
  const [deleteExpenseId, setDeleteExpenseId] = useState<number | null>(null)
  const [showPayment, setShowPayment] = useState(false)
  const [payAmount, setPayAmount] = useState('')
  const [payMode, setPayMode] = useState<'cash' | 'upi' | 'bank' | 'other'>('cash')
  const [toast, setToast] = useState('')

  if (!trip) return <div className="empty"><p className="empty-sub">Trip not found</p></div>

  const pending = pendingAmount(trip, payments ?? [])
  const tripExpenseTotal = (expenses ?? []).reduce((s, e) => s + e.amount, 0)
  const tripProfit = trip.income - tripExpenseTotal

  async function handleDeleteTrip() {
    await db.trips.delete(tripId)
    await db.payments.where('tripId').equals(tripId).delete()
    await db.expenses.where('tripId').equals(tripId).delete()
    nav('/trips', { replace: true })
  }

  async function handleDeleteExpense(expId: number) {
    await db.expenses.delete(expId)
    setDeleteExpenseId(null)
    setToast('Expense deleted')
  }

  async function handleRecordPayment(e: React.FormEvent) {
    e.preventDefault()
    const amt = Number(payAmount)
    if (!amt || amt <= 0) { setToast('Enter a valid amount'); return }
    await db.payments.add({ tripId, date: todayISO(), amount: amt, mode: payMode })
    setPayAmount('')
    setShowPayment(false)
    setToast(`Payment of ${formatINR(amt)} recorded`)
  }

  return (
    <>
      <div className="nav-header" style={{ justifyContent: 'space-between' }}>
        <button className="back-btn" onClick={() => nav('/trips')}>‹ {t('trips')}</button>
      </div>

      {/* ── Trip Info Card ── */}
      <div className="card">
        {/* Header row: ID badge + badges */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <span style={{
            fontSize: 11, fontWeight: 700, letterSpacing: 1,
            background: 'var(--primary)', color: '#fff',
            borderRadius: 6, padding: '2px 8px',
          }}>#{trip.id}</span>
          {pending > 0 && <span className="badge badge-pending">Pending</span>}
          {pending === 0 && (payments ?? []).length + trip.received > 0 && (
            <span className="badge badge-paid">Settled</span>
          )}
        </div>

        <p style={{ fontSize: 20, fontWeight: 800 }}>{trip.customer || 'Trip'}</p>
        {trip.from && trip.to && (
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 2 }}>
            {trip.from} → {trip.to}
          </p>
        )}
        <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>{formatDisplayDate(trip.date)}</p>

        {/* Vehicle / Driver / Distance */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
          <div>
            <p className="stat-label">{t('vehicle_label')}</p>
            <p style={{ fontWeight: 600 }}>{vehicle?.name ?? '—'}</p>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{vehicle?.regNumber}</p>
          </div>
          <div>
            <p className="stat-label">{t('driver_label')}</p>
            <p style={{ fontWeight: 600 }}>{driver?.name ?? '—'}</p>
          </div>
          {trip.km && (
            <div>
              <p className="stat-label">{t('distance')}</p>
              <p style={{ fontWeight: 600 }}>{trip.km} km</p>
            </div>
          )}
        </div>

        {trip.notes && (
          <p style={{ marginTop: 10, fontSize: 14, color: 'var(--text-secondary)', borderTop: '1px solid var(--border)', paddingTop: 10 }}>
            {trip.notes}
          </p>
        )}

        {/* ── Prominent trip actions ── */}
        <div style={{ display: 'flex', gap: 8, marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
          <button
            className="btn btn-secondary btn-sm"
            style={{ flex: 1 }}
            onClick={() => nav(`/trips/${tripId}/edit`)}
          >
            ✏️ Edit Trip
          </button>
          <button
            className="btn btn-ghost btn-sm"
            style={{ flex: 1, color: 'var(--danger)', border: '1px solid var(--danger)' }}
            onClick={() => setShowDeleteTrip(true)}
          >
            🗑️ Delete Trip
          </button>
        </div>
      </div>

      {/* ── Financial P&L Summary ── */}
      <div className="card">
        <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>Financial Summary</p>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ color: 'var(--text-secondary)' }}>Trip Fare</span>
          <strong style={{ color: 'var(--success)' }}>{formatINR(trip.income)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ color: 'var(--text-secondary)' }}>Trip Expenses</span>
          <span style={{ color: tripExpenseTotal > 0 ? 'var(--danger)' : 'var(--text-secondary)' }}>
            {tripExpenseTotal > 0 ? `−${formatINR(tripExpenseTotal)}` : formatINR(0)}
          </span>
        </div>
        <div style={{ height: 1, background: 'var(--border)', marginBottom: 10 }} />
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <strong style={{ fontSize: 16 }}>Net Profit</strong>
          <strong style={{ fontSize: 18, color: tripProfit >= 0 ? 'var(--success)' : 'var(--danger)' }}>
            {formatINR(tripProfit)}
          </strong>
        </div>
      </div>

      {/* ── Collection Status ── */}
      <div className="card">
        <p style={{ fontWeight: 700, fontSize: 15, marginBottom: 12 }}>Collection Status</p>

        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ color: 'var(--text-secondary)' }}>Received at booking</span>
          <span>{formatINR(trip.received)}</span>
        </div>
        {(payments ?? []).map(p => (
          <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, color: 'var(--text-secondary)', fontSize: 14 }}>
            <span>{formatDisplayDate(p.date)} · {p.mode ?? 'cash'}</span>
            <span>{formatINR(p.amount)}</span>
          </div>
        ))}

        <div style={{ height: 1, background: 'var(--border)', margin: '10px 0' }} />
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <strong style={{ fontSize: 16 }}>Pending</strong>
          <strong style={{ fontSize: 18, color: pending > 0 ? 'var(--danger)' : 'var(--success)' }}>
            {formatINR(pending)}
          </strong>
        </div>

        {pending > 0 && !showPayment && (
          <button className="btn btn-primary btn-full" style={{ marginTop: 12 }} onClick={() => setShowPayment(true)}>
            {t('recordPayment')}
          </button>
        )}

        {showPayment && (
          <form onSubmit={handleRecordPayment} style={{ marginTop: 12 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="pay-amount">{t('amount')}</label>
              <input
                id="pay-amount" type="number" inputMode="decimal" className="form-input"
                value={payAmount} onChange={e => setPayAmount(e.target.value)}
                placeholder={String(pending)} min="1" autoFocus
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="pay-mode">{t('paymentMode')}</label>
              <select id="pay-mode" className="form-input" value={payMode} onChange={e => setPayMode(e.target.value as typeof payMode)}>
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="bank">Bank Transfer</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary btn-full">{t('save')}</button>
              <button type="button" className="btn btn-secondary" onClick={() => setShowPayment(false)}>{t('cancel')}</button>
            </div>
          </form>
        )}
      </div>

      {/* ── Trip Expenses ── */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 4px 0' }}>
        <p className="section-title" style={{ marginTop: 0 }}>Trip Expenses</p>
        <button className="btn btn-secondary btn-sm" onClick={() => nav(`/expenses/new?tripId=${tripId}`)}>
          + Add
        </button>
      </div>

      {(expenses ?? []).length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '20px 16px' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>No expenses recorded for this trip</p>
          <button className="btn btn-secondary" style={{ marginTop: 10 }} onClick={() => nav(`/expenses/new?tripId=${tripId}`)}>
            + Add First Expense
          </button>
        </div>
      ) : (
        <div className="card" style={{ padding: '0 16px' }}>
          {(expenses ?? []).map(exp => (
            <div key={exp.id} className="list-item" style={{ alignItems: 'flex-start', paddingTop: 12, paddingBottom: 12 }}>
              {/* Info */}
              <div className="list-item-left">
                <p className="list-item-title">
                  {CATEGORY_ICONS[exp.category]} {CATEGORY_LABELS[exp.category]}
                </p>
                {exp.notes && <p className="list-item-sub">{exp.notes}</p>}
                <p className="list-item-sub" style={{ fontSize: 12 }}>{formatDisplayDate(exp.date)}</p>
              </div>

              {/* Amount + action buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, marginLeft: 8 }}>
                <p className="list-item-amount text-danger">{formatINR(exp.amount)}</p>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ height: 30, padding: '0 10px', fontSize: 12, color: 'var(--primary)', border: '1px solid var(--border)' }}
                    onClick={() => nav(`/expenses/${exp.id}/edit?tripId=${tripId}`)}
                  >
                    ✏️ Edit
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    style={{ height: 30, padding: '0 10px', fontSize: 12, color: 'var(--danger)', border: '1px solid var(--danger)' }}
                    onClick={() => setDeleteExpenseId(exp.id!)}
                  >
                    🗑️
                  </button>
                </div>
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0', borderTop: '1px solid var(--border)', marginTop: 4 }}>
            <strong>Total</strong>
            <strong style={{ color: 'var(--danger)' }}>{formatINR(tripExpenseTotal)}</strong>
          </div>
        </div>
      )}

      {/* Confirm delete trip */}
      {showDeleteTrip && (
        <ConfirmDialog
          title={t('deleteTrip_confirm')}
          message="This will permanently delete this trip, all its expenses and payment records."
          confirmLabel="Delete"
          confirmDanger
          onConfirm={handleDeleteTrip}
          onCancel={() => setShowDeleteTrip(false)}
        />
      )}

      {/* Confirm delete expense */}
      {deleteExpenseId !== null && (
        <ConfirmDialog
          title="Delete Expense?"
          message="This expense will be permanently removed from this trip."
          confirmLabel="Delete"
          confirmDanger
          onConfirm={() => handleDeleteExpense(deleteExpenseId)}
          onCancel={() => setDeleteExpenseId(null)}
        />
      )}

      {toast && <Toast message={toast} onDone={() => setToast('')} />}
    </>
  )
}
