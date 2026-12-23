import { useRef, useState } from 'react'
import { parseBackup, serialize } from '../../core/backup'
import { useStore, useToday } from '../../core/store'
import type { AppData, QuestDraft } from '../../core/types'
import { go } from '../../ui/nav'
import './settings.css'

type ShareNavigator = Navigator & {
  canShare?: (data: { files: File[] }) => boolean
  share?: (data: { files: File[] }) => Promise<void>
}

function dayStartLabel(hour: number): string {
  if (hour === 0) return '자정'
  if (hour === 12) return '정오'
  return `오전 ${hour}시`
}

export function SettingsScreen() {
  const data = useStore()
  const today = useToday()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [pendingBackup, setPendingBackup] = useState<AppData | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const [goal, setGoal] = useState(data.program?.goal ?? '')
  const [goalError, setGoalError] = useState<string | null>(null)
  const [programOpen, setProgramOpen] = useState(false)
  const [resetOpen, setResetOpen] = useState(false)
  const [resetText, setResetText] = useState('')

  const handleExport = async () => {
    setExportError(null)
    try {
      const payload = serialize(useStore.getState())
      const file = new File([payload], `lifeup-${today}.json`, {
        type: 'application/json',
      })
      const nav = navigator as ShareNavigator
      if (nav.canShare?.({ files: [file] }) && nav.share) {
        await nav.share({ files: [file] })
        return
      }
      const url = URL.createObjectURL(new Blob([payload], { type: 'application/json' }))
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = file.name
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      // Safari starts the download after this task, so the URL must outlive it.
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      setExportError('내보내기에 실패했어요.')
    }
  }

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    setImportError(null)
    setPendingBackup(null)
    if (!file) {
      if (fileInputRef.current) fileInputRef.current.value = ''
      return
    }
    try {
      setPendingBackup(parseBackup(await file.text()))
    } catch (error) {
      setImportError(error instanceof Error ? error.message : '가져오기에 실패했어요.')
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  const handleNewProgram = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!goal.trim()) {
      setGoalError('목표를 입력하세요.')
      return
    }
    setGoalError(null)
    const drafts: QuestDraft[] = data.quests
      .filter((quest) => !quest.archivedOn)
      .map((quest) => ({
        title: quest.title,
        stat: quest.stat,
        days: quest.days,
        xp: quest.xp,
        ...(quest.tool ? { tool: quest.tool } : {}),
        ...(quest.targetMin !== undefined ? { targetMin: quest.targetMin } : {}),
      }))
    data.startProgram(goal.trim(), drafts)
    go('today')
  }

  return (
    <div className="stack-lg">
      <h1>설정</h1>

      <section className="set-section" aria-label="하루 시작 시각">
        <h2><label htmlFor="set-day-start">하루 시작 시각</label></h2>
        <p>이 시각 전까지는 전날로 기록해요.</p>
        <div className="field">
          <select
            id="set-day-start"
            className="input"
            value={data.settings.dayStartHour}
            onChange={(event) => data.updateSettings({ dayStartHour: Number(event.target.value) })}
          >
            {Array.from({ length: 13 }, (_, hour) => (
              <option key={hour} value={hour}>
                {dayStartLabel(hour)}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="set-section" aria-label="하드 모드">
        <h2>하드 모드</h2>
        <button
          type="button"
          className="set-toggle"
          aria-pressed={data.settings.hardMode}
          onClick={() => data.updateSettings({ hardMode: !data.settings.hardMode })}
        >
          하드 모드
        </button>
        <p>{data.settings.hardMode ? '현재: 켜짐' : '현재: 꺼짐'}</p>
        <p>
          하드 모드에서는 퀘스트를 모두 완료해야 하루가 유지되고, 하루가 끝날 때 미완료 퀘스트 하나마다
          XP의 절반을 잃습니다. 오늘과 이후의 날짜에 적용됩니다.
        </p>
      </section>

      <section className="set-section" aria-label="백업">
        <h2>백업</h2>
        <p>데이터는 이 기기에만 저장됩니다.</p>
        <button type="button" className="btn" onClick={() => void handleExport()}>
          내보내기
        </button>
        {exportError && (
          <p role="alert" className="error">
            {exportError}
          </p>
        )}
        <div className="field">
          <label htmlFor="set-backup-file">가져오기</label>
          <input
            ref={fileInputRef}
            id="set-backup-file"
            className="set-file"
            type="file"
            accept=".json,application/json"
            onChange={(event) => void handleImportFile(event)}
          />
        </div>
        {importError && (
          <p role="alert" className="error">
            {importError}
          </p>
        )}
        {pendingBackup && (
          <div className="set-confirm">
            <p>
              가져온 파일에는 {Object.keys(pendingBackup.logs).length}일의 기록이 있어요. 현재 데이터가 이
              기록으로 대체됩니다.
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                data.replaceAll(pendingBackup)
                setGoal(pendingBackup.program?.goal ?? '')
                setPendingBackup(null)
                setImportError(null)
              }}
            >
              대체하기
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => setPendingBackup(null)}>
              취소
            </button>
          </div>
        )}
      </section>

      <section className="set-section" aria-label="새 66일 시작">
        <h2>새 66일 시작</h2>
        <p>기록과 XP는 그대로 유지되고, 오늘부터 1일째로 시작합니다.</p>
        {!programOpen && (
          <button type="button" className="btn btn-quiet" onClick={() => setProgramOpen(true)}>
            새 66일 준비하기
          </button>
        )}
        {programOpen && <form className="set-confirm" onSubmit={handleNewProgram}>
          <div className="field">
            <label htmlFor="set-new-goal">새 목표</label>
            <input
              id="set-new-goal"
              className="input"
              type="text"
              required
              maxLength={60}
              value={goal}
              onChange={(event) => setGoal(event.target.value)}
            />
            {goalError && (
              <p className="error">{goalError}</p>
            )}
          </div>
          <button type="submit" className="btn btn-wide">
            새 66일 시작
          </button>
          <button type="button" className="btn btn-quiet" onClick={() => setProgramOpen(false)}>
            취소
          </button>
        </form>}
      </section>

      <section className="set-section" aria-label="모두 지우기">
        <h2>모두 지우기</h2>
        {!resetOpen && (
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => {
              setResetText('')
              setResetOpen(true)
            }}
          >
            모두 지우기
          </button>
        )}
        {resetOpen && (
          <div className="set-confirm">
            <p>모든 기록과 XP가 지워집니다. 지우려면 아래에 지우기를 입력하세요.</p>
            <div className="field">
              <label htmlFor="set-reset-word">지우기</label>
              <input
                id="set-reset-word"
                className="input"
                type="text"
                value={resetText}
                onChange={(event) => setResetText(event.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-danger"
              disabled={resetText !== '지우기'}
              onClick={() => {
                data.resetAll()
                setResetText('')
                setResetOpen(false)
              }}
            >
              지우기
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => setResetOpen(false)}>
              취소
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
