import type { DateKey } from '../../core/types'

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Calendar cells for one month, starting on Sunday.
 * Leading and trailing cells are null, and the length is a multiple of 7.
 */
export function monthGrid(year: number, month0: number): (DateKey | null)[] {
  const firstWeekday = new Date(year, month0, 1).getDay()
  const daysInMonth = new Date(year, month0 + 1, 0).getDate()
  const cells: (DateKey | null)[] = []
  for (let i = 0; i < firstWeekday; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${year}-${pad(month0 + 1)}-${pad(day)}`)
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}
