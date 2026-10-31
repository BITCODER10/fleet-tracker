import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { db } from '../db'
import { currentYearMonth, monthStart, monthEnd, monthLabel } from '../lib/dates'
import { formatINR } from '../lib/money'
import {
  getMonthSummary,
  getYearlySummary,
  getVehicleDetailSummaries,
  getDriverDetailSummaries,
  getPendingTrips,
  getSixMonthChart,
} from '../lib/reports'
import type { MonthSummary } from '../lib/reports'
import { useLang } from '../lib/i18n'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

type Tab = 'monthly' | 'vehicle' | 'driver' | 'pending'

const CATEGORY_LABELS: Record<string, string> = {
  fuel: 'Fuel', toll: 'Toll', maintenance: 'Maintenance', tyres: 'Tyres',
  insurance: 'Insurance', emi: 'EMI', driver_salary: 'Driver Salary',
  driver_batta: 'Batta', driver_commission: 'Commission',
  parking: 'Parking', challan: 'Challan', food: 'Food',
  border_tax: 'Border Tax', permit: 'Permit', loading: 'Loading',
  night_halt: 'Night Halt', cleaning: 'Cleaning', puc: 'PUC', other: 'Other',
}

function exportCSV(headers: string[], rows: (string | number)[][], filename: string) {
  const lines = [headers, ...rows].map(r => r.join(',')).join('\n')
  const file = new File([lines], filename, { type: 'text/csv' })
  if (navigator.canShare?.({ files: [file] })) {
    navigator.share({ files: [file], title: filename })
  } else {
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url; a.download = filename; a.click()
    URL.revokeObjectURL(url)
  }
}

export default function Reports() {
  const nav = useNavigate()
  const { t } = useLang()
  const { year: cy, month: cm } = currentYearMonth()
  const [tab, setTab] = useState<Tab>('monthly')
  const [year, setYear] = useState(cy)
  const [month, setMonth] = useState(cm)
  const [annualYear, setAnnualYear] = useState(cy)
  const [expandedDrivers, setExpandedDrivers] = useState<Set<number>>(new Set())
  const [expandedVehicles, setExpandedVehicles] = useState<Set<number>>(new Set())

  function toggleDriver(id: number) {
    setExpandedDrivers(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  function toggleVehicle(id: number) {
    setExpandedVehicles(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const rangeStart = monthStart(year, month)
  const rangeEnd = monthEnd(year, month)

  const vehicles = useLiveQuery(() => db.vehicles.toArray())
  const drivers = useLiveQuery(() => db.drivers.toArray())
  const vehicleMap = Object.fromEntries(vehicles?.map(v => [v.id, v]) ?? [])
  const driverMap = Object.fromEntries(drivers?.map(d => [d.id, d]) ?? [])

  const summary = useLiveQuery(() => getMonthSummary(year, month), [year, month])
  const vehicleDetails = useLiveQuery(() => getVehicleDetailSummaries(rangeStart, rangeEnd), [rangeStart, rangeEnd])
  const driverDetails = useLiveQuery(() => getDriverDetailSummaries(rangeStart, rangeEnd), [rangeStart, rangeEnd])
  const pendingTrips = useLiveQuery(() => getPendingTrips())
  const chartData = useLiveQuery(() => getSixMonthChart(cy, cm), [])
  const yearlySummary = useLiveQuery(() => getYearlySummary(annualYear), [annualYear])

  // ── Dynamic month list: only months that have trips OR expenses ──
  const availableMonths = useLiveQuery(async () => {
    const [trips, expenses] = await Promise.all([db.trips.toArray(), db.expenses.toArray()])
    const set = new Set([
      ...trips.map(t => t.date.substring(0, 7)),
      ...expenses.map(e => e.date.substring(0, 7)),
    ])
    if (set.size === 0) set.add(`${cy}-${String(cm).padStart(2, '0')}`)
    return Array.from(set).sort((a, b) => b.localeCompare(a))
  })

  // ── Dynamic year list: only years that have trips OR expenses ──
  const availableYears = useLiveQuery(async () => {
    const [trips, expenses] = await Promise.all([db.trips.toArray(), db.expenses.toArray()])
    const set = new Set([
      ...trips.map(t => t.date.substring(0, 4)),
      ...expenses.map(e => e.date.substring(0, 4)),
    ])
    if (set.size === 0) set.add(String(cy))
    return Array.from(set).sort((a, b) => b.localeCompare(a)).map(Number)
  })

  // Sync selected month when available months first load
  useEffect(() => {
    if (!availableMonths || availableMonths.length === 0) return
    const current = `${year}-${String(month).padStart(2, '0')}`
    if (!availableMonths.includes(current)) {
      const [yy, mm] = availableMonths[0].split('-').map(Number)
      setYear(yy); setMonth(mm)
    }
  }, [availableMonths])

  // Sync annualYear when available years first load
  useEffect(() => {
    if (!availableYears || availableYears.length === 0) return
    if (!availableYears.includes(annualYear)) {
      setAnnualYear(availableYears[0])
    }
  }, [availableYears])

  function routeLabel(from?: string, to?: string) {
    if (from && to) return `${from} → ${to}`
    if (from) return from
    if (to) return to
    return '—'
  }

  function handleMonthChange(val: string) {
    const [yy, mm] = val.split('-').map(Number)
    setYear(yy); setMonth(mm)
  }

  function exportMonthlySummary(s: MonthSummary) {
    const rows: (string | number)[][] = [
      ['Income', s.income],
      ['Expenses', s.expenseTotal],
      ['Net Profit', s.netProfit],
      ['Cash Flow', s.cashFlow],
      ['Pending', s.pending],
      [],
      ['Category', 'Amount'],
      ...Object.entries(s.expensesByCategory).map(([k, v]) => [CATEGORY_LABELS[k] ?? k, v]),
    ]
    exportCSV(['Item', 'Amount (₹)'], rows, `monthly-report-${year}-${String(month).padStart(2, '0')}.csv`)
  }

  const TAB_LABELS: Record<Tab, string> = {
    monthly: t('monthly'),
    vehicle: t('byVehicle_tab'),
    driver: t('byDriver'),
    pending: t('pendingTab'),
  }

  return (
    <>
      <div className="nav-header">
        <button className="back-btn" onClick={() => nav('/more')}>‹ {t('more')}</button>
        <span style={{ fontWeight: 700, fontSize: 18 }}>{t('reports')}</span>
      </div>

      <div className="segment">
        {(['monthly', 'vehicle', 'driver', 'pending'] as Tab[]).map(tabKey => (
          <button key={tabKey} className={`segment-btn ${tab === tabKey ? 'active' : ''}`} onClick={() => setTab(tabKey)}>
            {TAB_LABELS[tabKey]}
          </button>
        ))}
      </div>

      {/* Shared month selector for monthly / vehicle / driver tabs */}
      {(tab === 'monthly' || tab === 'vehicle' || tab === 'driver') && (
        <div className="form-group">
          <select
            className="form-input"
            value={`${year}-${String(month).padStart(2, '0')}`}
            onChange={e => handleMonthChange(e.target.value)}
          >
            {(availableMonths ?? []).map(mo => (
              <option key={mo} value={mo}>
                {monthLabel(...(mo.split('-').map(Number) as [number, number]))}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ── Monthly Report ── */}
      {tab === 'monthly' && summary && (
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
              <p className={`stat-value ${summary.netProfit >= 0 ? 'positive' : 'negative'}`}>{formatINR(summary.netProfit)}</p>
            </div>
            <div className="stat-card">
              <p className="stat-label">{t('cashFlow')}</p>
              <p className={`stat-value ${summary.cashFlow >= 0 ? 'positive' : 'negative'}`}>{formatINR(summary.cashFlow)}</p>
            </div>
          </div>

          {Object.keys(summary.expensesByCategory).length > 0 && (
            <>
              <p className="section-title">{t('expensesByCategory')}</p>
              <div className="card" style={{ padding: '0 16px' }}>
                {Object.entries(summary.expensesByCategory)
                  .sort(([, a], [, b]) => b - a)
                  .map(([cat, amt]) => (
                    <div key={cat} className="list-item">
                      <span>{CATEGORY_LABELS[cat] ?? cat}</span>
                      <span className="text-danger font-bold">{formatINR(amt)}</span>
                    </div>
                  ))}
              </div>
            </>
          )}

          <button className="btn btn-secondary btn-full" onClick={() => exportMonthlySummary(summary)}>
            {t('exportCSV')}
          </button>

          {/* 6-month chart */}
          {chartData && (
            <>
              <p className="section-title">{t('sixMonthOverview')}</p>
              <div className="card">
                <Bar
                  data={{
                    labels: chartData.map(p => p.label),
                    datasets: [
                      { label: t('income'), data: chartData.map(p => p.income), backgroundColor: '#22c55e' },
                      { label: t('expenses_label'), data: chartData.map(p => p.expenses), backgroundColor: '#ef4444' },
                    ],
                  }}
                  options={{
                    responsive: true,
                    plugins: { legend: { position: 'bottom' } },
                    scales: { y: { ticks: { callback: v => `₹${Number(v).toLocaleString('en-IN')}` } } },
                  }}
                />
              </div>
            </>
          )}

          {/* ── Annual Summary ── */}
          {(availableYears ?? []).length > 0 && (
            <>
              <p className="section-title">Annual Summary</p>

              <div className="form-group">
                <select
                  className="form-input"
                  value={annualYear}
                  onChange={e => setAnnualYear(Number(e.target.value))}
                >
                  {(availableYears ?? []).map(y => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
              </div>

              {yearlySummary && (
                <>
                  <div className="card-grid-2">
                    <div className="stat-card">
                      <p className="stat-label">Total Income</p>
                      <p className="stat-value positive">{formatINR(yearlySummary.income)}</p>
                    </div>
                    <div className="stat-card">
                      <p className="stat-label">Total Expenses</p>
                      <p className="stat-value negative">{formatINR(yearlySummary.expenseTotal)}</p>
                    </div>
                    <div className="stat-card">
                      <p className="stat-label">Net Profit / Loss</p>
                      <p className={`stat-value ${yearlySummary.netProfit >= 0 ? 'positive' : 'negative'}`}>
                        {formatINR(yearlySummary.netProfit)}
                      </p>
                    </div>
                    <div className="stat-card">
                      <p className="stat-label">Pending</p>
                      <p className="stat-value" style={{ color: yearlySummary.pending > 0 ? 'var(--warning)' : undefined }}>
                        {formatINR(yearlySummary.pending)}
                      </p>
                    </div>
                  </div>

                  <div className="card" style={{ padding: '0 16px' }}>
                    <div className="list-item">
                      <span style={{ color: 'var(--text-secondary)' }}>Total Trips</span>
                      <strong>{yearlySummary.tripCount}</strong>
                    </div>
                    <div className="list-item">
                      <span style={{ color: 'var(--text-secondary)' }}>Avg. Income / Trip</span>
                      <strong>
                        {yearlySummary.tripCount > 0
                          ? formatINR(Math.round(yearlySummary.income / yearlySummary.tripCount))
                          : '—'}
                      </strong>
                    </div>
                  </div>

                  <button className="btn btn-secondary btn-full" onClick={() => {
                    exportCSV(
                      ['Item', 'Amount (₹)'],
                      [
                        ['Income', yearlySummary.income],
                        ['Expenses', yearlySummary.expenseTotal],
                        ['Net Profit', yearlySummary.netProfit],
                        ['Pending', yearlySummary.pending],
                        ['Trips', yearlySummary.tripCount],
                      ],
                      `annual-report-${annualYear}.csv`
                    )
                  }}>
                    Export {annualYear} CSV
                  </button>
                </>
              )}
            </>
          )}
        </>
      )}

      {/* ── Per-vehicle Report ── */}
      {tab === 'vehicle' && (
        <>
          {(vehicleDetails ?? []).length === 0 && (
            <div className="card" style={{ padding: 16, textAlign: 'center', color: 'var(--text-secondary)' }}>{t('noData')}</div>
          )}
          {(vehicleDetails ?? []).map(vs => {
            const v = vehicleMap[vs.vehicleId]
            const net = vs.totalIncome - vs.totalExpenses
            return (
              <div key={vs.vehicleId} className="card" style={{ marginBottom: 12, padding: 0, overflow: 'hidden' }}>
                {/* Vehicle header — tap to expand/collapse */}
                <button onClick={() => toggleVehicle(vs.vehicleId)} style={{ width: '100%', padding: '12px 16px', background: 'var(--surface-raised)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 16 }}>{v?.name ?? '—'}</span>
                    {v?.regNumber && <span style={{ fontSize: 12, color: 'var(--text-secondary)', marginLeft: 8 }}>{v.regNumber}</span>}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, background: 'var(--primary)', color: '#fff', borderRadius: 10, padding: '2px 8px' }}>
                      {vs.tripCount} {vs.tripCount === 1 ? 'trip' : 'trips'}
                    </span>
                    <span style={{ fontSize: 20, color: 'var(--text-secondary)', lineHeight: 1 }}>
                      {expandedVehicles.has(vs.vehicleId) ? '⌃' : '⌄'}
                    </span>
                  </div>
                </button>

                {/* Collapsible body */}
                {expandedVehicles.has(vs.vehicleId) && <>

                {/* Income — trips */}
                {vs.trips.length > 0 && (
                  <>
                    <div style={{ padding: '8px 16px 4px', fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                      Income
                    </div>
                    {vs.trips.map(tr => (
                      <div key={tr.tripId} className="list-item" style={{ padding: '8px 16px' }}>
                        <div className="list-item-left">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <span style={{ fontSize: 11, background: 'var(--primary)', color: '#fff', borderRadius: 4, padding: '1px 5px' }}>
                              #{tr.tripId}
                            </span>
                            <span style={{ fontSize: 14 }}>{routeLabel(tr.from, tr.to)}</span>
                          </div>
                          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                            {tr.date}{tr.driverId && driverMap[tr.driverId] ? ` · ${driverMap[tr.driverId].name}` : ''}
                          </p>
                        </div>
                        <span className="text-success" style={{ fontWeight: 700, fontSize: 15, whiteSpace: 'nowrap' }}>
                          {formatINR(tr.income)}
                        </span>
                      </div>
                    ))}
                    <div className="list-item" style={{ padding: '6px 16px', background: 'var(--surface-raised)' }}>
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Total Income</span>
                      <span className="text-success" style={{ fontWeight: 700 }}>{formatINR(vs.totalIncome)}</span>
                    </div>
                  </>
                )}

                {/* Expenses */}
                {vs.expenses.length > 0 && (
                  <>
                    <div style={{ padding: '8px 16px 4px', fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: 'var(--text-secondary)', textTransform: 'uppercase', borderTop: '1px solid var(--border)' }}>
                      Expenses
                    </div>
                    {vs.expenses.map(ex => (
                      <div key={ex.expenseId} className="list-item" style={{ padding: '8px 16px' }}>
                        <div className="list-item-left">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 14, fontWeight: 600 }}>{CATEGORY_LABELS[ex.category] ?? ex.category}</span>
                            {ex.tripId != null && (
                              <span style={{ fontSize: 11, background: 'var(--surface-raised)', border: '1px solid var(--border)', borderRadius: 4, padding: '1px 5px' }}>
                                Trip #{ex.tripId}
                              </span>
                            )}
                          </div>
                          {ex.notes && <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{ex.notes}</p>}
                          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{ex.date}</p>
                        </div>
                        <span className="text-danger" style={{ fontWeight: 700, fontSize: 15, whiteSpace: 'nowrap' }}>
                          {formatINR(ex.amount)}
                        </span>
                      </div>
                    ))}
                    <div className="list-item" style={{ padding: '6px 16px', background: 'var(--surface-raised)' }}>
                      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Total Expenses</span>
                      <span className="text-danger" style={{ fontWeight: 700 }}>{formatINR(vs.totalExpenses)}</span>
                    </div>
                  </>
                )}

                {vs.trips.length === 0 && vs.expenses.length === 0 && (
                  <p style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: 14 }}>No activity this month</p>
                )}

                </>}{/* end collapsible body */}

                {/* Net — always visible */}
                <div className="list-item" style={{ padding: '10px 16px', borderTop: '2px solid var(--border)', background: 'var(--surface-raised)' }}>
                  <span style={{ fontWeight: 700, fontSize: 15 }}>Net Profit / Loss</span>
                  <span style={{ fontWeight: 700, fontSize: 16, color: net >= 0 ? 'var(--success)' : 'var(--danger)', whiteSpace: 'nowrap' }}>
                    {formatINR(net)}
                  </span>
                </div>
              </div>
            )
          })}

          {(vehicleDetails ?? []).length > 0 && (
            <button className="btn btn-secondary btn-full" onClick={() => {
              const rows: (string | number)[][] = []
              for (const vs of vehicleDetails ?? []) {
                const name = vehicleMap[vs.vehicleId]?.name ?? vs.vehicleId
                for (const tr of vs.trips) {
                  rows.push([name, `Trip #${tr.tripId}`, tr.from ?? '', tr.to ?? '', tr.date, 'Income', tr.income])
                }
                for (const ex of vs.expenses) {
                  rows.push([name, ex.tripId ? `Trip #${ex.tripId}` : '', '', '', ex.date, CATEGORY_LABELS[ex.category] ?? ex.category, ex.amount])
                }
                rows.push([name, '', '', '', '', 'Net Profit/Loss', vs.totalIncome - vs.totalExpenses])
              }
              exportCSV(
                ['Vehicle', 'Trip', 'From', 'To', 'Date', 'Type', 'Amount (₹)'],
                rows,
                `vehicle-report-${year}-${String(month).padStart(2, '0')}.csv`
              )
            }}>{t('exportCSV')}</button>
          )}
        </>
      )}

      {/* ── Per-driver Report ── */}
      {tab === 'driver' && (
        <>
          {(driverDetails ?? []).length === 0 && (
            <div className="card" style={{ padding: 16, textAlign: 'center', color: 'var(--text-secondary)' }}>{t('noData')}</div>
          )}
          {(driverDetails ?? []).map(ds => {
            const d = driverMap[ds.driverId]
            const net = ds.totalIncome - ds.totalExpenses
            return (
              <div key={ds.driverId} className="card" style={{ marginBottom: 12, padding: 0, overflow: 'hidden' }}>
                {/* Driver header — tap to expand/collapse */}
                <button onClick={() => toggleDriver(ds.driverId)} style={{ width: '100%', padding: '12px 16px', background: 'var(--surface-raised)', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                  <span style={{ fontWeight: 700, fontSize: 16 }}>{d?.name ?? '—'}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, background: 'var(--primary)', color: '#fff', borderRadius: 10, padding: '2px 8px' }}>
                      {ds.tripCount} {ds.tripCount === 1 ? 'trip' : 'trips'}
                    </span>
                    <span style={{ fontSize: 20, color: 'var(--text-secondary)', lineHeight: 1 }}>
                      {expandedDrivers.has(ds.driverId) ? '⌃' : '⌄'}
                    </span>
                  </div>
                </button>

                {/* Collapsible body */}
                {expandedDrivers.has(ds.driverId) && <>

                {/* Income — trips */}
                {ds.trips.length > 0 && (
                  <>
                    <div style={{ padding: '8px 16px 4px', fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
                      Income
                    </div>
                    {ds.trips.map(tr => (
                      <div key={tr.tripId} className="list-item" style={{ padding: '8px 16px' }}>
                        <div className="list-item-left">
                          <span style={{ fontSize: 11, background: 'var(--primary)', color: '#fff', borderRadius: 4, padding: '1px 5px', marginRight: 6 }}>
                            #{tr.tripId}
                          </span>
                          <span style={{ fontSize: 14 }}>{routeLabel(tr.from, tr.to)}</span>
                          <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{tr.date}</p>
                        </div>
                        <span className="text-success" style={{ fontWeight: 700, fontSize: 15, whiteSpace: 'nowrap' }}>
                          {formatINR(tr.income)}
                        </span>
                      </div>
                    ))}
                  </>
                )}

                {/* Driver expenses linked to trips */}
                {ds.expenses.length > 0 && (
                  <>
                    <div style={{ padding: '8px 16px 4px', fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: 'var(--text-secondary)', textTransform: 'uppercase', borderTop: '1px solid var(--border)' }}>
                      Driver Expenses
                    </div>
                    {ds.expenses.map(ex => (
                      <div key={ex.expenseId} className="list-item" style={{ padding: '8px 16px' }}>
                        <div className="list-item-left">
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 14, fontWeight: 600 }}>{CATEGORY_LABELS[ex.category] ?? ex.category}</span>
                            {ex.tripId != null && (
                              <span style={{ fontSize: 11, background: 'var(--surface-raised)', border: '1px solid var(--border)', borderRadius: 4, padding: '1px 5px' }}>
                                Trip #{ex.tripId}
                              </span>
                            )}
                          </div>
                          {(ex.tripFrom || ex.tripTo) && (
                            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                              {routeLabel(ex.tripFrom, ex.tripTo)}
                            </p>
                          )}
                          {ex.notes && (
                            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{ex.notes}</p>
                          )}
                        </div>
                        <span className="text-danger" style={{ fontWeight: 700, fontSize: 15, whiteSpace: 'nowrap' }}>
                          {formatINR(ex.amount)}
                        </span>
                      </div>
                    ))}
                  </>
                )}

                {/* Monthly salary from driver profile */}
                {ds.monthlySalary != null && ds.monthlySalary > 0 && (
                  <div className="list-item" style={{ padding: '8px 16px', borderTop: '1px solid var(--border)' }}>
                    <div>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>Monthly Salary</span>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>Fixed (driver profile)</p>
                    </div>
                    <span style={{ fontWeight: 700, fontSize: 15, color: 'var(--warning)', whiteSpace: 'nowrap' }}>
                      {formatINR(ds.monthlySalary)}
                    </span>
                  </div>
                )}

                {/* Empty state */}
                {ds.trips.length === 0 && ds.expenses.length === 0 && !ds.monthlySalary && (
                  <p style={{ padding: '12px 16px', color: 'var(--text-secondary)', fontSize: 14 }}>No activity this month</p>
                )}

                </>}{/* end collapsible body */}

                {/* Net — always visible */}
                {(ds.trips.length > 0 || ds.expenses.length > 0) && (
                  <>
                    {expandedDrivers.has(ds.driverId) && ds.trips.length > 0 && (
                      <div className="list-item" style={{ padding: '6px 16px', background: 'var(--surface-raised)', borderTop: '1px solid var(--border)' }}>
                        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Total Income</span>
                        <span className="text-success" style={{ fontWeight: 700 }}>{formatINR(ds.totalIncome)}</span>
                      </div>
                    )}
                    {expandedDrivers.has(ds.driverId) && ds.expenses.length > 0 && (
                      <div className="list-item" style={{ padding: '6px 16px', background: 'var(--surface-raised)' }}>
                        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Total Expenses</span>
                        <span className="text-danger" style={{ fontWeight: 700 }}>{formatINR(ds.totalExpenses)}</span>
                      </div>
                    )}
                    <div className="list-item" style={{ padding: '10px 16px', borderTop: '2px solid var(--border)', background: 'var(--surface-raised)' }}>
                      <span style={{ fontWeight: 700, fontSize: 15 }}>Net</span>
                      <span style={{ fontWeight: 700, fontSize: 16, color: net >= 0 ? 'var(--success)' : 'var(--danger)', whiteSpace: 'nowrap' }}>
                        {formatINR(net)}
                      </span>
                    </div>
                  </>
                )}
              </div>
            )
          })}

          {(driverDetails ?? []).length > 0 && (
            <button className="btn btn-secondary btn-full" onClick={() => {
              const rows: (string | number)[][] = []
              for (const ds of driverDetails ?? []) {
                const name = driverMap[ds.driverId]?.name ?? ds.driverId
                for (const tr of ds.trips) {
                  rows.push([name, `Trip #${tr.tripId}`, tr.from ?? '', tr.to ?? '', tr.date, 'Income', tr.income])
                }
                for (const ex of ds.expenses) {
                  rows.push([name, `Trip #${ex.tripId ?? ''}`, ex.tripFrom ?? '', ex.tripTo ?? '', ex.date, CATEGORY_LABELS[ex.category] ?? ex.category, ex.amount])
                }
                if (ds.monthlySalary) {
                  rows.push([name, '', '', '', '', 'Monthly Salary (profile)', ds.monthlySalary])
                }
              }
              exportCSV(
                ['Driver', 'Trip', 'From', 'To', 'Date', 'Type', 'Amount (₹)'],
                rows,
                `driver-report-${year}-${String(month).padStart(2, '0')}.csv`
              )
            }}>{t('exportCSV')}</button>
          )}
        </>
      )}

      {/* ── Pending Collections ── */}
      {tab === 'pending' && (
        <>
          {(pendingTrips ?? []).length === 0 ? (
            <div className="empty">
              <p className="empty-icon">✅</p>
              <p className="empty-title">{t('allCollected')}</p>
              <p className="empty-sub">{t('noOutstanding')}</p>
            </div>
          ) : (
            <>
              <div className="card" style={{ padding: '0 16px' }}>
                {(pendingTrips ?? []).map(({ trip, pending }) => (
                  <div key={trip.id} className="list-item" onClick={() => nav(`/trips/${trip.id}`)} style={{ cursor: 'pointer' }}>
                    <div className="list-item-left">
                      <p className="list-item-title">
                        <span style={{ fontSize: 11, background: 'var(--primary)', color: '#fff', borderRadius: 4, padding: '1px 5px', marginRight: 6 }}>
                          #{trip.id}
                        </span>
                        {trip.customer || 'Unknown'}
                      </p>
                      <p className="list-item-sub">{vehicleMap[trip.vehicleId]?.name} · {trip.date}</p>
                    </div>
                    <div className="list-item-right">
                      <p className="list-item-amount" style={{ color: 'var(--warning)' }}>{formatINR(pending)}</p>
                    </div>
                  </div>
                ))}
              </div>
              <button className="btn btn-secondary btn-full" onClick={() => {
                exportCSV(
                  ['Date', 'Trip #', 'Customer', 'Vehicle', 'Pending'],
                  (pendingTrips ?? []).map(({ trip, pending }) => [trip.date, trip.id ?? '', trip.customer ?? '', vehicleMap[trip.vehicleId]?.name ?? '', pending]),
                  'pending-collections.csv'
                )
              }}>{t('exportCSV')}</button>
            </>
          )}
        </>
      )}
    </>
  )
}
