import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { INITIAL, useStore } from '../../core/store'
import { ToolsScreen } from './ToolsScreen'

const S = () => useStore.getState()

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-03-02T09:00:00'))
  useStore.setState(INITIAL)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('natural completion records exactly once under StrictMode', () => {
  S().startTimer('focus', 1)
  render(
    <StrictMode>
      <ToolsScreen />
    </StrictMode>,
  )
  expect(screen.getByText('01:00')).toBeTruthy()
  act(() => {
    vi.advanceTimersByTime(60_000)
  })
  expect(S().timer).toBeNull()
  expect(S().logs['2026-03-02']?.focusMin).toBe(1)
  expect(screen.getByText('1분을 기록했어요.')).toBeTruthy()
  expect(screen.getByText('오늘 집중 1분')).toBeTruthy()
})

test('reopening after the end time records once', () => {
  S().startTimer('focus', 1)
  vi.setSystemTime(new Date('2026-03-02T09:01:30'))
  render(
    <StrictMode>
      <ToolsScreen />
    </StrictMode>,
  )
  expect(S().timer).toBeNull()
  expect(S().logs['2026-03-02']?.focusMin).toBe(1)
  expect(screen.getByText('1분을 기록했어요.')).toBeTruthy()
})

test('completion is not delayed until the parent re-renders', () => {
  S().startTimer('focus', 1)
  vi.setSystemTime(new Date('2026-03-02T09:00:50'))
  render(<ToolsScreen />)
  act(() => {
    vi.advanceTimersByTime(10_250)
  })
  expect(S().timer).toBeNull()
  expect(S().logs['2026-03-02']?.focusMin).toBe(1)
})

test('early finish records floored whole minutes', () => {
  S().startTimer('focus', 25)
  render(<ToolsScreen />)
  expect((screen.getByRole('button', { name: '여기까지 기록하기' }) as HTMLButtonElement).disabled).toBe(true)
  act(() => {
    vi.advanceTimersByTime(90_000)
  })
  fireEvent.click(screen.getByRole('button', { name: '여기까지 기록하기' }))
  expect(S().timer).toBeNull()
  expect(S().logs['2026-03-02']?.focusMin).toBe(1)
})

test('cancel after inline confirmation records nothing', () => {
  S().startTimer('focus', 25)
  render(<ToolsScreen />)
  fireEvent.click(screen.getByRole('button', { name: '취소' }))
  expect(S().timer).not.toBeNull()
  expect(screen.getByText('취소하면 기록하지 않아요. 정말 취소할까요?')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '취소' }))
  expect(S().timer).toBeNull()
  expect(S().logs['2026-03-02']?.focusMin ?? 0).toBe(0)
})

test('journal saves after the delay', () => {
  render(<ToolsScreen />)
  const field = screen.getByLabelText('오늘을 한 줄이라도 남겨 보세요')
  fireEvent.change(field, { target: { value: '오늘은 걷다.' } })
  expect(S().logs['2026-03-02']?.journal ?? '').toBe('')
  act(() => {
    vi.advanceTimersByTime(600)
  })
  expect(S().logs['2026-03-02']?.journal).toBe('오늘은 걷다.')
  expect(screen.getByRole('status').textContent).toBe('저장했어요')
})

test('journal saves on unmount and on blur', () => {
  const { unmount } = render(<ToolsScreen />)
  const field = screen.getByLabelText('오늘을 한 줄이라도 남겨 보세요')
  fireEvent.change(field, { target: { value: '남겨요.' } })
  unmount()
  expect(S().logs['2026-03-02']?.journal).toBe('남겨요.')

  render(<ToolsScreen />)
  const field2 = screen.getByLabelText('오늘을 한 줄이라도 남겨 보세요')
  fireEvent.change(field2, { target: { value: '바로 저장.' } })
  fireEvent.blur(field2)
  expect(S().logs['2026-03-02']?.journal).toBe('바로 저장.')
})

test('breathing phase follows elapsed time', () => {
  S().startTimer('breath', 3)
  render(<ToolsScreen />)
  expect(screen.getByText('들이쉬기')).toBeTruthy()
  act(() => {
    vi.advanceTimersByTime(6_000)
  })
  expect(screen.getByText('멈추기')).toBeTruthy()
  act(() => {
    vi.advanceTimersByTime(4_000)
  })
  expect(screen.getByText('내쉬기')).toBeTruthy()
})

test('today change saves unsaved text and shows the new day journal', () => {
  useStore.setState({
    logs: {
      '2026-03-01': { done: [], focusMin: 0, breathMin: 0, journal: '어제 일기' },
    },
  })
  render(<ToolsScreen />)
  const field = screen.getByLabelText('오늘을 한 줄이라도 남겨 보세요')
  fireEvent.change(field, { target: { value: '미완성' } })
  act(() => {
    S().updateSettings({ dayStartHour: 10 })
  })
  expect((screen.getByLabelText('오늘을 한 줄이라도 남겨 보세요') as HTMLTextAreaElement).value).toBe('어제 일기')
  expect(S().logs['2026-03-02']?.journal).toBe('미완성')
  expect(S().logs['2026-03-01']?.journal).toBe('어제 일기')
})

test('starting a focus timer uses the selected chip', () => {
  render(<ToolsScreen />)
  const focusSection = screen.getByRole('region', { name: '집중 타이머' })
  fireEvent.click(screen.getByRole('button', { name: '15분' }))
  fireEvent.click(focusSection.querySelectorAll('button')[3] as HTMLElement)
  expect(S().timer).toMatchObject({ kind: 'focus', minutes: 15 })
})
