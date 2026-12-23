import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { addDays } from '../../core/date'
import { INITIAL, useStore } from '../../core/store'
import type { QuestDraft } from '../../core/types'
import { TodayScreen } from './TodayScreen'
import { lineFor } from './lines'

const daily: QuestDraft = { title: '걷기', stat: 'body', days: [0, 1, 2, 3, 4, 5, 6], xp: 20 }

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-03-02T09:00:00'))
  useStore.setState(INITIAL)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('toggling a quest updates aria-pressed and the XP text', () => {
  useStore.getState().startProgram('매일 걷기', [daily])
  render(<TodayScreen />)

  const quest = screen.getByRole('button', { name: /걷기/ })
  expect(quest.getAttribute('aria-pressed')).toBe('false')
  expect(screen.getByText('0 / 100 XP')).toBeTruthy()

  fireEvent.click(quest)
  expect(quest.getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByText('20 / 100 XP')).toBeTruthy()

  fireEvent.click(quest)
  expect(quest.getAttribute('aria-pressed')).toBe('false')
  expect(screen.getByText('0 / 100 XP')).toBeTruthy()
})

test('a tool quest shows its tool button and it disappears when done', () => {
  useStore.getState().startProgram('집중하기', [
    { title: '집중하기', stat: 'focus', days: [0, 1, 2, 3, 4, 5, 6], xp: 20, tool: 'focus', targetMin: 25 },
  ])
  render(<TodayScreen />)

  expect(screen.getByRole('button', { name: '집중 시작' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /집중하기/ }))

  expect(screen.queryByRole('button', { name: '집중 시작' })).toBeNull()
  expect(screen.getByText('오늘의 테를 다 채웠어요.')).toBeTruthy()
})

test('empty state shows the rest-day line', () => {
  useStore.getState().startProgram('목표', [])
  render(<TodayScreen />)

  expect(screen.getByRole('heading', { level: 1, name: '66일 중 1일째' })).toBeTruthy()
  expect(screen.getByText('오늘은 쉬는 날이에요.')).toBeTruthy()
})

test('past 66 days shows the completed heading and preparation button', () => {
  useStore.getState().startProgram('목표', [daily])
  vi.setSystemTime(new Date('2026-05-07T09:00:00'))
  render(<TodayScreen />)

  expect(screen.getByRole('heading', { level: 1, name: '66일을 마쳤어요' })).toBeTruthy()
  expect(screen.getByRole('button', { name: '새 66일 준비하기' })).toBeTruthy()
})

test('lineFor is stable for a day and differs between consecutive days', () => {
  expect(lineFor('2026-03-02')).toBe(lineFor('2026-03-02'))
  expect(lineFor('2026-03-02')).not.toBe(lineFor(addDays('2026-03-02', 1)))
})
