// Single source of truth for all money formatting and pending calculations.
// Always use these helpers — never recompute inline.

const INR = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

export function formatINR(amount: number): string {
  return INR.format(amount)
}

export function pendingAmount(
  trip: { income: number; received: number },
  payments: { amount: number }[]
): number {
  const totalPayments = payments.reduce((sum, p) => sum + p.amount, 0)
  const pending = trip.income - trip.received - totalPayments
  // Never return negative pending (over-payments don't become negative debt)
  return Math.max(0, pending)
}
