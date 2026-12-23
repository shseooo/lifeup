import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { INITIAL, useStore } from '../../core/store'
import type { QuestDraft } from '../../core/types'
import { ProgressScreen } from './ProgressScreen'

const daily: QuestDraft = { title: '걷기', stat: 'body', days: [0, 1, 2, 3, 4, 5, 6], xp: 20 }
const second: QuestDraft = { title: '독서', stat: 'wisdom', days: [0, 1, 2, 3, 4, 5, 6], xp: 10 }

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-03-01T09:00:00'))
  useStore.setState(INITIAL)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('day detail shows planned quests, minutes and journal for the selected day', () => {
  useStore.getState().startProgram('목표', [daily, second])
  useStore.getState().toggleQuest(useStore.getState().quests[0]!.id)
  useStore.setState((state) => ({
    logs: {
      ...state.logs,
      '2026-03-01': {
        ...state.logs['2026-03-01']!,
        focusMin: 25,
        breathMin: 5,
        journal: '산책했어요',
      },
    },
  }))
  vi.setSystemTime(new Date('2026-03-02T09:00:00'))
  useStore.getState().sync()
  render(<ProgressScreen />)

  expect(screen.getByText('3월 2일')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '3월 1일, 2개 중 1개 완료' }))
  expect(screen.getByText('3월 1일')).toBeTruthy()
  expect(screen.getByText('2개 중 1개 완료')).toBeTruthy()
  expect(screen.getByText('걷기')).toBeTruthy()
  expect(screen.getByText('독서')).toBeTruthy()
  expect(screen.getByText('집중 25분')).toBeTruthy()
  expect(screen.getByText('호흡 5분')).toBeTruthy()
  expect(screen.getByText('산책했어요')).toBeTruthy()
})

test('month navigation is disabled at the current month and at the earliest record', () => {
  vi.setSystemTime(new Date('2026-02-27T09:00:00'))
  useStore.getState().startProgram('목표', [daily])
  vi.setSystemTime(new Date('2026-03-02T09:00:00'))
  useStore.getState().sync()
  const { container } = render(<ProgressScreen />)

  expect((screen.getByRole('button', { name: '다음 달' }) as HTMLButtonElement).disabled).toBe(true)
  expect((screen.getByRole('button', { name: '이전 달' }) as HTMLButtonElement).disabled).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: '이전 달' }))
  expect(screen.getByText('2026년 2월')).toBeTruthy()
  expect((screen.getByRole('button', { name: '이전 달' }) as HTMLButtonElement).disabled).toBe(true)
  expect((screen.getByRole('button', { name: '다음 달' }) as HTMLButtonElement).disabled).toBe(false)
  expect(container.querySelector('.prog-grid')).toBeTruthy()
})

test('zero stats render empty bars', () => {
  useStore.getState().startProgram('목표', [daily])
  const { container } = render(<ProgressScreen />)
  const bars = container.querySelectorAll('.bar > span')
  expect(bars).toHaveLength(5)
  bars.forEach((bar) => {
    expect((bar as HTMLElement).style.width).toBe('0%')
  })
  expect(screen.getAllByText('0 XP')).toHaveLength(5)
})
