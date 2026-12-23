import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { parseBackup, serialize } from './backup'
import { addDays, currentDay } from './date'
import { dayRatio, levelOf, programDay, streaks, totalXp } from './rules'
import { INITIAL, useStore } from './store'
import type { QuestDraft } from './types'

const daily: QuestDraft = { title: '걷기', stat: 'body', days: [0, 1, 2, 3, 4, 5, 6], xp: 20 }
const S = () => useStore.getState()
const at = (s: string) => vi.setSystemTime(new Date(s))

beforeEach(() => {
  vi.useFakeTimers()
  at('2026-03-02T09:00:00')
  useStore.setState(INITIAL)
})
afterEach(() => vi.useRealTimers())

test('the day rolls over at dayStartHour', () => {
  expect(currentDay(4, new Date('2026-03-02T03:59:00'))).toBe('2026-03-01')
  expect(currentDay(4, new Date('2026-03-02T04:00:00'))).toBe('2026-03-02')
  expect(addDays('2026-02-28', 1)).toBe('2026-03-01')
})

test('levels', () => {
  expect(levelOf(99)).toEqual({ level: 1, into: 99, need: 100 })
  expect(levelOf(225)).toEqual({ level: 3, into: 0, need: 150 })
})

test('toggle adds and removes xp', () => {
  S().startProgram('g', [daily])
  const id = S().quests[0]!.id
  S().toggleQuest(id)
  expect(totalXp(S())).toBe(20)
  S().toggleQuest(id)
  expect(totalXp(S())).toBe(0)
})

test('editing or archiving a quest never rewrites closed days', () => {
  S().startProgram('g', [daily])
  const id = S().quests[0]!.id
  S().toggleQuest(id)
  at('2026-03-03T09:00:00')
  S().updateQuest(id, { ...daily, title: '달리기', xp: 30 })
  S().archiveQuest(id)
  expect(S().logs['2026-03-02']!.closed!.planned[0]!.title).toBe('걷기')
  expect(totalXp(S())).toBe(20)
  expect(dayRatio(S(), '2026-03-03')).toBeNull()
})

test('hard mode charges half xp for misses, normal mode charges nothing', () => {
  S().startProgram('g', [daily, { ...daily, title: 'b' }, { ...daily, title: 'c' }])
  S().updateSettings({ hardMode: true })
  S().quests.slice(0, 2).forEach((q) => S().toggleQuest(q.id))
  at('2026-03-03T09:00:00')
  S().sync()
  expect(totalXp(S())).toBe(30)
  expect(streaks(S(), '2026-03-03').current).toBe(0)
  S().updateSettings({ hardMode: false })
  at('2026-03-04T09:00:00')
  S().sync()
  expect(totalXp(S())).toBe(30)
})

test('streak survives an unfinished today and resets after a missed day', () => {
  S().startProgram('g', [daily])
  S().toggleQuest(S().quests[0]!.id)
  at('2026-03-03T09:00:00')
  S().sync()
  expect(streaks(S(), '2026-03-03')).toEqual({ current: 1, best: 1 })
  at('2026-03-04T09:00:00')
  S().sync()
  expect(streaks(S(), '2026-03-04')).toEqual({ current: 0, best: 1 })
  expect(programDay(S(), '2026-03-04')).toBe(3)
})

test('a later day start on day 1 keeps it day 1', () => {
  S().startProgram('g', [daily])
  S().toggleQuest(S().quests[0]!.id)
  S().updateSettings({ dayStartHour: 10 })
  expect(programDay(S(), '2026-03-01')).toBe(1)
  expect(dayRatio(S(), '2026-03-01')).toBe(1)
  expect(totalXp(S())).toBe(20)
})

test('tools complete linked quests once the target is reached', () => {
  S().startProgram('g', [
    { ...daily, tool: 'focus', targetMin: 25 },
    { ...daily, tool: 'journal' },
  ])
  S().startTimer('focus', 25)
  S().finishTimer(10)
  expect(S().logs['2026-03-02']!.done).toHaveLength(0)
  S().startTimer('focus', 25)
  S().finishTimer(15)
  S().saveJournal('  ', '2026-03-02')
  expect(S().logs['2026-03-02']!.done).toHaveLength(1)
  S().saveJournal('좋았다', '2026-03-02')
  expect(S().logs['2026-03-02']!.done).toHaveLength(2)
})

test('a timer that ran out while the app was closed counts for the day it ended', () => {
  S().startProgram('g', [{ ...daily, tool: 'focus', targetMin: 25 }])
  S().updateSettings({ hardMode: true })
  S().startTimer('focus', 25)
  at('2026-03-03T09:00:00')
  S().sync()
  expect(S().timer).toBeNull()
  expect(S().logs['2026-03-02']).toMatchObject({ focusMin: 25, closed: { penalty: 0 } })
  expect(S().logs['2026-03-03']).toBeUndefined()
})

test('backup round-trips and rejects bad files', () => {
  S().startProgram('g', [daily])
  S().toggleQuest(S().quests[0]!.id)
  const back = parseBackup(serialize(S()))
  expect(back.logs).toEqual(S().logs)
  expect(back.quests).toEqual(S().quests)
  expect(() => parseBackup('nope')).toThrow('JSON')
  expect(() => parseBackup('{}')).toThrow('LifeUp')
  expect(() =>
    parseBackup('{"app":"lifeup","version":1,"data":{"program":null,"quests":[{}],"logs":{},"settings":{}}}'),
  ).toThrow('손상')
})
