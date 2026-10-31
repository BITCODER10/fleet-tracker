import Dexie from 'dexie'
import type { Table } from 'dexie'

export interface Vehicle {
  id?: number
  name: string
  regNumber: string
  type: 'car' | 'truck'
  emiAmount?: number
  emiDueDay?: number      // day of month, 1-31
  insuranceExpiry?: string // ISO date
  pucExpiry?: string       // ISO date
  active: boolean
  notes?: string
}

export interface Driver {
  id?: number
  name: string
  phone?: string
  monthlySalary?: number
  active: boolean
}

export interface Assignment {
  id?: number
  vehicleId: number
  driverId: number
  from: string            // ISO date
  to?: string             // ISO date; undefined = current assignment
}

export interface Trip {
  id?: number
  date: string            // ISO date
  vehicleId: number
  driverId?: number
  customer?: string
  from?: string
  to?: string
  km?: number
  income: number
  received: number
  notes?: string
}

export type ExpenseCategory =
  | 'fuel' | 'toll' | 'maintenance' | 'tyres' | 'insurance'
  | 'emi' | 'driver_salary' | 'driver_batta' | 'driver_commission'
  | 'parking' | 'challan' | 'food' | 'border_tax' | 'permit'
  | 'loading' | 'night_halt' | 'cleaning' | 'puc' | 'other'

export interface Expense {
  id?: number
  date: string            // ISO date
  vehicleId?: number
  tripId?: number
  category: ExpenseCategory
  amount: number
  notes?: string
}

export interface Payment {
  id?: number
  tripId: number
  date: string
  amount: number
  mode?: 'cash' | 'upi' | 'bank' | 'other'
}

export class FleetDB extends Dexie {
  vehicles!: Table<Vehicle, number>
  drivers!: Table<Driver, number>
  assignments!: Table<Assignment, number>
  trips!: Table<Trip, number>
  expenses!: Table<Expense, number>
  payments!: Table<Payment, number>

  constructor() {
    super('fleet')
    this.version(1).stores({
      vehicles:    '++id, regNumber, active',
      drivers:     '++id, name, active',
      assignments: '++id, vehicleId, driverId, from, to',
      trips:       '++id, date, vehicleId, driverId',
      expenses:    '++id, date, vehicleId, category, tripId',
      payments:    '++id, tripId, date'
    })
    // FUTURE CHANGES: add this.version(2).stores({...}).upgrade(tx => {...})
    // NEVER modify the version(1) block above.
  }
}

export const db = new FleetDB()

// Request persistent storage on first use to reduce iOS eviction risk
if (navigator.storage?.persist) {
  navigator.storage.persist()
}
