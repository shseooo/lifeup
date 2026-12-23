import { addDays } from '../../core/date'
import {
  dayKept,
  levelOf,
  programDay,
  programRings,
  questsOn,
  streaks,
  totalXp,
} from '../../core/rules'
import { useStore, useToday } from '../../core/store'
import { STATS, type ToolKind } from '../../core/types'
import { go } from '../../ui/nav'
import { TreeRings } from '../../ui/TreeRings'
import { lineFor } from './lines'
import './today.css'

const TOOL_LABELS: Record<ToolKind, string> = {
  focus: '집중 시작',
  breath: '호흡 시작',
  journal: '일기 쓰기',
}

function keptCount(data: ReturnType<typeof useStore.getState>, today: string): number {
  if (!data.program) return 0
  const limit = Math.min(programDay(data, today), 66)
  let count = 0
  for (let i = 0; i < limit; i += 1) {
    if (dayKept(data, addDays(data.program.startedOn, i)) === true) count += 1
  }
  return count
}

export function TodayScreen() {
  const data = useStore()
  const today = useToday()

  if (!data.program) {
    return (
      <div className="stack-lg">
        <h1>오늘</h1>
        <p className="muted">오늘은 쉬는 날이에요.</p>
      </div>
    )
  }

  const day = programDay(data, today)
  const completed = day > 66
  const kept = keptCount(data, today)
  const label = completed
    ? `66일을 마쳤어요, 지금까지 ${kept}일을 채웠어요`
    : `66일 중 ${day}일째, 지금까지 ${kept}일을 채웠어요`
  const xp = totalXp(data)
  const { level, into, need } = levelOf(xp)
  const streak = streaks(data, today).current
  const quests = questsOn(data.quests, today)
  const doneIds = new Set((data.logs[today]?.done ?? []).map((q) => q.id))
  const allDone = quests.length > 0 && quests.every((q) => doneIds.has(q.id))

  return (
    <div className="stack-lg">
      <div className="today-head">
        <h1>{completed ? '66일을 마쳤어요' : `66일 중 ${day}일째`}</h1>
        {completed && (
          <button className="btn" type="button" onClick={() => go('settings')}>
            새 66일 준비하기
          </button>
        )}
        {data.program.goal && <p className="muted">{data.program.goal}</p>}
      </div>

      <div className="today-rings">
        <TreeRings rings={programRings(data, today)} label={label} />
      </div>

      <section className="today-level" aria-label="레벨">
        <div className="row between">
          <p>레벨 {level}</p>
          <p className="muted small">연속 {streak}일</p>
        </div>
        <div
          className="bar"
          role="progressbar"
          aria-label={`레벨 ${level}의 진행`}
          aria-valuemin={0}
          aria-valuemax={need}
          aria-valuenow={into}
        >
          <span style={{ width: `${need === 0 ? 0 : (into / need) * 100}%` }} />
        </div>
        <p className="muted small">{into} / {need} XP</p>
      </section>

      <section className="today-list">
        <div className="row between">
          <h2>오늘의 퀘스트</h2>
          <button className="btn-text" type="button" onClick={() => go('quests')}>
            편집
          </button>
        </div>
        {quests.length === 0 ? (
          <p className="muted">오늘은 쉬는 날이에요.</p>
        ) : (
          quests.map((quest) => {
            const done = doneIds.has(quest.id)
            return (
              <div key={quest.id} className="today-quest-wrap">
                <button
                  className="today-quest"
                  type="button"
                  aria-pressed={done}
                  onClick={() => data.toggleQuest(quest.id)}
                >
                  <span className="today-check" aria-hidden="true">
                    {done && (
                      <svg viewBox="0 0 24 24">
                        <path
                          d="M5 12.5 L10 17 L19 7"
                          fill="none"
                          stroke="var(--sheet)"
                          strokeWidth={2.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    )}
                  </span>
                  <span className="today-quest-main">
                    <span className="today-quest-title">{quest.title}</span>
                    <span className="muted small">{STATS[quest.stat].label}</span>
                    <span>+{quest.xp} XP</span>
                  </span>
                </button>
                {!done && quest.tool && (
                  <button className="btn-text today-tool" type="button" onClick={() => go('tools')}>
                    {TOOL_LABELS[quest.tool]}
                  </button>
                )}
              </div>
            )
          })
        )}
        {allDone && <p className="today-done muted">오늘의 테를 다 채웠어요.</p>}
      </section>

      <p className="today-line muted">{lineFor(today)}</p>
    </div>
  )
}
