import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { currentDay } from './date'
import { EMPTY_LOG, closeDays, questsOn, snapshot } from './rules'
import type { ActiveTimer, AppData, DateKey, DayLog, Quest, QuestDraft, Settings } from './types'

export const INITIAL: AppData = {
  program: null,
  quests: [],
  logs: {},
  settings: { dayStartHour: 4, hardMode: false },
  timer: null,
}

export interface Actions {
  /** Starts a new 66 days. Current quests are archived and replaced; XP and logs are kept. */
  startProgram(goal: string, quests: QuestDraft[]): void
  addQuest(draft: QuestDraft): void
  updateQuest(id: string, draft: QuestDraft): void
  /** Stops scheduling the quest from today. Past days keep it. */
  archiveQuest(id: string): void
  /** Completes or un-completes a quest for the current day. */
  toggleQuest(id: string): void
  startTimer(kind: ActiveTimer['kind'], minutes: number): void
  /** Clears the timer. Adds `minutes` to the current day and completes linked quests. */
  finishTimer(minutes: number): void
  cancelTimer(): void
  /** Saves the journal of the day it was written on; completes linked quests when non-blank. */
  saveJournal(text: string, day: DateKey): void
  updateSettings(patch: Partial<Settings>): void
  replaceAll(data: AppData): void
  resetAll(): void
  /** Records an expired timer and closes finished days. Called by the app shell. */
  sync(): void
}

export type Store = AppData & Actions

const today = (s: AppData) => currentDay(s.settings.dayStartHour)

function withLog(s: AppData, day: DateKey, patch: Partial<DayLog>): Pick<AppData, 'logs'> {
  const log = { ...(s.logs[day] ?? EMPTY_LOG), ...patch }
  const has = new Set(log.done.map((q) => q.id))
  const auto = questsOn(s.quests, day).filter((q) => {
    if (has.has(q.id)) return false
    if (q.tool === 'journal') return patch.journal !== undefined && log.journal.trim() !== ''
    if (q.tool === 'focus') return patch.focusMin !== undefined && log.focusMin >= (q.targetMin ?? 1)
    if (q.tool === 'breath') return patch.breathMin !== undefined && log.breathMin >= (q.targetMin ?? 1)
    return false
  })
  return { logs: { ...s.logs, [day]: { ...log, done: [...log.done, ...auto.map(snapshot)] } } }
}

export const timerEnd = (t: ActiveTimer) => t.startedAt + t.minutes * 60_000

/** Records an expired timer on the day it ended, even if the app is opened much later. */
function settleTimer(s: AppData): AppData {
  const { timer } = s
  if (!timer || Date.now() < timerEnd(timer)) return s
  const day = currentDay(s.settings.dayStartHour, new Date(timerEnd(timer)))
  return { ...s, timer: null, ...addMinutes(s, day, timer.kind, timer.minutes) }
}

function addMinutes(s: AppData, day: DateKey, kind: ActiveTimer['kind'], minutes: number) {
  const field = kind === 'focus' ? 'focusMin' : 'breathMin'
  return withLog(s, day, { [field]: (s.logs[day]?.[field] ?? 0) + Math.max(0, minutes) })
}

const make = (draft: QuestDraft, day: DateKey): Quest => ({
  ...draft,
  id: crypto.randomUUID(),
  createdOn: day,
})

export const useStore = create<Store>()(
  persist(
    (set) => {
      /** Every write first settles the timer and closes finished days, so edits never leak into the past. */
      const write = (fn: (s: AppData, day: DateKey) => Partial<AppData>) =>
        set((s) => {
          const day = today(s)
          const base = closeDays(settleTimer(s), day)
          return { logs: base.logs, timer: base.timer, ...fn(base, day) }
        })
      return {
        ...INITIAL,
        startProgram: (goal, drafts) =>
          write((s, day) => ({
            program: { startedOn: day, goal },
            quests: [
              ...s.quests.map((q) => (q.archivedOn ? q : { ...q, archivedOn: day })),
              ...drafts.map((d) => make(d, day)),
            ],
          })),
        addQuest: (draft) => write((s, day) => ({ quests: [...s.quests, make(draft, day)] })),
        updateQuest: (id, draft) =>
          write((s) => ({
            quests: s.quests.map((q) =>
              q.id === id ? { id: q.id, createdOn: q.createdOn, archivedOn: q.archivedOn, ...draft } : q,
            ),
          })),
        archiveQuest: (id) =>
          write((s, day) => ({
            quests: s.quests.map((q) => (q.id === id ? { ...q, archivedOn: day } : q)),
          })),
        toggleQuest: (id) =>
          write((s, day) => {
            const log = s.logs[day] ?? EMPTY_LOG
            const quest = questsOn(s.quests, day).find((q) => q.id === id)
            if (!quest) return {}
            const done = log.done.some((q) => q.id === id)
              ? log.done.filter((q) => q.id !== id)
              : [...log.done, snapshot(quest)]
            return { logs: { ...s.logs, [day]: { ...log, done } } }
          }),
        startTimer: (kind, minutes) => set({ timer: { kind, minutes, startedAt: Date.now() } }),
        finishTimer: (minutes) =>
          write((s, day) => {
            if (!s.timer) return {}
            return { timer: null, ...addMinutes(s, day, s.timer.kind, minutes) }
          }),
        cancelTimer: () => set({ timer: null }),
        saveJournal: (text, day) => write((s) => withLog(s, day, { journal: text })),
        updateSettings: (patch) =>
          write((s, day) => {
            const settings = { ...s.settings, ...patch }
            const next = currentDay(settings.dayStartHour)
            if (!s.program || next >= s.program.startedOn) return { settings }
            // A later day start on day 1 moves "today" before the program: move day 1 with it.
            const { [day]: log, ...logs } = s.logs
            return {
              settings,
              program: { ...s.program, startedOn: next },
              quests: s.quests.map((q) => (q.createdOn > next ? { ...q, createdOn: next } : q)),
              logs: log && !logs[next] ? { ...logs, [next]: log } : s.logs,
            }
          }),
        replaceAll: (data) => set(data),
        resetAll: () => set(INITIAL),
        sync: () => write(() => ({})),
      }
    },
    { name: 'lifeup', version: 1 },
  ),
)

/** The current day; re-renders when it rolls over or the app returns to the foreground. */
export function useToday(): DateKey {
  const hour = useStore((s) => s.settings.dayStartHour)
  const [, tick] = useState(0)
  useEffect(() => {
    const update = () => tick((n) => n + 1)
    const id = setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return currentDay(hour)
}
