import { db } from '../db'
import { todayISO } from './dates'

export interface BackupData {
  app: string
  schemaVersion: number
  exportedAt: string
  vehicles: unknown[]
  drivers: unknown[]
  assignments: unknown[]
  trips: unknown[]
  expenses: unknown[]
  payments: unknown[]
}

export async function exportBackup(): Promise<void> {
  const data: BackupData = {
    app: 'fleet-tracker',
    schemaVersion: db.verno,
    exportedAt: new Date().toISOString(),
    vehicles: await db.vehicles.toArray(),
    drivers: await db.drivers.toArray(),
    assignments: await db.assignments.toArray(),
    trips: await db.trips.toArray(),
    expenses: await db.expenses.toArray(),
    payments: await db.payments.toArray(),
  }

  const json = JSON.stringify(data, null, 2)
  const fileName = `fleet-backup-${todayISO()}.json`
  const file = new File([json], fileName, { type: 'application/json' })

  // iOS Safari supports navigator.share with files in standalone mode
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: 'Kaushal Transport Backup' })
  } else {
    const url = URL.createObjectURL(file)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.click()
    URL.revokeObjectURL(url)
  }

  localStorage.setItem('lastBackup', new Date().toISOString())
}

export function parseBackup(json: string): BackupData {
  let data: BackupData
  try {
    data = JSON.parse(json)
  } catch {
    throw new Error('Invalid JSON file')
  }
  if (data.app !== 'fleet-tracker') {
    throw new Error('Not a Fleet Tracker backup file')
  }
  // Basic shape validation
  const required = ['vehicles', 'drivers', 'assignments', 'trips', 'expenses', 'payments']
  for (const key of required) {
    if (!Array.isArray((data as unknown as Record<string, unknown>)[key])) {
      throw new Error(`Backup missing required field: ${key}`)
    }
  }
  return data
}

export async function importBackup(data: BackupData): Promise<void> {
  // Run as a single transaction: clear all, then bulkAdd
  await db.transaction('rw', [
    db.vehicles, db.drivers, db.assignments, db.trips, db.expenses, db.payments
  ], async () => {
    await db.vehicles.clear()
    await db.drivers.clear()
    await db.assignments.clear()
    await db.trips.clear()
    await db.expenses.clear()
    await db.payments.clear()

    // bulkAdd with allKeys: false ignores primary-key conflicts
    if (data.vehicles.length) await db.vehicles.bulkAdd(data.vehicles as Parameters<typeof db.vehicles.bulkAdd>[0])
    if (data.drivers.length) await db.drivers.bulkAdd(data.drivers as Parameters<typeof db.drivers.bulkAdd>[0])
    if (data.assignments.length) await db.assignments.bulkAdd(data.assignments as Parameters<typeof db.assignments.bulkAdd>[0])
    if (data.trips.length) await db.trips.bulkAdd(data.trips as Parameters<typeof db.trips.bulkAdd>[0])
    if (data.expenses.length) await db.expenses.bulkAdd(data.expenses as Parameters<typeof db.expenses.bulkAdd>[0])
    if (data.payments.length) await db.payments.bulkAdd(data.payments as Parameters<typeof db.payments.bulkAdd>[0])
  })

  localStorage.setItem('lastBackup', new Date().toISOString())
}

export function getLastBackupDate(): Date | null {
  const s = localStorage.getItem('lastBackup')
  return s ? new Date(s) : null
}

export function daysSinceBackup(): number | null {
  const d = getLastBackupDate()
  if (!d) return null
  return Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24))
}
