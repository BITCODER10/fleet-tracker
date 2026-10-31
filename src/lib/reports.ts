// Aggregate DB queries. Unit-tested with Vitest.
import { db } from '../db'
import type { Trip } from '../db'
import { monthStart, monthEnd } from './dates'
import { pendingAmount } from './money'

export interface MonthSummary {
  income: number
  expenseTotal: number
  netProfit: number
  cashFlow: number         // money actually received this month minus expenses paid
  pending: number
  expensesByCategory: Record<string, number>
}

export async function getMonthSummary(year: number, month: number): Promise<MonthSummary> {
  const start = monthStart(year, month)
  const end = monthEnd(year, month)

  const [trips, expenses, periodPayments] = await Promise.all([
    db.trips.where('date').between(start, end, true, true).toArray(),
    db.expenses.where('date').between(start, end, true, true).toArray(),
    db.payments.where('date').between(start, end, true, true).toArray(),
  ])

  const income = trips.reduce((s, t) => s + t.income, 0)
  const received = trips.reduce((s, t) => s + t.received, 0)
  const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0)
  const netProfit = income - expenseTotal
  const paymentsTotal = periodPayments.reduce((s, p) => s + p.amount, 0)
  const cashFlow = received + paymentsTotal - expenseTotal

  // Pending for all trips in this month
  const tripIds = trips.map(t => t.id!)
  const tripPayments = tripIds.length > 0
    ? await db.payments.where('tripId').anyOf(tripIds).toArray()
    : []

  const pending = trips.reduce((sum, trip) => {
    const tpayments = tripPayments.filter(p => p.tripId === trip.id)
    return sum + pendingAmount(trip, tpayments)
  }, 0)

  const expensesByCategory: Record<string, number> = {}
  for (const e of expenses) {
    expensesByCategory[e.category] = (expensesByCategory[e.category] ?? 0) + e.amount
  }

  return { income, expenseTotal, netProfit, cashFlow, pending, expensesByCategory }
}

export interface VehicleMonthSummary {
  vehicleId: number
  income: number
  expenses: number
  profit: number
}

export async function getVehicleMonthSummaries(year: number, month: number): Promise<VehicleMonthSummary[]> {
  const start = monthStart(year, month)
  const end = monthEnd(year, month)

  const [trips, expenses, vehicles] = await Promise.all([
    db.trips.where('date').between(start, end, true, true).toArray(),
    db.expenses.where('date').between(start, end, true, true).toArray(),
    db.vehicles.toArray(),
  ])

  return vehicles
    .filter(v => v.active)
    .map(v => {
      const income = trips.filter(t => t.vehicleId === v.id).reduce((s, t) => s + t.income, 0)
      const exp = expenses.filter(e => e.vehicleId === v.id).reduce((s, e) => s + e.amount, 0)
      return { vehicleId: v.id!, income, expenses: exp, profit: income - exp }
    })
}

export interface SixMonthPoint {
  label: string
  income: number
  expenses: number
}

export async function getSixMonthChart(year: number, month: number): Promise<SixMonthPoint[]> {
  const points: SixMonthPoint[] = []
  let y = year
  let m = month

  for (let i = 0; i < 6; i++) {
    const start = monthStart(y, m)
    const end = monthEnd(y, m)
    const [trips, expenses] = await Promise.all([
      db.trips.where('date').between(start, end, true, true).toArray(),
      db.expenses.where('date').between(start, end, true, true).toArray(),
    ])
    const income = trips.reduce((s, t) => s + t.income, 0)
    const expTotal = expenses.reduce((s, e) => s + e.amount, 0)
    const d = new Date(y, m - 1, 1)
    points.unshift({
      label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
      income,
      expenses: expTotal,
    })
    if (m === 1) { y--; m = 12 } else { m-- }
  }

  return points
}

export interface PendingTrip {
  trip: Trip
  pending: number
}

export async function getPendingTrips(): Promise<PendingTrip[]> {
  const [trips, allPayments] = await Promise.all([
    db.trips.toArray(),
    db.payments.toArray(),
  ])

  const result: PendingTrip[] = []
  for (const trip of trips) {
    const payments = allPayments.filter(p => p.tripId === trip.id)
    const pending = pendingAmount(trip, payments)
    if (pending > 0) result.push({ trip, pending })
  }
  return result.sort((a, b) => b.trip.date.localeCompare(a.trip.date))
}

export interface VehicleRangeSummary {
  vehicleId: number
  income: number
  expenses: number
  profit: number
  tripCount: number
}

export async function getVehicleRangeSummaries(from: string, to: string): Promise<VehicleRangeSummary[]> {
  const [trips, expenses, vehicles] = await Promise.all([
    db.trips.where('date').between(from, to, true, true).toArray(),
    db.expenses.where('date').between(from, to, true, true).toArray(),
    db.vehicles.toArray(),
  ])

  return vehicles
    .filter(v => v.active)
    .map(v => {
      const vTrips = trips.filter(t => t.vehicleId === v.id)
      const income = vTrips.reduce((s, t) => s + t.income, 0)
      const exp = expenses.filter(e => e.vehicleId === v.id).reduce((s, e) => s + e.amount, 0)
      return { vehicleId: v.id!, income, expenses: exp, profit: income - exp, tripCount: vTrips.length }
    })
}

export interface YearlySummary {
  income: number
  expenseTotal: number
  netProfit: number
  tripCount: number
  pending: number
}

export async function getYearlySummary(year: number): Promise<YearlySummary> {
  const start = `${year}-01-01`
  const end = `${year}-12-31`

  const [trips, expenses] = await Promise.all([
    db.trips.where('date').between(start, end, true, true).toArray(),
    db.expenses.where('date').between(start, end, true, true).toArray(),
  ])

  const income = trips.reduce((s, t) => s + t.income, 0)
  const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0)

  const tripIds = trips.map(t => t.id!)
  const tripPayments = tripIds.length > 0
    ? await db.payments.where('tripId').anyOf(tripIds).toArray()
    : []

  const pending = trips.reduce((sum, trip) => {
    const tpayments = tripPayments.filter(p => p.tripId === trip.id)
    return sum + pendingAmount(trip, tpayments)
  }, 0)

  return { income, expenseTotal, netProfit: income - expenseTotal, tripCount: trips.length, pending }
}

export interface DriverRangeSummary {
  driverId: number
  tripCount: number
  income: number
}

export async function getDriverRangeSummaries(from: string, to: string): Promise<DriverRangeSummary[]> {
  const [trips, drivers] = await Promise.all([
    db.trips.where('date').between(from, to, true, true).toArray(),
    db.drivers.toArray(),
  ])

  return drivers
    .filter(d => d.active)
    .map(d => {
      const dTrips = trips.filter(t => t.driverId === d.id)
      return { driverId: d.id!, tripCount: dTrips.length, income: dTrips.reduce((s, t) => s + t.income, 0) }
    })
}

export interface DriverTripRow {
  tripId: number
  date: string
  from?: string
  to?: string
  income: number
}

export interface DriverExpenseRow {
  expenseId: number
  tripId?: number
  tripFrom?: string
  tripTo?: string
  date: string
  category: string
  amount: number
  notes?: string
}

export interface DriverDetailSummary {
  driverId: number
  tripCount: number
  totalIncome: number
  totalExpenses: number
  trips: DriverTripRow[]
  expenses: DriverExpenseRow[]
  monthlySalary?: number
}

const DRIVER_EXPENSE_CATS = new Set(['driver_salary', 'driver_batta', 'driver_commission'])

export async function getDriverDetailSummaries(from: string, to: string): Promise<DriverDetailSummary[]> {
  const [allTrips, allExpenses, drivers] = await Promise.all([
    db.trips.where('date').between(from, to, true, true).toArray(),
    db.expenses.where('date').between(from, to, true, true).toArray(),
    db.drivers.toArray(),
  ])

  const tripMap = new Map(allTrips.map(t => [t.id!, t]))

  return drivers
    .filter(d => d.active)
    .map(d => {
      const dTrips = allTrips.filter(t => t.driverId === d.id)
      const dTripIds = new Set(dTrips.map(t => t.id!))

      const dExpenses = allExpenses.filter(e =>
        DRIVER_EXPENSE_CATS.has(e.category) &&
        e.tripId != null &&
        dTripIds.has(e.tripId)
      )

      const dExpenseTotal = dExpenses.reduce((s, e) => s + e.amount, 0)

      return {
        driverId: d.id!,
        tripCount: dTrips.length,
        totalIncome: dTrips.reduce((s, t) => s + t.income, 0),
        totalExpenses: dExpenseTotal,
        trips: dTrips.map(t => ({
          tripId: t.id!,
          date: t.date,
          from: t.from,
          to: t.to,
          income: t.income,
        })),
        expenses: dExpenses.map(e => {
          const trip = e.tripId != null ? tripMap.get(e.tripId) : undefined
          return {
            expenseId: e.id!,
            tripId: e.tripId,
            tripFrom: trip?.from,
            tripTo: trip?.to,
            date: e.date,
            category: e.category,
            amount: e.amount,
            notes: e.notes,
          }
        }),
        monthlySalary: d.monthlySalary,
      }
    })
}

export interface VehicleTripRow {
  tripId: number
  date: string
  from?: string
  to?: string
  driverId?: number
  income: number
}

export interface VehicleExpenseRow {
  expenseId: number
  tripId?: number
  date: string
  category: string
  amount: number
  notes?: string
}

export interface VehicleDetailSummary {
  vehicleId: number
  tripCount: number
  totalIncome: number
  totalExpenses: number
  trips: VehicleTripRow[]
  expenses: VehicleExpenseRow[]
}

export async function getVehicleDetailSummaries(from: string, to: string): Promise<VehicleDetailSummary[]> {
  const [allTrips, allExpenses, vehicles] = await Promise.all([
    db.trips.where('date').between(from, to, true, true).toArray(),
    db.expenses.where('date').between(from, to, true, true).toArray(),
    db.vehicles.toArray(),
  ])

  return vehicles
    .filter(v => v.active)
    .map(v => {
      const vTrips = allTrips.filter(t => t.vehicleId === v.id)
      const vExpenses = allExpenses.filter(e => e.vehicleId === v.id)

      return {
        vehicleId: v.id!,
        tripCount: vTrips.length,
        totalIncome: vTrips.reduce((s, t) => s + t.income, 0),
        totalExpenses: vExpenses.reduce((s, e) => s + e.amount, 0),
        trips: vTrips.map(t => ({
          tripId: t.id!,
          date: t.date,
          from: t.from,
          to: t.to,
          driverId: t.driverId,
          income: t.income,
        })),
        expenses: vExpenses.map(e => ({
          expenseId: e.id!,
          tripId: e.tripId,
          date: e.date,
          category: e.category,
          amount: e.amount,
          notes: e.notes,
        })),
      }
    })
}
