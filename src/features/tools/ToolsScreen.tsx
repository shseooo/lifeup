import { useEffect, useRef, useState } from 'react'
import { useStore, useToday } from '../../core/store'
import type { ActiveTimer } from '../../core/types'
import { breathPhase, elapsedMin, formatClock, remainingSec } from './time'
import './tools.css'

function createAudioContext(): AudioContext | null {
  try {
    if (typeof AudioContext === 'undefined') return null
    return new AudioContext()
  } catch {
    return null
  }
}

function playTone(ctx: AudioContext | null): void {
  if (!ctx) return
  try {
    if (ctx.state === 'suspended') void ctx.resume()
    const oscillator = ctx.createOscillator()
    const gain = ctx.createGain()
    oscillator.type = 'sine'
    oscillator.frequency.value = 440
    gain.gain.value = 0.05
    oscillator.connect(gain)
    gain.connect(ctx.destination)
    oscillator.start()
    oscillator.stop(ctx.currentTime + 0.6)
  } catch {
    // Failures are ignored.
  }
}

type WakeLockLike = { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> }

function RunningView({
  timer,
  audioRef,
  onComplete,
}: {
  timer: ActiveTimer
  audioRef: React.RefObject<AudioContext | null>
  onComplete: (minutes: number) => void
}) {
  const finishTimer = useStore((s) => s.finishTimer)
  const cancelTimer = useStore((s) => s.cancelTimer)
  const [, setTick] = useState(0)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [reducedMotion] = useState(
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 250)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (remainingSec(timer, Date.now()) > 0) return
    const current = useStore.getState().timer
    if (!current || current.startedAt !== timer.startedAt) return
    if (document.visibilityState === 'visible') playTone(audioRef.current)
    onComplete(timer.minutes)
    finishTimer(timer.minutes)
  }) // No dependency list: this must be checked on every tick.

  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null
    let unmounted = false
    const requestLock = () => {
      const wakeLock = (navigator as unknown as { wakeLock?: WakeLockLike }).wakeLock
      if (!wakeLock) return
      try {
        wakeLock.request('screen').then((sentinel) => {
          lock = sentinel
          if (unmounted) return sentinel.release()
          return undefined
        }).catch(() => {
          // Rejections are ignored.
        })
      } catch {
        // Rejections are ignored.
      }
    }
    requestLock()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') requestLock()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      unmounted = true
      document.removeEventListener('visibilitychange', onVisibility)
      if (lock) {
        try {
          lock.release().catch(() => {
            // Rejections are ignored.
          })
        } catch {
          // Rejections are ignored.
        }
      }
    }
  }, [])

  const now = Date.now()
  const remaining = remainingSec(timer, now)
  const elapsed = elapsedMin(timer, now)
  const phase = breathPhase((now - timer.startedAt) / 1000)
  const title = timer.kind === 'focus' ? '집중 타이머' : '호흡'

  return (
    <div className="stack-lg tool-run">
      <h1>{title}</h1>
      <p className="display tool-clock">{formatClock(remaining)}</p>
      {timer.kind === 'breath' && (
        <>
          <div
            className="tool-circle"
            style={{ transform: `scale(${reducedMotion ? 1 : 0.35 + 0.65 * phase.scale})` }}
            aria-hidden="true"
          />
          <p className="tool-phase">{phase.label}</p>
        </>
      )}
      <div className="stack">
        <button
          className="btn"
          disabled={elapsed < 1}
          onClick={() => {
            onComplete(elapsed)
            finishTimer(elapsed)
          }}
        >
          여기까지 기록하기
        </button>
        {confirmCancel ? (
          <>
            <p className="muted">취소하면 기록하지 않아요. 정말 취소할까요?</p>
            <button
              className="btn btn-quiet"
              onClick={() => {
                setConfirmCancel(false)
                cancelTimer()
              }}
            >
              취소
            </button>
            <button className="btn btn-quiet" onClick={() => setConfirmCancel(false)}>
              계속하기
            </button>
          </>
        ) : (
          <button className="btn btn-quiet" onClick={() => setConfirmCancel(true)}>
            취소
          </button>
        )}
      </div>
    </div>
  )
}

function JournalSection() {
  const today = useToday()
  const saveJournal = useStore((s) => s.saveJournal)
  const [text, setText] = useState(() => useStore.getState().logs[today]?.journal ?? '')
  const [saved, setSaved] = useState(false)
  const textRef = useRef(text)
  const dirtyRef = useRef(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const prevTodayRef = useRef(today)

  const clearPending = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const saveNow = () => {
    clearPending()
    if (!dirtyRef.current) return
    saveJournal(textRef.current, prevTodayRef.current)
    dirtyRef.current = false
    setSaved(true)
  }

  useEffect(() => {
    if (prevTodayRef.current === today) return
    const newJournal = useStore.getState().logs[today]?.journal ?? ''
    clearPending()
    if (dirtyRef.current) {
      saveJournal(textRef.current, prevTodayRef.current)
      dirtyRef.current = false
    }
    prevTodayRef.current = today
    textRef.current = newJournal
    setText(newJournal)
    setSaved(false)
  }, [today, saveJournal])

  useEffect(() => {
    return () => {
      clearPending()
      if (dirtyRef.current) {
        saveJournal(textRef.current, prevTodayRef.current)
        dirtyRef.current = false
      }
    }
  }, [saveJournal])

  return (
    <section aria-label="일기" className="stack">
      <h2>일기</h2>
      <div className="field">
        <label htmlFor="tool-journal">오늘을 한 줄이라도 남겨 보세요</label>
        <textarea
          id="tool-journal"
          className="input"
          value={text}
          onChange={(event) => {
            const value = event.target.value
            textRef.current = value
            dirtyRef.current = true
            setText(value)
            setSaved(false)
            clearPending()
            timerRef.current = setTimeout(() => {
              timerRef.current = null
              saveJournal(value, prevTodayRef.current)
              dirtyRef.current = false
              setSaved(true)
            }, 600)
          }}
          onBlur={saveNow}
        />
      </div>
      {saved && (
        <p role="status" className="muted">
          저장했어요
        </p>
      )}
    </section>
  )
}

export function ToolsScreen() {
  const timer = useStore((s) => s.timer)
  const logs = useStore((s) => s.logs)
  const today = useToday()
  const startTimer = useStore((s) => s.startTimer)
  const [focusChip, setFocusChip] = useState(25)
  const [focusInput, setFocusInput] = useState('')
  const [breathMinutes, setBreathMinutes] = useState(3)
  const [completed, setCompleted] = useState<{ minutes: number } | null>(null)
  const audioRef = useRef<AudioContext | null>(null)

  const focusEffective: number | null =
    focusInput === ''
      ? focusChip
      : (() => {
          const value = Number(focusInput)
          return Number.isInteger(value) && value >= 1 && value <= 180 ? value : null
        })()

  const start = (kind: ActiveTimer['kind'], minutes: number) => {
    audioRef.current ??= createAudioContext()
    setCompleted(null)
    startTimer(kind, minutes)
  }

  if (timer) {
    return (
      <RunningView
        timer={timer}
        audioRef={audioRef}
        onComplete={(minutes) => setCompleted({ minutes })}
      />
    )
  }

  return (
    <div className="stack-lg">
      <h1>도구</h1>
      {completed && (
        <p role="status">
          {completed.minutes}분을 기록했어요.
        </p>
      )}
      <div className="stack">
        <p>오늘 집중 {logs[today]?.focusMin ?? 0}분</p>
        <p>오늘 호흡 {logs[today]?.breathMin ?? 0}분</p>
      </div>
      <section aria-label="집중 타이머" className="stack">
        <h2>집중 타이머</h2>
        <div className="tool-chips">
          {[15, 25, 50].map((minutes) => (
            <button
              key={minutes}
              className="chip"
              aria-pressed={focusEffective === minutes}
              onClick={() => {
                setFocusChip(minutes)
                setFocusInput('')
              }}
            >
              {minutes}분
            </button>
          ))}
        </div>
        <div className="field">
          <label htmlFor="tool-focus-min">직접 입력 (분)</label>
          <input
            id="tool-focus-min"
            className="input"
            type="number"
            min={1}
            max={180}
            inputMode="numeric"
            value={focusInput}
            onChange={(event) => setFocusInput(event.target.value)}
          />
        </div>
        <button
          className="btn"
          disabled={focusEffective === null}
          onClick={() => {
            if (focusEffective !== null) start('focus', focusEffective)
          }}
        >
          시작
        </button>
      </section>
      <section aria-label="호흡" className="stack">
        <h2>호흡</h2>
        <div className="tool-chips">
          {[3, 5].map((minutes) => (
            <button
              key={minutes}
              className="chip"
              aria-pressed={breathMinutes === minutes}
              onClick={() => setBreathMinutes(minutes)}
            >
              {minutes}분
            </button>
          ))}
        </div>
        <button className="btn" onClick={() => start('breath', breathMinutes)}>
          시작
        </button>
      </section>
      <JournalSection />
    </div>
  )
}
