import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../core/store'
import { STATS, STAT_KEYS, type QuestDraft, type StatKey } from '../../core/types'
import { generateQuests, type Answers } from './generate'
import './onboarding.css'

const MINUTES: (15 | 30 | 60)[] = [15, 30, 60]
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']
const TOOL_LABEL: Record<string, string> = { focus: '집중', breath: '호흡', journal: '일기' }

function daysSummary(days: number[]): string {
  const sorted = [...days].sort((a, b) => a - b)
  if (sorted.length === 7) return '매일'
  if (sorted.join(',') === '1,2,3,4,5') return '평일'
  if (sorted.join(',') === '0,6') return '주말'
  return sorted.map((d) => WEEKDAY[d]!).join(' ')
}

const HEADINGS = [
  '66일 뒤, 무엇이 달라져 있으면 좋을까요?',
  '어떤 영역을 먼저 다듬고 싶으세요?',
  '하루에 얼마나 쓸 수 있으세요?',
  '지금 습관은 어떤 편이세요?',
  '주말은 쉬는 편이 좋으세요?',
  '확인하고 시작하세요',
]

export function Onboarding() {
  const startProgram = useStore((s) => s.startProgram)
  const [step, setStep] = useState(0)
  const [goal, setGoal] = useState('')
  const [focusStats, setFocusStats] = useState<StatKey[]>([])
  const [minutes, setMinutes] = useState<(15 | 30 | 60) | null>(null)
  const [level, setLevel] = useState<'start' | 'steady' | null>(null)
  const [weekendRest, setWeekendRest] = useState<boolean | null>(null)
  const [review, setReview] = useState<QuestDraft[]>([])
  const [error, setError] = useState('')
  const headingRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    headingRef.current?.focus()
  }, [step])

  const answers: Answers | null =
    minutes && level && weekendRest !== null
      ? { goal: goal.trim(), focusStats, minutesPerDay: minutes, level, weekendRest }
      : null

  const goReview = () => {
    if (!answers) return
    setReview(generateQuests(answers))
    setError('')
    setStep(5)
  }

  const next = () => {
    if (step === 0) {
      if (!goal.trim()) {
        setError('목표를 입력해 주세요.')
        return
      }
      if (goal.trim().length > 60) {
        setError('목표는 60자까지 쓸 수 있어요.')
        return
      }
    } else if (step === 1) {
      if (focusStats.length === 0) {
        setError('영역을 한 개 이상 선택해 주세요.')
        return
      }
      if (focusStats.length > 3) {
        setError('영역은 세 개까지 선택할 수 있어요.')
        return
      }
    } else if (step === 2) {
      if (!minutes) {
        setError('하루 시간을 선택해 주세요.')
        return
      }
    } else if (step === 3) {
      if (!level) {
        setError('지금 습관을 선택해 주세요.')
        return
      }
    } else if (step === 4) {
      if (weekendRest === null) {
        setError('주말을 선택해 주세요.')
        return
      }
      goReview()
      return
    }
    setError('')
    setStep(step + 1)
  }

  const toggleStat = (key: StatKey) => {
    setFocusStats((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    )
    setError('')
  }

  const start = () => {
    if (!answers || review.length === 0) return
    startProgram(goal.trim(), review)
  }

  return (
    <div className="stack-lg">
      <h1 ref={headingRef} tabIndex={-1}>
        {HEADINGS[step]}
      </h1>
      <p className="muted small">{step === 5 ? '5 / 5' : `${step + 1} / 5`}</p>

      {step === 0 && (
        <fieldset className="field">
          <label htmlFor="onb-goal">목표</label>
          <input
            id="onb-goal"
            className="input"
            value={goal}
            maxLength={60}
            onChange={(e) => {
              setGoal(e.target.value)
              setError('')
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) next()
            }}
          />
          <p className="muted small">한 문장으로 적어 주세요. 60자까지 쓸 수 있어요.</p>
          {error && <p className="error" role="alert">{error}</p>}
        </fieldset>
      )}

      {step === 1 && (
        <fieldset className="field">
          <legend>다듬고 싶은 영역</legend>
          <div className="onb-chips">
            {STAT_KEYS.map((key) => {
              const selected = focusStats.includes(key)
              return (
                <div key={key} className="onb-chip-wrap">
                  <button
                    type="button"
                    className="chip"
                    aria-pressed={selected}
                    disabled={!selected && focusStats.length >= 3}
                    onClick={() => toggleStat(key)}
                  >
                    {STATS[key].label}
                  </button>
                  <p className="muted small">{STATS[key].hint}</p>
                </div>
              )
            })}
          </div>
          <p className="muted small">한 개부터 세 개까지 선택할 수 있어요.</p>
          {error && <p className="error" role="alert">{error}</p>}
        </fieldset>
      )}

      {step === 2 && (
        <fieldset className="field">
          <legend>하루에 쓸 시간</legend>
          <div className="onb-chips">
            {MINUTES.map((m) => (
              <button
                key={m}
                type="button"
                className="chip"
                aria-pressed={minutes === m}
                onClick={() => {
                  setMinutes(m)
                  setError('')
                }}
              >
                하루 {m}분
              </button>
            ))}
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </fieldset>
      )}

      {step === 3 && (
        <fieldset className="field">
          <legend>지금 습관</legend>
          <div className="onb-chips">
            <button
              type="button"
              className="chip"
              aria-pressed={level === 'start'}
              onClick={() => {
                setLevel('start')
                setError('')
              }}
            >
              잘 이어지지 않아요
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={level === 'steady'}
              onClick={() => {
                setLevel('steady')
                setError('')
              }}
            >
              이미 조금 이어지고 있어요
            </button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </fieldset>
      )}

      {step === 4 && (
        <fieldset className="field">
          <legend>주말</legend>
          <div className="onb-chips">
            <button
              type="button"
              className="chip"
              aria-pressed={weekendRest === true}
              onClick={() => {
                setWeekendRest(true)
                setError('')
              }}
            >
              주말은 쉬어요
            </button>
            <button
              type="button"
              className="chip"
              aria-pressed={weekendRest === false}
              onClick={() => {
                setWeekendRest(false)
                setError('')
              }}
            >
              주말도 해요
            </button>
          </div>
          {error && <p className="error" role="alert">{error}</p>}
        </fieldset>
      )}

      {step === 5 && (
        <>
          <ul className="onb-list">
            {review.map((q) => (
              <li key={q.title} className="onb-item">
                <div className="onb-item-text">
                  <p>{q.title}</p>
                  <p className="muted small">
                    {STATS[q.stat].label}, {daysSummary(q.days)}, {q.xp} XP
                    {q.tool
                      ? `, ${TOOL_LABEL[q.tool] ?? ''}${q.targetMin ? ` ${q.targetMin}분` : ''}`
                      : ''}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-quiet"
                  disabled={review.length <= 1}
                  onClick={() => setReview((prev) => prev.filter((r) => r.title !== q.title))}
                >
                  제외
                </button>
              </li>
            ))}
          </ul>
          <p className="muted small">최소 한 개는 남아야 해요.</p>
          {error && <p className="error" role="alert">{error}</p>}
        </>
      )}

      <div className="row">
        <button type="button" className="btn btn-quiet" disabled={step === 0} onClick={() => setStep(step - 1)}>
          이전
        </button>
        {step < 5 ? (
          <button type="button" className="btn" onClick={next}>
            다음
          </button>
        ) : (
          <button type="button" className="btn" disabled={review.length === 0} onClick={start}>
            66일 시작하기
          </button>
        )}
      </div>
    </div>
  )
}
