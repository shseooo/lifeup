import type { QuestDraft, QuestXp, StatKey, ToolKind } from '../../core/types'

export interface Answers {
  goal: string
  focusStats: StatKey[]
  minutesPerDay: 15 | 30 | 60
  level: 'start' | 'steady'
  weekendRest: boolean
}

interface Entry {
  title: string
  stat: StatKey
  minutes: number
  xp: QuestXp
  tool?: ToolKind
  targetMin?: number
}

export const CATALOGUE: Entry[] = [
  // body
  { title: '물 한 컵 마시고 하루 시작하기', stat: 'body', minutes: 1, xp: 10 },
  { title: '2분 스트레칭으로 몸 깨우기', stat: 'body', minutes: 2, xp: 10 },
  { title: '3분 계단 오르기', stat: 'body', minutes: 3, xp: 10 },
  { title: '어깨와 목 3분 풀기', stat: 'body', minutes: 3, xp: 10 },
  { title: '5분 준비운동으로 몸 풀기', stat: 'body', minutes: 5, xp: 10 },
  { title: '10분 근력 운동하기', stat: 'body', minutes: 10, xp: 20 },
  { title: '20분 걷기', stat: 'body', minutes: 20, xp: 20 },
  { title: '30분 땀나게 운동하기', stat: 'body', minutes: 30, xp: 30 },
  // mind
  { title: '3분 호흡으로 마음 가라앉히기', stat: 'mind', minutes: 3, xp: 10, tool: 'breath', targetMin: 3 },
  { title: '감사 한 가지 떠올리기', stat: 'mind', minutes: 1, xp: 10 },
  { title: '2분 동안 조용히 쉬기', stat: 'mind', minutes: 2, xp: 10 },
  { title: '3분 명상으로 마음 정리하기', stat: 'mind', minutes: 3, xp: 10 },
  { title: '감사 세 가지 쓰기', stat: 'mind', minutes: 5, xp: 10 },
  { title: '5분 호흡으로 마음 가라앉히기', stat: 'mind', minutes: 5, xp: 20, tool: 'breath', targetMin: 5 },
  { title: '10분 조용한 휴식 갖기', stat: 'mind', minutes: 10, xp: 20 },
  { title: '15분 산책하며 마음 비우기', stat: 'mind', minutes: 15, xp: 30 },
  // focus
  { title: '3분 집중으로 한 가지 시작하기', stat: 'focus', minutes: 3, xp: 10, tool: 'focus', targetMin: 3 },
  { title: '집중할 때 휴대폰 다른 곳에 두기', stat: 'focus', minutes: 1, xp: 10 },
  { title: '오늘 가장 중요한 일 하나 정하기', stat: 'focus', minutes: 2, xp: 10 },
  { title: '3분 동안 할 일 순서 정하기', stat: 'focus', minutes: 3, xp: 10 },
  { title: '5분 동안 휴대폰 없이 공부하기', stat: 'focus', minutes: 5, xp: 10 },
  { title: '10분 동안 한 가지에 집중하기', stat: 'focus', minutes: 10, xp: 20 },
  { title: '15분 집중해서 한 가지 끝내기', stat: 'focus', minutes: 15, xp: 20, tool: 'focus', targetMin: 15 },
  { title: '25분 집중해서 한 가지 끝내기', stat: 'focus', minutes: 25, xp: 30, tool: 'focus', targetMin: 25 },
  // wisdom
  { title: '일기에 하루를 한 줄로 정리하기', stat: 'wisdom', minutes: 3, xp: 10, tool: 'journal' },
  { title: '새 단어 하나 익히기', stat: 'wisdom', minutes: 1, xp: 10 },
  { title: '읽은 문장 하나 적기', stat: 'wisdom', minutes: 2, xp: 10 },
  { title: '오늘 배운 것 하나 적기', stat: 'wisdom', minutes: 3, xp: 10 },
  { title: '일기에 오늘 한 가지 적기', stat: 'wisdom', minutes: 5, xp: 10, tool: 'journal' },
  { title: '책 5쪽 읽기', stat: 'wisdom', minutes: 5, xp: 20 },
  { title: '책 10쪽 읽기', stat: 'wisdom', minutes: 10, xp: 20 },
  { title: '새 개념 하나 찾아보기', stat: 'wisdom', minutes: 15, xp: 30 },
  // order
  { title: '책상 위 물건 세 개 정리하기', stat: 'order', minutes: 1, xp: 10 },
  { title: '2분 동안 자리 하나 비우기', stat: 'order', minutes: 2, xp: 10 },
  { title: '3분 동안 자리 하나 정리하기', stat: 'order', minutes: 3, xp: 10 },
  { title: '내일 할 일 세 가지 적기', stat: 'order', minutes: 3, xp: 10 },
  { title: '쓰지 않는 물건 한 개 버리기', stat: 'order', minutes: 5, xp: 20 },
  { title: '방 한 구역 10분 정리하기', stat: 'order', minutes: 10, xp: 20 },
  { title: '15분 동안 서랍 한 칸 정리하기', stat: 'order', minutes: 15, xp: 30 },
]

const allowed = (level: Answers['level'], xp: QuestXp) => level !== 'start' || xp !== 30

function toDraft(e: Entry, days: number[]): QuestDraft {
  const draft: QuestDraft = { title: e.title, stat: e.stat, days, xp: e.xp }
  if (e.tool) {
    draft.tool = e.tool
    if (e.targetMin !== undefined) draft.targetMin = e.targetMin
  }
  return draft
}

export function generateQuests(a: Answers): QuestDraft[] {
  const count = a.level === 'start' ? 3 : 5
  const days = a.weekendRest ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]
  const slots: StatKey[] = Array.from({ length: count }, (_, i) => a.focusStats[i % a.focusStats.length]!)

  // Smallest feasible set first, so the 15-minute budget always fits.
  const picks: Entry[] = []
  const usedTitles = new Set<string>()
  const usedTools = new Set<ToolKind>()
  const seenStats = new Set<StatKey>()
  for (const stat of slots) {
    const first = !seenStats.has(stat)
    const candidates = CATALOGUE.filter((e) => {
      if (e.stat !== stat || usedTitles.has(e.title) || !allowed(a.level, e.xp)) return false
      if (e.tool && (usedTools.has(e.tool) || !first)) return false
      return true
    }).sort((x, y) => {
      const tx = first && x.tool ? 0 : 1
      const ty = first && y.tool ? 0 : 1
      return tx - ty || x.minutes - y.minutes || x.xp - y.xp || CATALOGUE.indexOf(x) - CATALOGUE.indexOf(y)
    })
    const pick = candidates[0]
    if (!pick) throw new Error('catalogue has no entry for ' + stat)
    picks.push(pick)
    usedTitles.add(pick.title)
    if (pick.tool) usedTools.add(pick.tool)
    seenStats.add(stat)
  }

  // Upgrade picks while staying inside the budget.
  let total = picks.reduce((s, e) => s + e.minutes, 0)
  for (let i = 0; i < picks.length; i++) {
    const current = picks[i]!
    const otherTitles = new Set(picks.filter((_, j) => j !== i).map((e) => e.title))
    const otherTools = new Set(picks.filter((_, j) => j !== i).flatMap((e) => (e.tool ? [e.tool] : [])))
    const available = a.minutesPerDay - (total - current.minutes)
    const candidate = CATALOGUE.filter((e) => {
      if (e.stat !== current.stat || otherTitles.has(e.title) || !allowed(a.level, e.xp)) return false
      if (e.minutes <= current.minutes || e.minutes > available) return false
      if (e.tool && otherTools.has(e.tool)) return false
      return true
    }).sort((x, y) => y.minutes - x.minutes || y.xp - x.xp || CATALOGUE.indexOf(x) - CATALOGUE.indexOf(y))[0]
    if (candidate) {
      total += candidate.minutes - current.minutes
      picks[i] = candidate
    }
  }
  return picks.map((e) => toDraft(e, [...days]))
}
