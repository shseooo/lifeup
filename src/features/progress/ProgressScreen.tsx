import { useState } from 'react'
import { dayKept, dayRatio, levelOf, plannedOn, statXp, streaks, totalXp } from '../../core/rules'
import { useStore, useToday } from '../../core/store'
import { STATS, STAT_KEYS, type DateKey } from '../../core/types'
import { monthGrid } from './month'
import './progress.css'

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

function partsOf(key: DateKey): { year: number; month: number; day: number } {
  const [year = 0, month = 0, day = 0] = key.split('-').map(Number)
  return { year, month, day }
}

function monthIndex(year: number, month0: number): number {
  return year * 12 + month0
}

export function ProgressScreen() {
  const data = useStore()
  const today = useToday()
  const initial = partsOf(today)
  const [viewYear, setViewYear] = useState(initial.year)
  const [viewMonth0, setViewMonth0] = useState(initial.month - 1)
  const [selected, setSelected] = useState<DateKey>(today)

  const logKeys = Object.keys(data.logs).sort()
  const earliest = logKeys.length > 0
    ? (data.program && data.program.startedOn < logKeys[0]! ? data.program.startedOn : logKeys[0]!)
    : (data.program?.startedOn ?? today)
  const earliestParts = partsOf(earliest)
  const todayParts = partsOf(today)
  const prevDisabled = monthIndex(viewYear, viewMonth0) <= monthIndex(earliestParts.year, earliestParts.month - 1)
  const nextDisabled = monthIndex(viewYear, viewMonth0) >= monthIndex(todayParts.year, todayParts.month - 1)

  const xp = totalXp(data)
  const levelInfo = levelOf(xp)
  const streakInfo = streaks(data, today)
  const stats = statXp(data)
  const maxStat = Math.max(...STAT_KEYS.map((key) => stats[key]), 0)

  const shiftMonth = (delta: number) => {
    const index = monthIndex(viewYear, viewMonth0) + delta
    setViewYear(Math.floor(index / 12))
    setViewMonth0(index % 12)
  }

  const selectedParts = partsOf(selected)
  const selectedLog = data.logs[selected]
  const selectedPlanned = plannedOn(data, selected)
  const doneIds = new Set(selectedLog?.done.map((quest) => quest.id) ?? [])
  const doneCount = selectedPlanned.filter((quest) => doneIds.has(quest.id)).length
  const penalty = selectedLog?.closed?.penalty ?? 0
  const selectedKept = dayKept(data, selected)

  return (
    <div className="stack-lg">
      <h1>성장</h1>

      <div>
        <p className="prog-line">레벨 {levelInfo.level}</p>
        <p className="prog-line">총 XP {xp}</p>
        <p className="prog-line">현재 연속 {streakInfo.current}일</p>
        <p className="prog-line">최장 연속 {streakInfo.best}일</p>
      </div>

      <div className="prog-stats">
        {STAT_KEYS.map((key) => {
          const value = stats[key]
          const width = maxStat === 0 ? 0 : (value / maxStat) * 100
          return (
            <div key={key} className="prog-stat">
              <div className="row between">
                <span>{STATS[key].label}</span>
                <span>{value} XP</span>
              </div>
              <div className="bar" role="progressbar" aria-label={STATS[key].label} aria-valuemin={0} aria-valuemax={maxStat} aria-valuenow={value}>
                <span style={{ width: `${width}%` }} />
              </div>
            </div>
          )
        })}
      </div>

      <div className="prog-calendar">
        <div className="prog-nav">
          <button type="button" className="btn btn-quiet" aria-label="이전 달" disabled={prevDisabled} onClick={() => shiftMonth(-1)}>
            이전 달
          </button>
          <h2>{viewYear}년 {viewMonth0 + 1}월</h2>
          <button type="button" className="btn btn-quiet" aria-label="다음 달" disabled={nextDisabled} onClick={() => shiftMonth(1)}>
            다음 달
          </button>
        </div>

        <div className="prog-grid" role="group" aria-label={`${viewYear}년 ${viewMonth0 + 1}월`}>
          {WEEKDAYS.map((weekday) => (
            <span key={weekday} className="prog-weekday">
              {weekday}
            </span>
          ))}
          {monthGrid(viewYear, viewMonth0).map((key, index) => {
            if (key === null) {
              return <span key={`empty-${index}`} className="prog-empty" aria-hidden="true" />
            }
            const parts = partsOf(key)
            if (key > today || key < earliest) {
              return (
                <span key={key} className="prog-future">
                  {parts.day}
                </span>
              )
            }
            const ratio = dayRatio(data, key)
            const kept = dayKept(data, key)
            const planned = plannedOn(data, key)
            const done = new Set(data.logs[key]?.done.map((quest) => quest.id) ?? [])
            const doneForDay = planned.filter((quest) => done.has(quest.id)).length
            const stateClass =
              ratio === null
                ? 'prog-rest'
                : ratio === 0
                  ? 'prog-none'
                  : kept === true
                    ? 'prog-kept'
                    : key < today
                      ? 'prog-missed'
                      : 'prog-partial'
            const ariaLabel =
              ratio === null
                ? `${parts.month}월 ${parts.day}일, 쉬는 날`
                : `${parts.month}월 ${parts.day}일, ${planned.length}개 중 ${doneForDay}개 완료`
            return (
              <button
                key={key}
                type="button"
                className={`prog-day ${stateClass}${selected === key ? ' prog-selected' : ''}`}
                aria-label={ariaLabel}
                aria-pressed={selected === key}
                onClick={() => setSelected(key)}
              >
                <span className="prog-num">{parts.day}</span>
                <span className="prog-fill" style={{ height: `${ratio === null ? 0 : ratio * 100}%` }} aria-hidden="true" />
                {kept === true && <span className="prog-mark" aria-hidden="true">✓</span>}
                {kept === false && key < today && <span className="prog-mark" aria-hidden="true">×</span>}
              </button>
            )
          })}
        </div>
      </div>

      <div className="prog-detail">
        <h2>{selectedParts.month}월 {selectedParts.day}일</h2>
        {selectedPlanned.length === 0 ? (
          <p className="muted">쉬는 날이에요.</p>
        ) : (
          <>
            <p>{selectedPlanned.length}개 중 {doneCount}개 완료</p>
            <ul className="prog-quest-list">
            {selectedPlanned.map((quest) => {
              const done = doneIds.has(quest.id)
              return (
                <li key={quest.id} className={done ? 'prog-quest' : 'prog-quest prog-pending'}>
                  <span>{quest.title}</span>
                  <span>{done ? '완료' : '미완료'}</span>
                </li>
              )
            })}
            </ul>
          </>
        )}
        <p>집중 {selectedLog?.focusMin ?? 0}분</p>
        <p>호흡 {selectedLog?.breathMin ?? 0}분</p>
        {penalty > 0 && <p>패널티 {penalty} XP</p>}
        {selectedLog?.journal.trim() ? <p className="prog-journal">{selectedLog.journal}</p> : null}
        {selected < today && selectedKept === true && <p className="muted">하루를 유지했어요.</p>}
        {selected < today && selectedKept === false && <p className="muted">하루를 채우지 못했어요.</p>}
      </div>
    </div>
  )
}
