import { useState } from 'react'
import { STATS, STAT_KEYS, type QuestDraft, type QuestXp, type StatKey, type ToolKind } from '../../core/types'
import './quests.css'

type ToolChoice = ToolKind | 'none'
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']
const XP_OPTIONS: { xp: QuestXp; label: string }[] = [
  { xp: 10, label: '10 쉬움' },
  { xp: 20, label: '20 보통' },
  { xp: 30, label: '30 어려움' },
]
const TOOL_OPTIONS: { value: ToolChoice; label: string }[] = [
  { value: 'none', label: '없음' },
  { value: 'focus', label: '집중' },
  { value: 'breath', label: '호흡' },
  { value: 'journal', label: '일기' },
]

interface Props {
  initial?: QuestDraft
  submitLabel: string
  onSubmit(d: QuestDraft): void
  onCancel(): void
}

export function QuestForm({ initial, submitLabel, onSubmit, onCancel }: Props) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [stat, setStat] = useState<StatKey>(initial?.stat ?? 'body')
  const [days, setDays] = useState<number[]>(initial?.days ?? [0, 1, 2, 3, 4, 5, 6])
  const [xp, setXp] = useState<QuestXp>(initial?.xp ?? 10)
  const [tool, setTool] = useState<ToolChoice>(initial?.tool ?? 'none')
  const [targetMin, setTargetMin] = useState<string>(initial?.targetMin ? String(initial.targetMin) : '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  const showTarget = tool === 'focus' || tool === 'breath'

  const submit = () => {
    const nextErrors: Record<string, string> = {}
    const trimmed = title.trim()
    if (!trimmed) nextErrors.title = '제목을 입력해 주세요.'
    if (trimmed.length > 40) nextErrors.title = '제목은 40자까지 쓸 수 있어요.'
    if (days.length === 0) nextErrors.days = '요일을 한 개 이상 선택해 주세요.'
    let parsed: number | undefined
    if (showTarget) {
      if (!/^\d+$/.test(targetMin.trim())) {
        nextErrors.targetMin = '목표 분을 입력해 주세요.'
      } else {
        parsed = Number(targetMin.trim())
        if (!Number.isInteger(parsed) || parsed < 1 || parsed > 180) {
          nextErrors.targetMin = '목표 분은 1부터 180 사이의 정수여야 해요.'
        }
      }
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors)
      return
    }
    const draft: QuestDraft = { title: trimmed, stat, days: [...days].sort((a, b) => a - b), xp }
    if (tool !== 'none') {
      draft.tool = tool
      if (showTarget && parsed !== undefined) draft.targetMin = parsed
    }
    onSubmit(draft)
  }

  const toggleDay = (day: number) => {
    setDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]))
    setErrors((prev) => ({ ...prev, days: '' }))
  }

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
    >
      <fieldset className="field">
        <label htmlFor="quest-title">제목</label>
        <input
          id="quest-title"
          className="input"
          value={title}
          maxLength={40}
          onChange={(e) => {
            setTitle(e.target.value)
            setErrors((prev) => ({ ...prev, title: '' }))
          }}
        />
        {errors.title && <p className="error" role="alert">{errors.title}</p>}
      </fieldset>

      <fieldset className="field">
        <legend>영역</legend>
        <div className="quest-chips">
          {STAT_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="chip"
              aria-pressed={stat === key}
              onClick={() => setStat(key)}
            >
              {STATS[key].label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>요일</legend>
        <div className="quest-days">
          {WEEKDAY.map((label, day) => (
            <button
              key={label}
              type="button"
              className="chip"
              aria-pressed={days.includes(day)}
              onClick={() => toggleDay(day)}
            >
              {label}
            </button>
          ))}
        </div>
        {errors.days && <p className="error" role="alert">{errors.days}</p>}
      </fieldset>

      <fieldset className="field">
        <legend>XP</legend>
        <div className="quest-chips">
          {XP_OPTIONS.map((option) => (
            <button
              key={option.xp}
              type="button"
              className="chip"
              aria-pressed={xp === option.xp}
              onClick={() => setXp(option.xp)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>연결 도구</legend>
        <div className="quest-chips">
          {TOOL_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className="chip"
              aria-pressed={tool === option.value}
              onClick={() => {
                setTool(option.value)
                if (option.value !== 'focus' && option.value !== 'breath') setTargetMin('')
                setErrors((prev) => ({ ...prev, targetMin: '' }))
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      </fieldset>

      {showTarget && (
        <fieldset className="field">
          <label htmlFor="quest-target">목표 분</label>
          <input
            id="quest-target"
            className="input"
            inputMode="numeric"
            value={targetMin}
            onChange={(e) => {
              setTargetMin(e.target.value)
              setErrors((prev) => ({ ...prev, targetMin: '' }))
            }}
          />
          <p className="muted small">1부터 180 사이의 정수를 입력하세요.</p>
          {errors.targetMin && <p className="error" role="alert">{errors.targetMin}</p>}
        </fieldset>
      )}

      <div className="row">
        <button type="button" className="btn btn-quiet" onClick={onCancel}>
          취소
        </button>
        <button type="submit" className="btn">
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
