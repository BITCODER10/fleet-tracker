import { describe, it, expect } from 'vitest'
import { formatINR, pendingAmount } from './money'

describe('formatINR', () => {
  it('formats zero', () => {
    expect(formatINR(0)).toBe('₹0')
  })

  it('formats thousands', () => {
    expect(formatINR(1000)).toBe('₹1,000')
  })

  it('formats lakhs with Indian grouping', () => {
    // Indian grouping: 1,25,000 (not 125,000)
    expect(formatINR(125000)).toBe('₹1,25,000')
  })

  it('formats crores', () => {
    expect(formatINR(10000000)).toBe('₹1,00,00,000')
  })
})

describe('pendingAmount', () => {
  it('returns full income when nothing received', () => {
    expect(pendingAmount({ income: 1000, received: 0 }, [])).toBe(1000)
  })

  it('returns zero when fully paid at booking', () => {
    expect(pendingAmount({ income: 1000, received: 1000 }, [])).toBe(0)
  })

  it('subtracts partial booking received', () => {
    expect(pendingAmount({ income: 5000, received: 2000 }, [])).toBe(3000)
  })

  it('subtracts payments from pending', () => {
    expect(pendingAmount({ income: 5000, received: 2000 }, [{ amount: 1000 }])).toBe(2000)
  })

  it('subtracts multiple payments', () => {
    expect(pendingAmount({ income: 5000, received: 2000 }, [{ amount: 1000 }, { amount: 500 }])).toBe(1500)
  })

  it('never returns negative pending', () => {
    // Over-payment edge case
    expect(pendingAmount({ income: 1000, received: 1200 }, [])).toBe(0)
  })

  it('returns zero when payments cover the balance', () => {
    expect(pendingAmount({ income: 5000, received: 3000 }, [{ amount: 2000 }])).toBe(0)
  })
})
