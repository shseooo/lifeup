import type { DateKey } from './types'

const pad = (n: number) => String(n).padStart(2, '0')

export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** Local noon, so adding days is safe across DST changes. */
export function fromKey(key: DateKey): Date {
  const [y = 1970, m = 1, d = 1] = key.split('-').map(Number)
  return new Date(y, m - 1, d, 12)
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

/** b - a in days. */
export function diffDays(a: DateKey, b: DateKey): number {
  return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000)
}

export const weekday = (key: DateKey) => fromKey(key).getDay()

export function currentDay(dayStartHour: number, now = new Date()): DateKey {
  const key = toKey(now)
  return now.getHours() < dayStartHour ? addDays(key, -1) : key
}
