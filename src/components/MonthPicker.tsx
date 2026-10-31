import { monthLabel, prevMonth, nextMonth } from '../lib/dates'

interface Props {
  year: number
  month: number
  onChange: (year: number, month: number) => void
}

export default function MonthPicker({ year, month, onChange }: Props) {
  return (
    <div className="month-picker">
      <button
        className="month-nav"
        onClick={() => { const p = prevMonth(year, month); onChange(p.year, p.month) }}
        aria-label="Previous month"
      >
        ‹
      </button>
      <span className="month-picker-label">{monthLabel(year, month)}</span>
      <button
        className="month-nav"
        onClick={() => { const n = nextMonth(year, month); onChange(n.year, n.month) }}
        aria-label="Next month"
      >
        ›
      </button>
    </div>
  )
}
