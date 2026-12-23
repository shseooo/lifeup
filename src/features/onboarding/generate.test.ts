import { expect, test } from 'vitest'
import { STAT_KEYS, type StatKey } from '../../core/types'
import { CATALOGUE, generateQuests, type Answers } from './generate'

const minutesOf = (title: string) => CATALOGUE.find((e) => e.title === title)?.minutes ?? -1

function combos(): StatKey[][] {
  const out: StatKey[][] = []
  for (let size = 1; size <= 3; size++) {
    const pick = (start: number, cur: StatKey[]) => {
      if (cur.length === size) {
        out.push([...cur])
        return
      }
      for (let i = start; i < STAT_KEYS.length; i++) pick(i + 1, [...cur, STAT_KEYS[i]!])
    }
    pick(0, [])
  }
  return out
}

test('catalogue has at least 5 entries per stat', () => {
  for (const key of STAT_KEYS) {
    expect(CATALOGUE.filter((e) => e.stat === key).length).toBeGreaterThanOrEqual(5)
  }
  expect(CATALOGUE.some((e) => e.stat === 'focus' && e.tool === 'focus' && e.targetMin !== undefined)).toBe(true)
  expect(CATALOGUE.some((e) => e.stat === 'mind' && e.tool === 'breath' && (e.targetMin === 3 || e.targetMin === 5))).toBe(true)
  expect(CATALOGUE.some((e) => e.stat === 'wisdom' && e.tool === 'journal')).toBe(true)
})

test('every combination follows all rules', () => {
  for (const focusStats of combos()) {
    for (const minutesPerDay of [15, 30, 60] as const) {
      for (const level of ['start', 'steady'] as const) {
        for (const weekendRest of [false, true]) {
          const a: Answers = { goal: '목표', focusStats, minutesPerDay, level, weekendRest }
          const quests = generateQuests(a)
          expect(quests).toEqual(generateQuests(a))
          expect(quests.length).toBe(level === 'start' ? 3 : 5)
          for (const stat of focusStats) expect(quests.some((q) => q.stat === stat)).toBe(true)
          expect(new Set(quests.map((q) => q.title)).size).toBe(quests.length)
          expect(quests.reduce((s, q) => s + minutesOf(q.title), 0)).toBeLessThanOrEqual(minutesPerDay)
          expect(new Set(quests.filter((q) => q.tool).map((q) => q.tool)).size).toBe(
            quests.filter((q) => q.tool).length,
          )
          if (level === 'start') expect(quests.some((q) => q.xp === 30)).toBe(false)
          const days = weekendRest ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]
          for (const q of quests) {
            expect(q.days).toEqual(days)
            expect([10, 20, 30]).toContain(q.xp)
            if (q.tool === 'focus') expect(q.targetMin).toBeGreaterThan(0)
            if (q.tool === 'breath') expect([3, 5]).toContain(q.targetMin)
            if (q.tool === 'journal') expect(q.targetMin).toBeUndefined()
            if (!q.tool) expect(q.targetMin).toBeUndefined()
          }
        }
      }
    }
  }
})
