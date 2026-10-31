import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { currentYearMonth, formatDisplayDate, monthEnd, monthStart } from '../lib/dates'
import { formatINR, pendingAmount } from '../lib/money'
import { useLang } from '../lib/i18n'

export default function Trips() {
  const nav = useNavigate()
  const { t } = useLang()
  const { year: cy, month: cm } = currentYearMonth()
  const [filterMonth, setFilterMonth] = useState(`${cy}-${String(cm).padStart(2, '0')}`)
  const [filterVehicle, setFilterVehicle] = useState('')
  const [filterDriver, setFilterDriver] = useState('')
  const [pendingOnly, setPendingOnly] = useState(false)

  const vehicles = useLiveQuery(() => db.vehicles.toArray())
  const drivers = useLiveQuery(() => db.drivers.toArray())
  const allPayments = useLiveQuery(() => db.payments.toArray())

  // Derive available months from actual trip dates — reactive, no hardcoded range
  const availableMonths = useLiveQuery(async () => {
    const all = await db.trips.toArray()
    const set = new Set(all.map(t => t.date.substring(0, 7)))
    if (set.size === 0) set.add(`${cy}-${String(cm).padStart(2, '0')}`)
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  })

  // If the selected month isn't in the list (e.g. on first load), pick the latest
  useEffect(() => {
    if (!availableMonths || availableMonths.length === 0) return
    if (!availableMonths.includes(filterMonth)) {
      setFilterMonth(availableMonths[0])
    }
  }, [availableMonths])

  const [fy, fm] = filterMonth.split('-').map(Number)
  const start = monthStart(fy, fm)
  const end = monthEnd(fy, fm)

  const trips = useLiveQuery(() =>
    db.trips
      .where('date').between(start, end, true, true)
      .toArray()
      .then(ts => ts.sort((a, b) => b.date.localeCompare(a.date))),
    [start, end]
  )

  // Load expenses linked to these trips
  const tripExpensesMap = useLiveQuery(async () => {
    if (!trips || trips.length === 0) return {}
    const ids = trips.map(t => t.id!)
    const exps = await db.expenses.where('tripId').anyOf(ids).toArray()
    const map: Record<number, number> = {}
    for (const e of exps) {
      if (e.tripId) map[e.tripId] = (map[e.tripId] ?? 0) + e.amount
    }
    return map
  }, [trips])

  const vehicleMap = Object.fromEntries(vehicles?.map(v => [v.id, v]) ?? [])
  const driverMap = Object.fromEntries(drivers?.map(d => [d.id, d]) ?? [])

  const filtered = (trips ?? []).filter(t => {
    if (filterVehicle && t.vehicleId !== Number(filterVehicle)) return false
    if (filterDriver && t.driverId !== Number(filterDriver)) return false
    if (pendingOnly) {
      const payments = (allPayments ?? []).filter(p => p.tripId === t.id)
      if (pendingAmount(t, payments) <= 0) return false
    }
    return true
  })

  // Totals for filtered trips
  const totalIncome = filtered.reduce((s, t) => s + t.income, 0)
  const totalExpenses = filtered.reduce((s, t) => s + (tripExpensesMap?.[t.id!] ?? 0), 0)
  const totalProfit = totalIncome - totalExpenses

  // Group by date
  const groups: Record<string, typeof filtered> = {}
  for (const t of filtered) {
    if (!groups[t.date]) groups[t.date] = []
    groups[t.date].push(t)
  }


  return (
    <>
      <div className="page-header">
        <span className="page-title">{t('trips')}</span>
      </div>

      <div className="filters">
        <select
          className="filter-select"
          value={filterMonth}
          onChange={e => setFilterMonth(e.target.value)}
          aria-label="Month filter"
        >
          {(availableMonths ?? []).map(mo => {
            const [y2, m2] = mo.split('-').map(Number)
            const d = new Date(y2, m2 - 1, 1)
            return (
              <option key={mo} value={mo}>
                {d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}
              </option>
            )
          })}
        </select>

        <select
          className="filter-select"
          value={filterVehicle}
          onChange={e => setFilterVehicle(e.target.value)}
          aria-label="Vehicle filter"
        >
          <option value="">All vehicles</option>
          {(vehicles ?? []).filter(v => v.active).map(v => (
            <option key={v.id} value={v.id}>{v.name}</option>
          ))}
        </select>

        <select
          className="filter-select"
          value={filterDriver}
          onChange={e => setFilterDriver(e.target.value)}
          aria-label="Driver filter"
        >
          <option value="">All drivers</option>
          {(drivers ?? []).filter(d => d.active).map(d => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>

        <button
          className={`filter-toggle ${pendingOnly ? 'active' : ''}`}
          onClick={() => setPendingOnly(p => !p)}
          aria-pressed={pendingOnly}
        >
          Pending only
        </button>
      </div>

      {/* Monthly summary bar */}
      {filtered.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 8 }}>
          <div className="stat-card" style={{ textAlign: 'center' }}>
            <p className="stat-label">Income</p>
            <p className="stat-value positive" style={{ fontSize: 15 }}>{formatINR(totalIncome)}</p>
          </div>
          <div className="stat-card" style={{ textAlign: 'center' }}>
            <p className="stat-label">Expenses</p>
            <p className="stat-value negative" style={{ fontSize: 15 }}>{formatINR(totalExpenses)}</p>
          </div>
          <div className="stat-card" style={{ textAlign: 'center' }}>
            <p className="stat-label">Profit</p>
            <p className={`stat-value ${totalProfit >= 0 ? 'positive' : 'negative'}`} style={{ fontSize: 15 }}>
              {formatINR(totalProfit)}
            </p>
          </div>
        </div>
      )}

      {Object.keys(groups).length === 0 ? (
        <div className="empty">
          <p className="empty-icon">🚗</p>
          <p className="empty-title">{t('noTripsFound')}</p>
          <p className="empty-sub">{t('tapToAdd')}</p>
        </div>
      ) : (
        Object.keys(groups).map(date => (
          <div key={date}>
            <p className="date-group-header">{formatDisplayDate(date)}</p>
            <div className="card" style={{ padding: '0 16px' }}>
              {groups[date].map(trip => {
                const payments = (allPayments ?? []).filter(p => p.tripId === trip.id)
                const pending = pendingAmount(trip, payments)
                const vehicle = vehicleMap[trip.vehicleId]
                const driver = trip.driverId ? driverMap[trip.driverId] : null
                const expenseTotal = tripExpensesMap?.[trip.id!] ?? 0
                const profit = trip.income - expenseTotal
                return (
                  <div
                    key={trip.id}
                    className="list-item"
                    onClick={() => nav(`/trips/${trip.id}`)}
                    style={{ cursor: 'pointer', paddingTop: 12, paddingBottom: 12 }}
                  >
                    <div className="list-item-left">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                        <span style={{
                          fontSize: 10, fontWeight: 700, letterSpacing: 0.5,
                          background: 'var(--primary)', color: '#fff',
                          borderRadius: 4, padding: '1px 5px',
                        }}>#{trip.id}</span>
                        <p className="list-item-title" style={{ margin: 0 }}>
                          {trip.customer || t('noCustomer')}
                        </p>
                        {pending > 0 && <span className="badge badge-pending">Pending</span>}
                      </div>
                      <p className="list-item-sub">
                        {vehicle?.name}
                        {driver ? ` · ${driver.name}` : ''}
                        {trip.from && trip.to ? ` · ${trip.from} → ${trip.to}` : ''}
                      </p>
                      {expenseTotal > 0 && (
                        <div style={{ display: 'flex', gap: 10, marginTop: 4, fontSize: 12 }}>
                          <span style={{ color: 'var(--danger)' }}>Exp: {formatINR(expenseTotal)}</span>
                          <span style={{ color: profit >= 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                            {profit >= 0 ? '▲' : '▼'} {formatINR(Math.abs(profit))}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="list-item-right">
                      <p className="list-item-amount text-success">{formatINR(trip.income)}</p>
                      {pending > 0 && (
                        <p style={{ fontSize: 12, color: 'var(--warning)' }}>–{formatINR(pending)}</p>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ))
      )}

      <button className="fab" onClick={() => nav('/trips/new')} aria-label="Add trip">+</button>
    </>
  )
}
