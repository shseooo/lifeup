import type { ActiveTimer } from '../../core/types'

/** Remaining whole seconds, clamped between 0 and the timer's full length. */
export function remainingSec(timer: ActiveTimer, now: number): number {
  const totalSec = timer.minutes * 60
  const elapsedSec = (now - timer.startedAt) / 1000
  return Math.min(totalSec, Math.max(0, Math.ceil(totalSec - elapsedSec)))
}

/** Whole elapsed minutes, floored and capped at the timer's length. */
export function elapsedMin(timer: ActiveTimer, now: number): number {
  const elapsedMs = now - timer.startedAt
  return Math.min(timer.minutes, Math.max(0, Math.floor(elapsedMs / 60_000)))
}

export function formatClock(sec: number): string {
  const total = Math.max(0, Math.floor(sec))
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function breathPhase(elapsedSec: number): { label: string; scale: number } {
  const cycle = ((elapsedSec % 14) + 14) % 14
  if (cycle < 4) return { label: '들이쉬기', scale: cycle / 4 }
  if (cycle < 8) return { label: '멈추기', scale: 1 }
  return { label: '내쉬기', scale: 1 - (cycle - 8) / 6 }
}
