import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { serialize } from '../../core/backup'
import { INITIAL, useStore } from '../../core/store'
import type { QuestDraft } from '../../core/types'
import { SettingsScreen } from './SettingsScreen'

const daily: QuestDraft = { title: '걷기', stat: 'body', days: [0, 1, 2, 3, 4, 5, 6], xp: 20 }

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-03-01T09:00:00'))
  useStore.setState(INITIAL)
})
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('hard mode toggle updates the store', () => {
  useStore.getState().startProgram('목표', [daily])
  render(<SettingsScreen />)
  const toggle = screen.getByRole('button', { name: '하드 모드' })
  expect(toggle.getAttribute('aria-pressed')).toBe('false')
  fireEvent.click(toggle)
  expect(toggle.getAttribute('aria-pressed')).toBe('true')
  expect(useStore.getState().settings.hardMode).toBe(true)
  fireEvent.click(toggle)
  expect(useStore.getState().settings.hardMode).toBe(false)
})

test('invalid import shows the alert and leaves the data unchanged', async () => {
  useStore.getState().startProgram('목표', [daily])
  const before = useStore.getState()
  render(<SettingsScreen />)
  vi.useRealTimers()
  const input = screen.getByLabelText('가져오기')
  fireEvent.change(input, {
    target: { files: [new File(['not json'], 'bad.json', { type: 'application/json' })] },
  })
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(useStore.getState().program).toEqual(before.program)
  expect(useStore.getState().logs).toEqual(before.logs)
})

test('valid import only applies after confirmation', async () => {
  useStore.getState().startProgram('기존 목표', [daily])
  const backup = serialize({
    program: { startedOn: '2026-03-01', goal: '다른 목표' },
    quests: [],
    logs: {
      '2026-03-01': { done: [], focusMin: 0, breathMin: 0, journal: '' },
    },
    settings: { dayStartHour: 4, hardMode: false },
    timer: null,
  })
  render(<SettingsScreen />)
  vi.useRealTimers()
  fireEvent.change(screen.getByLabelText('가져오기'), {
    target: { files: [new File([backup], 'lifeup.json', { type: 'application/json' })] },
  })
  expect(await screen.findByText(/1일의 기록/)).toBeTruthy()
  expect(useStore.getState().program?.goal).toBe('기존 목표')
  fireEvent.click(screen.getByRole('button', { name: '대체하기' }))
  expect(useStore.getState().program?.goal).toBe('다른 목표')
  expect(Object.keys(useStore.getState().logs)).toEqual(['2026-03-01'])
})

test('new 66 days keeps logs and starts today as day 1', () => {
  useStore.getState().startProgram('기존 목표', [daily])
  useStore.getState().toggleQuest(useStore.getState().quests[0]!.id)
  vi.setSystemTime(new Date('2026-03-02T09:00:00'))
  useStore.getState().sync()
  render(<SettingsScreen />)
  fireEvent.click(screen.getByRole('button', { name: '새 66일 준비하기' }))
  const goalInput = screen.getByLabelText('새 목표') as HTMLInputElement
  expect(goalInput.value).toBe('기존 목표')
  fireEvent.change(goalInput, { target: { value: '새 목표' } })
  fireEvent.click(screen.getByRole('button', { name: '새 66일 시작' }))
  expect(useStore.getState().program).toEqual({ startedOn: '2026-03-02', goal: '새 목표' })
  expect(useStore.getState().logs['2026-03-01']).toBeTruthy()
  expect(useStore.getState().quests.filter((quest) => !quest.archivedOn)).toHaveLength(1)
  expect(location.hash).toBe('#today')
})

test('reset requires the typed word', () => {
  useStore.getState().startProgram('목표', [daily])
  render(<SettingsScreen />)
  fireEvent.click(screen.getByRole('button', { name: '모두 지우기' }))
  const confirm = screen.getByRole('button', { name: '지우기' })
  expect((confirm as HTMLButtonElement).disabled).toBe(true)
  fireEvent.change(screen.getByLabelText('지우기'), { target: { value: '지우기' } })
  expect((confirm as HTMLButtonElement).disabled).toBe(false)
  fireEvent.click(confirm)
  expect(useStore.getState().program).toBeNull()
  expect(useStore.getState().logs).toEqual({})
})
