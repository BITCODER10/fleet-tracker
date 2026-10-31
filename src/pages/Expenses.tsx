import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { ExpenseCategory } from '../db'
import { currentYearMonth, formatDisplayDate, monthEnd, monthStart } from '../lib/dates'
import { formatINR } from '../lib/money'
import { useLang } from '../lib/i18n'

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  fuel: 'Fuel', toll: 'Toll', maintenance: 'Maintenance', tyres: 'Tyres',
  insurance: 'Insurance', emi: 'EMI', driver_salary: 'Driver Salary',
  driver_batta: 'Batta', driver_commission: 'Driver Commission',
  parking: 'Parking', challan: 'Challan', food: 'Food & Meals',
  border_tax: 'Border / State Tax', permit: 'Permit', loading: 'Loading / Unloading',
  night_halt: 'Night Halt', cleaning: 'Cleaning', puc: 'PUC', other: 'Other',
}

// Shorter labels for the filter dropdown only
const CATEGORY_SHORT: Record<ExpenseCategory, string> = {
  fuel: 'Fuel', toll: 'Toll', maintenance: 'Maintenance', tyres: 'Tyres',
  insurance: 'Insurance', emi: 'EMI', driver_salary: 'Salary',
  driver_batta: 'Batta', driver_commission: 'Commission',
  parking: 'Parking', challan: 'Challan', food: 'Food',
  border_tax: 'Border Tax', permit: 'Permit', loading: 'Loading',
  night_halt: 'Night Halt', cleaning: 'Cleaning', puc: 'PUC', other: 'Other',
}

const CATEGORY_ICONS: Record<ExpenseCategory, string> = {
  fuel: '⛽', toll: '🛣️', maintenance: '🔧', tyres: '🛞', insurance: '📋',
  emi: '💳', driver_salary: '💰', driver_batta: '🍱', driver_commission: '💵',
  parking: '🅿️', challan: '⚠️', food: '🍽️', border_tax: '🛂', permit: '📜',
  loading: '📦', night_halt: '🏨', cleaning: '🧹', puc: '🔍', other: '📌',
}

export default function Expenses() {
  const nav = useNavigate()
  const { t } = useLang()
  const { year: cy, month: cm } = currentYearMonth()
  const [filterMonth, setFilterMonth] = useState(`${cy}-${String(cm).padStart(2, '0')}`)
  const [filterVehicle, setFilterVehicle] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterTrip, setFilterTrip] = useState('')

  const vehicles = useLiveQuery(() => db.vehicles.toArray())

  // Derive available months from actual expense dates — reactive, no hardcoded range
  const availableMonths = useLiveQuery(async () => {
    const all = await db.expenses.toArray()
    const set = new Set(all.map(e => e.date.substring(0, 7)))
    if (set.size === 0) set.add(`${cy}-${String(cm).padStart(2, '0')}`)
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  })

  // If the selected month isn't in the list, pick the latest
  useEffect(() => {
    if (!availableMonths || availableMonths.length === 0) return
    if (!availableMonths.includes(filterMonth)) {
      setFilterMonth(availableMonths[0])
    }
  }, [availableMonths])

  const [fy, fm] = filterMonth.split('-').map(Number)
  const start = monthStart(fy, fm)
  const end = monthEnd(fy, fm)

  // Trips for the selected month — used to populate the trip dropdown
  const tripsInMonth = useLiveQuery(() =>
    db.trips.where('date').between(start, end, true, true)
      .toArray().then(ts => ts.sort((a, b) => b.date.localeCompare(a.date))),
    [start, end]
  )

  // When a trip is selected load its expenses directly by tripId;
  // otherwise load by date range as usual.
  const expenses = useLiveQuery(async () => {
    if (filterTrip) {
      return db.expenses.where('tripId').equals(Number(filterTrip)).toArray()
    }
    return db.expenses
      .where('date').between(start, end, true, true)
      .toArray()
      .then(es => es.sort((a, b) => b.date.localeCompare(a.date)))
  }, [filterTrip, start, end])

  // Trip detail for the selected trip (for the summary card)
  const selectedTrip = useLiveQuery(
    () => filterTrip ? db.trips.get(Number(filterTrip)) : undefined,
    [filterTrip]
  )

  const vehicleMap = Object.fromEntries(vehicles?.map(v => [v.id, v]) ?? [])
  const tripMap = Object.fromEntries((tripsInMonth ?? []).map(t => [t.id, t]))

  const filtered = (expenses ?? []).filter(e => {
    if (filterVehicle && e.vehicleId !== Number(filterVehicle)) return false
    if (filterCategory && e.category !== filterCategory) return false
    return true
  })

  const total = filtered.reduce((s, e) => s + e.amount, 0)

  // Group by date
  const groups: Record<string, typeof filtered> = {}
  for (const e of filtered) {
    if (!groups[e.date]) groups[e.date] = []
    groups[e.date].push(e)
  }

  function handleMonthChange(val: string) {
    setFilterMonth(val)
    setFilterTrip('') // clear trip filter when month changes
  }

  return (
    <>
      <div className="page-header">
        <span className="page-title">{t('expenses')}</span>
        {filtered.length > 0 && (
          <span style={{ fontSize: 16, fontWeight: 700, color: 'var(--danger)' }}>{formatINR(total)}</span>
        )}
      </div>

      <div className="filters">
        <select
          className="filter-select"
          value={filterMonth}
          onChange={e => handleMonthChange(e.target.value)}
          aria-label="Month"
        >
          {(availableMonths ?? []).map(mo => {
            const [y2, m2] = mo.split('-').map(Number)
            const d = new Date(y2, m2 - 1, 1)
            return <option key={mo} value={mo}>{d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}</option>
          })}
        </select>

        {/* Trip filter */}
        <select
          className="filter-select"
          value={filterTrip}
          onChange={e => setFilterTrip(e.target.value)}
          aria-label="Trip"
        >
          <option value="">All trips</option>
          {(tripsInMonth ?? []).map(trip => (
            <option key={trip.id} value={trip.id}>
              #{trip.id} {trip.customer || (trip.from && trip.to ? `${trip.from}→${trip.to}` : 'Trip')}
            </option>
          ))}
        </select>

        <select
          className="filter-select"
          value={filterVehicle}
          onChange={e => setFilterVehicle(e.target.value)}
          aria-label="Vehicle"
        >
          <option value="">All vehicles</option>
          {(vehicles ?? []).filter(v => v.active).map(v => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>

        <select
          className="filter-select"
          value={filterCategory}
          onChange={e => setFilterCategory(e.target.value)}
          aria-label="Category"
        >
          <option value="">All categories</option>
          {Object.entries(CATEGORY_SHORT).map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
      </div>

      {/* Trip summary card when a specific trip is selected */}
      {selectedTrip && (
        <div className="card" style={{ borderLeft: '4px solid var(--primary)', paddingLeft: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <span style={{
                  fontSize: 11, fontWeight: 700, background: 'var(--primary)',
                  color: '#fff', borderRadius: 4, padding: '2px 6px',
                }}>#{selectedTrip.id}</span>
                <span style={{ fontWeight: 700 }}>{selectedTrip.customer || 'Trip'}</span>
              </div>
              {selectedTrip.from && selectedTrip.to && (
                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{selectedTrip.from} → {selectedTrip.to}</p>
              )}
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{formatDisplayDate(selectedTrip.date)}</p>
            </div>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => nav(`/trips/${selectedTrip.id}`)}
              style={{ fontSize: 13 }}
            >
              View Trip ›
            </button>
          </div>
          <div style={{ display: 'flex', gap: 20, marginTop: 10, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
            <div>
              <p className="stat-label">Fare</p>
              <p style={{ fontWeight: 700, color: 'var(--success)' }}>{formatINR(selectedTrip.income)}</p>
            </div>
            <div>
              <p className="stat-label">Expenses</p>
              <p style={{ fontWeight: 700, color: 'var(--danger)' }}>{formatINR(total)}</p>
            </div>
            <div>
              <p className="stat-label">Net Profit</p>
              <p style={{ fontWeight: 700, color: (selectedTrip.income - total) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                {formatINR(selectedTrip.income - total)}
              </p>
            </div>
          </div>
        </div>
      )}

      {Object.keys(groups).length === 0 ? (
        <div className="empty">
          <p className="empty-icon">💸</p>
          <p className="empty-title">{filterTrip ? 'No expenses for this trip' : t('noExpenses')}</p>
          <p className="empty-sub">
            {filterTrip
              ? 'Tap "View Trip" above to add expenses'
              : t('tapToAddExpense')}
          </p>
        </div>
      ) : (
        Object.keys(groups).map(date => (
          <div key={date}>
            <p className="date-group-header">{formatDisplayDate(date)}</p>
            <div className="card" style={{ padding: '0 16px' }}>
              {groups[date].map(expense => (
                <div
                  key={expense.id}
                  className="list-item"
                  onClick={() => nav(expense.tripId
                    ? `/expenses/${expense.id}/edit?tripId=${expense.tripId}`
                    : `/expenses/${expense.id}/edit`
                  )}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="list-item-left">
                    <p className="list-item-title">
                      {CATEGORY_ICONS[expense.category]} {CATEGORY_LABELS[expense.category]}
                    </p>
                    <p className="list-item-sub">
                      {expense.tripId && !filterTrip
                        ? (() => {
                            const trip = tripMap[expense.tripId]
                            return `Trip #${expense.tripId}${trip?.customer ? ` · ${trip.customer}` : ''}`
                          })()
                        : expense.vehicleId ? vehicleMap[expense.vehicleId]?.name : t('general')}
                      {expense.notes ? ` · ${expense.notes}` : ''}
                    </p>
                  </div>
                  <div className="list-item-right">
                    <p className="list-item-amount text-danger">{formatINR(expense.amount)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}

      <button className="fab" onClick={() => nav('/expenses/new')} aria-label="Add expense">+</button>
    </>
  )
}
