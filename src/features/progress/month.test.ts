import { expect, test } from 'vitest'
import { monthGrid } from './month'

test('leap February includes the 29th and pads to a multiple of 7', () => {
  const grid = monthGrid(2024, 1)
  expect(grid.length % 7).toBe(0)
  expect(grid).toContain('2024-02-29')
  expect(grid.filter((cell) => cell !== null)).toHaveLength(29)
  expect(grid.slice(0, 4)).toEqual([null, null, null, null])
})

test('a month starting on Sunday has no leading nulls', () => {
  const grid = monthGrid(2026, 2)
  expect(grid[0]).toBe('2026-03-01')
  expect(grid.length % 7).toBe(0)
  expect(grid.filter((cell) => cell !== null)).toHaveLength(31)
})

test('every month has a length that is a multiple of 7', () => {
  for (let year = 2024; year <= 2026; year += 1) {
    for (let month0 = 0; month0 < 12; month0 += 1) {
      const grid = monthGrid(year, month0)
      expect(grid.length % 7).toBe(0)
      expect(grid.length).toBeGreaterThanOrEqual(28)
      expect(grid.filter((cell) => cell !== null).length).toBe(
        new Date(year, month0 + 1, 0).getDate(),
      )
    }
  }
})
