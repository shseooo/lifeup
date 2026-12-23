import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { INITIAL, useStore } from '../../core/store'
import { Onboarding } from './Onboarding'

beforeEach(() => {
  useStore.setState(INITIAL)
})
afterEach(() => cleanup())

function next() {
  fireEvent.click(screen.getByRole('button', { name: '다음' }))
}

test('walks to the end and starts the program', () => {
  render(<Onboarding />)
  expect(screen.getByRole('heading', { name: '66일 뒤, 무엇이 달라져 있으면 좋을까요?' })).toBeTruthy()
  fireEvent.change(screen.getByLabelText('목표'), { target: { value: ' 매일 걷고 책을 읽어요' } })
  next()
  expect(document.activeElement).toBe(screen.getByRole('heading'))
  fireEvent.click(screen.getByRole('button', { name: '체력' }))
  fireEvent.click(screen.getByRole('button', { name: '마음' }))
  next()
  fireEvent.click(screen.getByRole('button', { name: '하루 30분' }))
  next()
  fireEvent.click(screen.getByRole('button', { name: '이미 조금 이어지고 있어요' }))
  next()
  fireEvent.click(screen.getByRole('button', { name: '주말은 쉬어요' }))
  next()
  expect(screen.getByRole('button', { name: '66일 시작하기' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '66일 시작하기' }))
  const state = useStore.getState()
  expect(state.program?.goal).toBe('매일 걷고 책을 읽어요')
  expect(state.quests.length).toBe(5)
  expect(state.quests.every((q) => !q.archivedOn)).toBe(true)
  expect(state.quests.some((q) => q.stat === 'body')).toBe(true)
  expect(state.quests.some((q) => q.stat === 'mind')).toBe(true)
})

test('removing a review quest drops it from the start', () => {
  render(<Onboarding />)
  fireEvent.change(screen.getByLabelText('목표'), { target: { value: '목표' } })
  next()
  fireEvent.click(screen.getByRole('button', { name: '체력' }))
  next()
  fireEvent.click(screen.getByRole('button', { name: '하루 15분' }))
  next()
  fireEvent.click(screen.getByRole('button', { name: '잘 이어지지 않아요' }))
  next()
  fireEvent.click(screen.getByRole('button', { name: '주말도 해요' }))
  next()
  fireEvent.click(screen.getAllByRole('button', { name: '제외' })[0]!)
  fireEvent.click(screen.getByRole('button', { name: '66일 시작하기' }))
  expect(useStore.getState().quests.length).toBe(2)
})
