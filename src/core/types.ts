/** Local calendar date, 'YYYY-MM-DD'. Always produced by core/date.ts. */
export type DateKey = string

export type StatKey = 'body' | 'mind' | 'focus' | 'wisdom' | 'order'

export const STATS: Record<StatKey, { label: string; hint: string }> = {
  body: { label: '체력', hint: '운동, 수면, 식사' },
  mind: { label: '마음', hint: '명상, 감사, 휴식' },
  focus: { label: '집중', hint: '깊은 작업, 공부' },
  wisdom: { label: '지혜', hint: '독서, 기록, 배움' },
  order: { label: '질서', hint: '정리, 계획, 절제' },
}
export const STAT_KEYS = Object.keys(STATS) as StatKey[]

export type ToolKind = 'focus' | 'breath' | 'journal'
export type QuestXp = 10 | 20 | 30

export interface QuestDraft {
  title: string
  stat: StatKey
  /** Weekdays it is scheduled on, 0 = Sunday ... 6 = Saturday. Never empty. */
  days: number[]
  xp: QuestXp
  /** When set, using this tool completes the quest automatically. */
  tool?: ToolKind
  /** Minutes needed in one day for tool 'focus' or 'breath'. */
  targetMin?: number
}

export interface Quest extends QuestDraft {
  id: string
  createdOn: DateKey
  /** First day the quest is no longer scheduled. */
  archivedOn?: DateKey
}

export interface PlannedQuest {
  id: string
  title: string
  stat: StatKey
  xp: number
}

export interface DayLog {
  /** Completed quests, snapshotted at completion so later edits never rewrite history. */
  done: PlannedQuest[]
  focusMin: number
  breathMin: number
  journal: string
  /** Written once when the day is over. Absent for the current day. */
  closed?: { planned: PlannedQuest[]; penalty: number; hard: boolean }
}

export interface Program {
  startedOn: DateKey
  /** One sentence, in the user's words. */
  goal: string
}

export interface Settings {
  /** Hour the day begins, 0-12. At 4, 03:59 still belongs to yesterday. */
  dayStartHour: number
  hardMode: boolean
}

export interface ActiveTimer {
  kind: 'focus' | 'breath'
  /** Epoch ms. */
  startedAt: number
  minutes: number
}

export interface AppData {
  program: Program | null
  quests: Quest[]
  logs: Record<DateKey, DayLog>
  settings: Settings
  timer: ActiveTimer | null
}

export const PROGRAM_DAYS = 66
