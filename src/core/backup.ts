import { STAT_KEYS, type AppData } from './types'

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)
const isKey = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isStat = (v: unknown) => STAT_KEYS.some((k) => k === v)
const isPlanned = (v: unknown) =>
  isObj(v) &&
  typeof v.id === 'string' &&
  typeof v.title === 'string' &&
  isStat(v.stat) &&
  Number.isFinite(v.xp)
const isQuest = (v: unknown) =>
  isPlanned(v) &&
  isObj(v) &&
  isKey(v.createdOn) &&
  (v.archivedOn === undefined || isKey(v.archivedOn)) &&
  Array.isArray(v.days) &&
  v.days.length > 0 &&
  v.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)
const isLog = (v: unknown) =>
  isObj(v) &&
  Array.isArray(v.done) &&
  v.done.every(isPlanned) &&
  Number.isFinite(v.focusMin) &&
  Number.isFinite(v.breathMin) &&
  typeof v.journal === 'string' &&
  (v.closed === undefined ||
    (isObj(v.closed) &&
      Array.isArray(v.closed.planned) &&
      v.closed.planned.every(isPlanned) &&
      Number.isFinite(v.closed.penalty) &&
      typeof v.closed.hard === 'boolean'))

export function serialize({ program, quests, logs, settings }: AppData): string {
  return JSON.stringify({ app: 'lifeup', version: 1, data: { program, quests, logs, settings } }, null, 2)
}

/** Throws an Error with a Korean, user-facing message when the file is unusable. */
export function parseBackup(text: string): AppData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('JSON 파일이 아닙니다. LifeUp에서 내보낸 파일을 선택하세요.')
  }
  if (!isObj(raw) || raw.app !== 'lifeup' || raw.version !== 1 || !isObj(raw.data))
    throw new Error('LifeUp 백업 파일이 아닙니다.')
  const { program, quests, logs, settings } = raw.data
  const ok =
    (program === null ||
      (isObj(program) && isKey(program.startedOn) && typeof program.goal === 'string')) &&
    Array.isArray(quests) &&
    quests.every(isQuest) &&
    isObj(logs) &&
    Object.entries(logs).every(([k, v]) => isKey(k) && isLog(v)) &&
    isObj(settings) &&
    Number.isInteger(settings.dayStartHour) &&
    typeof settings.hardMode === 'boolean'
  if (!ok) throw new Error('백업 파일의 내용이 손상되었습니다.')
  return { program, quests, logs, settings, timer: null } as unknown as AppData
}
