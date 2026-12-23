import { expect, test } from 'vitest'
import { breathPhase, elapsedMin, formatClock, remainingSec } from './time'

const timer = { kind: 'focus' as const, startedAt: 0, minutes: 25 }

test('remainingSec counts down and clamps at zero', () => {
  expect(remainingSec(timer, 0)).toBe(1500)
  expect(remainingSec(timer, 60_000)).toBe(1440)
  expect(remainingSec(timer, 1_500_000)).toBe(0)
  expect(remainingSec(timer, 1_600_000)).toBe(0)
})

test('elapsedMin floors whole minutes and caps at the timer length', () => {
  expect(elapsedMin(timer, 0)).toBe(0)
  expect(elapsedMin(timer, 59_999)).toBe(0)
  expect(elapsedMin(timer, 60_000)).toBe(1)
  expect(elapsedMin(timer, 1_500_000)).toBe(25)
  expect(elapsedMin(timer, 1_600_000)).toBe(25)
})

test('formatClock formats mm:ss', () => {
  expect(formatClock(0)).toBe('00:00')
  expect(formatClock(59)).toBe('00:59')
  expect(formatClock(60)).toBe('01:00')
  expect(formatClock(599)).toBe('09:59')
  expect(formatClock(1500)).toBe('25:00')
  expect(formatClock(5400)).toBe('90:00')
  expect(formatClock(-5)).toBe('00:00')
})

test('breathPhase boundaries at 0, 4, 8 and 14 seconds', () => {
  expect(breathPhase(0)).toEqual({ label: '들이쉬기', scale: 0 })
  expect(breathPhase(2)).toEqual({ label: '들이쉬기', scale: 0.5 })
  expect(breathPhase(4)).toEqual({ label: '멈추기', scale: 1 })
  expect(breathPhase(6)).toEqual({ label: '멈추기', scale: 1 })
  expect(breathPhase(8)).toEqual({ label: '내쉬기', scale: 1 })
  expect(breathPhase(11)).toEqual({ label: '내쉬기', scale: 0.5 })
  expect(breathPhase(14)).toEqual({ label: '들이쉬기', scale: 0 })
  expect(breathPhase(16)).toEqual({ label: '들이쉬기', scale: 0.5 })
  expect(breathPhase(20)).toEqual({ label: '멈추기', scale: 1 })
})
