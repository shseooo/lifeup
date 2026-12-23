import { addDays, diffDays, weekday } from './date'
import {
  PROGRAM_DAYS,
  STAT_KEYS,
  type AppData,
  type DateKey,
  type DayLog,
  type PlannedQuest,
  type Quest,
  type StatKey,
} from './types'

export const EMPTY_LOG: DayLog = { done: [], focusMin: 0, breathMin: 0, journal: '' }

export const snapshot = ({ id, title, stat, xp }: Quest): PlannedQuest => ({ id, title, stat, xp })

export function questsOn(quests: Quest[], day: DateKey): Quest[] {
  return quests.filter(
    (q) =>
      q.createdOn <= day &&
      (!q.archivedOn || day < q.archivedOn) &&
      q.days.includes(weekday(day)),
  )
}

export function plannedOn(data: AppData, day: DateKey): PlannedQuest[] {
  return data.logs[day]?.closed?.planned ?? questsOn(data.quests, day).map(snapshot)
}

/** 0..1 completion, or null when nothing was planned. */
export function dayRatio(data: AppData, day: DateKey): number | null {
  const planned = plannedOn(data, day)
  if (planned.length === 0) return null
  const done = new Set(data.logs[day]?.done.map((q) => q.id))
  return planned.filter((q) => done.has(q.id)).length / planned.length
}

/** A day counts at half its quests, or all of them in hard mode. Null = rest day. */
export function dayKept(data: AppData, day: DateKey): boolean | null {
  const ratio = dayRatio(data, day)
  if (ratio === null) return null
  const hard = data.logs[day]?.closed?.hard ?? data.settings.hardMode
  return ratio >= (hard ? 1 : 0.5)
}

/** Freezes every finished day. Returns the same object when there is nothing to close. */
export function closeDays(data: AppData, today: DateKey): AppData {
  if (!data.program) return data
  const logs = { ...data.logs }
  let changed = false
  for (let day = data.program.startedOn; day < today; day = addDays(day, 1)) {
    const log = logs[day] ?? EMPTY_LOG
    if (log.closed) continue
    const planned = questsOn(data.quests, day).map(snapshot)
    const done = new Set(log.done.map((q) => q.id))
    const hard = data.settings.hardMode
    const penalty = hard
      ? planned.filter((q) => !done.has(q.id)).reduce((sum, q) => sum + q.xp / 2, 0)
      : 0
    logs[day] = { ...log, closed: { planned, penalty, hard } }
    changed = true
  }
  return changed ? { ...data, logs } : data
}

export function totalXp(data: AppData): number {
  let xp = 0
  for (const day of Object.keys(data.logs).sort()) {
    const log = data.logs[day]!
    xp += log.done.reduce((sum, q) => sum + q.xp, 0)
    xp = Math.max(0, xp - (log.closed?.penalty ?? 0))
  }
  return xp
}

export function statXp(data: AppData): Record<StatKey, number> {
  const out = Object.fromEntries(STAT_KEYS.map((k) => [k, 0])) as Record<StatKey, number>
  for (const log of Object.values(data.logs)) for (const q of log.done) out[q.stat] += q.xp
  return out
}

/** Level 1 -> 2 costs 100 XP and each level costs 25 more than the last. */
export function levelOf(xp: number): { level: number; into: number; need: number } {
  let level = 1
  let need = 100
  let into = xp
  while (into >= need) {
    into -= need
    level += 1
    need += 25
  }
  return { level, into, need }
}

/** Today only adds to the streak; an unfinished today never breaks it. Rest days are skipped. */
export function streaks(data: AppData, today: DateKey): { current: number; best: number } {
  if (!data.program) return { current: 0, best: 0 }
  const first = Object.keys(data.logs).sort()[0] ?? data.program.startedOn
  const start = first < data.program.startedOn ? first : data.program.startedOn
  let run = 0
  let best = 0
  for (let day = start; day <= today; day = addDays(day, 1)) {
    const kept = dayKept(data, day)
    if (kept) run += 1
    else if (kept === false && day !== today) run = 0
    best = Math.max(best, run)
  }
  return { current: run, best }
}

/** 1-based day of the program. Exceeds 66 once the program is over. */
export function programDay(data: AppData, today: DateKey): number {
  return data.program ? diffDays(data.program.startedOn, today) + 1 : 0
}

export type RingState = { day: DateKey; state: 'past' | 'today' | 'future'; ratio: number | null }

export function programRings(data: AppData, today: DateKey): RingState[] {
  if (!data.program) return []
  const { startedOn } = data.program
  return Array.from({ length: PROGRAM_DAYS }, (_, i) => {
    const day = addDays(startedOn, i)
    const state = day < today ? 'past' : day === today ? 'today' : 'future'
    return { day, state, ratio: state === 'future' ? null : dayRatio(data, day) }
  })
}
