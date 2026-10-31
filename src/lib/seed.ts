// Dev-only seed: inserts sample data for testing. Never called in production.
import { db } from '../db'
import { todayISO } from './dates'

export async function seedSampleData(): Promise<void> {
  const today = todayISO()
  const [y, m] = today.split('-').map(Number)
  const prevM = m === 1 ? 12 : m - 1
  const prevY = m === 1 ? y - 1 : y

  const pad = (n: number) => String(n).padStart(2, '0')
  const date = (year: number, month: number, day: number) =>
    `${year}-${pad(month)}-${pad(day)}`

  // Vehicles
  const [v1, v2, v3] = await db.vehicles.bulkAdd([
    { name: 'Swift Dzire', regNumber: 'MH12 AB 1234', type: 'car', emiAmount: 12000, emiDueDay: 5, insuranceExpiry: date(y, m, 20), active: true },
    { name: 'Honda Amaze', regNumber: 'MH12 CD 5678', type: 'car', emiAmount: 0, emiDueDay: undefined, insuranceExpiry: date(y, m + 2 > 12 ? 1 : m + 2, 10), active: true },
    { name: 'Tata Ace', regNumber: 'MH12 EF 9012', type: 'truck', emiAmount: 18000, emiDueDay: 10, insuranceExpiry: date(y + 1, 3, 15), active: true },
  ], { allKeys: true }) as number[]

  // Drivers
  const [d1, d2] = await db.drivers.bulkAdd([
    { name: 'Ramesh Patil', phone: '9876543210', monthlySalary: 15000, active: true },
    { name: 'Suresh Kumar', phone: '9123456789', monthlySalary: 14000, active: true },
  ], { allKeys: true }) as number[]

  // Assignments
  await db.assignments.bulkAdd([
    { vehicleId: v1, driverId: d1, from: date(prevY, prevM, 1) },
    { vehicleId: v2, driverId: d2, from: date(prevY, prevM, 1) },
    { vehicleId: v3, driverId: d1, from: date(y, m, 1), to: date(y, m, 15) },
  ])

  // Trips this month
  await db.trips.bulkAdd([
    { date: date(y, m, 1), vehicleId: v1, driverId: d1, customer: 'Anil Sharma', from: 'Pune', to: 'Mumbai', km: 150, income: 4500, received: 4500 },
    { date: date(y, m, 2), vehicleId: v2, driverId: d2, customer: 'Priya Mehta', from: 'Pune', to: 'Nashik', km: 210, income: 6000, received: 3000, notes: 'Balance pending' },
    { date: date(y, m, 3), vehicleId: v1, driverId: d1, customer: 'Corporate – TCS', from: 'Hinjewadi', to: 'Airport', km: 30, income: 900, received: 900 },
    { date: date(y, m, 5), vehicleId: v3, driverId: d2, customer: 'Godown Delivery', from: 'Bhosari', to: 'Swargate', km: 25, income: 2200, received: 0, notes: 'Cash on delivery' },
    { date: date(y, m, 7), vehicleId: v2, driverId: d2, customer: 'Meena Kulkarni', from: 'Kothrud', to: 'Lonavala', km: 65, income: 2000, received: 2000 },
  ])

  // Expenses this month
  await db.expenses.bulkAdd([
    { date: date(y, m, 1), vehicleId: v1, category: 'fuel', amount: 3200 },
    { date: date(y, m, 2), vehicleId: v2, category: 'fuel', amount: 2800 },
    { date: date(y, m, 3), vehicleId: v3, category: 'fuel', amount: 4500 },
    { date: date(y, m, 4), vehicleId: v1, category: 'toll', amount: 320 },
    { date: date(y, m, 5), vehicleId: v1, category: 'emi', amount: 12000 },
    { date: date(y, m, 5), vehicleId: v3, category: 'emi', amount: 18000 },
    { date: date(y, m, 6), vehicleId: v2, category: 'maintenance', amount: 1500, notes: 'Oil change' },
    { date: date(y, m, 1), category: 'driver_salary', amount: 15000, notes: 'Ramesh – monthly' },
    { date: date(y, m, 1), category: 'driver_salary', amount: 14000, notes: 'Suresh – monthly' },
  ])
}
