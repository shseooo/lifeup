import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { INITIAL, useStore } from '../../core/store'
import { QuestsScreen } from './QuestsScreen'

beforeEach(() => {
  useStore.setState(INITIAL)
})
afterEach(() => cleanup())

const seed = () => {
  useStore.getState().startProgram('목표', [
    { title: '집중 15분', stat: 'focus', days: [1, 2, 3], xp: 20, tool: 'focus', targetMin: 15 },
  ])
}

test('adds a quest', () => {
  render(<QuestsScreen />)
  fireEvent.click(screen.getByRole('button', { name: '퀘스트 추가' }))
  fireEvent.change(screen.getByLabelText('제목'), { target: { value: ' 20분 걷기 ' } })
  fireEvent.click(screen.getByRole('button', { name: '체력' }))
  fireEvent.click(screen.getByRole('button', { name: '20 보통' }))
  fireEvent.click(screen.getByRole('button', { name: '추가하기' }))
  const quests = useStore.getState().quests
  expect(quests.length).toBe(1)
  expect(quests[0]?.title).toBe('20분 걷기')
  expect(quests[0]?.stat).toBe('body')
  expect(quests[0]?.xp).toBe(20)
  expect('tool' in (quests[0] ?? {})).toBe(false)
})

test('editing and removing the tool drops the tool key', () => {
  seed()
  render(<QuestsScreen />)
  fireEvent.click(screen.getByRole('button', { name: '수정' }))
  fireEvent.click(screen.getByRole('button', { name: '없음' }))
  fireEvent.click(screen.getByRole('button', { name: '저장하기' }))
  const quest = useStore.getState().quests[0]!
  expect('tool' in quest).toBe(false)
  expect('targetMin' in quest).toBe(false)
  expect(quest.title).toBe('집중 15분')
})

test('delete asks for confirmation inline', () => {
  seed()
  render(<QuestsScreen />)
  fireEvent.click(screen.getByRole('button', { name: '삭제' }))
  expect(screen.getByText('정말 삭제할까요?')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: '취소' }))
  expect(useStore.getState().quests[0]?.archivedOn).toBeUndefined()
  fireEvent.click(screen.getByRole('button', { name: '삭제' }))
  fireEvent.click(screen.getByRole('button', { name: '삭제하기' }))
  expect(useStore.getState().quests[0]?.archivedOn).toBeDefined()
  expect(screen.getByText('아직 퀘스트가 없어요.')).toBeTruthy()
})

test('validation stops an invalid submit', () => {
  render(<QuestsScreen />)
  fireEvent.click(screen.getByRole('button', { name: '퀘스트 추가' }))
  fireEvent.click(screen.getByRole('button', { name: '추가하기' }))
  expect(screen.getByText('제목을 입력해 주세요.')).toBeTruthy()
  expect(useStore.getState().quests.length).toBe(0)
  fireEvent.change(screen.getByLabelText('제목'), { target: { value: '집중' } })
  fireEvent.click(screen.getAllByRole('button', { name: '집중' })[1]!)
  fireEvent.click(screen.getByRole('button', { name: '추가하기' }))
  expect(screen.getByText('목표 분을 입력해 주세요.')).toBeTruthy()
  expect(useStore.getState().quests.length).toBe(0)
})

test('switching between quests while editing never mixes their data', () => {
  useStore.getState().startProgram('목표', [
    { title: '첫째', stat: 'body', days: [1], xp: 10 },
    { title: '둘째', stat: 'mind', days: [2], xp: 20 },
  ])
  render(<QuestsScreen />)
  fireEvent.click(screen.getAllByRole('button', { name: '수정' })[0]!)
  fireEvent.click(screen.getByRole('button', { name: '수정' }))
  expect((screen.getByLabelText('제목') as HTMLInputElement).value).toBe('둘째')
  fireEvent.click(screen.getByRole('button', { name: '저장하기' }))
  expect(useStore.getState().quests.map((q) => q.title)).toEqual(['첫째', '둘째'])
})
