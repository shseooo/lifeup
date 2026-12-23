import { useState } from 'react'
import { useStore } from '../../core/store'
import { STATS, type Quest, type QuestDraft } from '../../core/types'
import { go } from '../../ui/nav'
import { QuestForm } from './QuestForm'
import './quests.css'

const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토']
const TOOL_LABEL: Record<string, string> = { focus: '집중', breath: '호흡', journal: '일기' }

function daysSummary(days: number[]): string {
  const sorted = [...days].sort((a, b) => a - b)
  if (sorted.length === 7) return '매일'
  if (sorted.join(',') === '1,2,3,4,5') return '평일'
  if (sorted.join(',') === '0,6') return '주말'
  return sorted.map((d) => WEEKDAY[d]!).join(' ')
}

function toDraft(q: Quest): QuestDraft {
  const draft: QuestDraft = { title: q.title, stat: q.stat, days: [...q.days], xp: q.xp }
  if (q.tool) draft.tool = q.tool
  if (q.targetMin !== undefined) draft.targetMin = q.targetMin
  return draft
}

type Editing = { kind: 'add' } | { kind: 'edit'; id: string; initial: QuestDraft } | null

export function QuestsScreen() {
  const quests = useStore((s) => s.quests)
  const addQuest = useStore((s) => s.addQuest)
  const updateQuest = useStore((s) => s.updateQuest)
  const archiveQuest = useStore((s) => s.archiveQuest)
  const [editing, setEditing] = useState<Editing>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)
  const active = quests.filter((q) => !q.archivedOn)

  return (
    <div className="stack-lg">
      <h1>퀘스트 편집</h1>
      <p className="muted">퀘스트를 삭제해도 지난 기록은 그대로 남습니다.</p>

      <button type="button" className="btn" onClick={() => setEditing({ kind: 'add' })}>
        퀘스트 추가
      </button>

      {editing?.kind === 'add' && (
        <QuestForm
          submitLabel="추가하기"
          onSubmit={(draft) => {
            addQuest(draft)
            setEditing(null)
          }}
          onCancel={() => setEditing(null)}
        />
      )}

      {active.length === 0 ? (
        <p className="muted">아직 퀘스트가 없어요.</p>
      ) : (
        <ul className="quest-list">
          {active.map((q) => (
            <li key={q.id} className="quest-row">
              <div className="quest-info">
                <p>{q.title}</p>
                <p className="muted small">
                  {STATS[q.stat].label}, {daysSummary(q.days)}, {q.xp} XP
                  {q.tool
                    ? `, ${TOOL_LABEL[q.tool] ?? ''}${q.targetMin ? ` ${q.targetMin}분` : ''}`
                    : ''}
                </p>
              </div>
              {editing?.kind === 'edit' && editing.id === q.id ? (
                <QuestForm
                  initial={editing.initial}
                  submitLabel="저장하기"
                  onSubmit={(draft) => {
                    updateQuest(q.id, draft)
                    setEditing(null)
                  }}
                  onCancel={() => setEditing(null)}
                />
              ) : confirmId === q.id ? (
                <div className="quest-confirm">
                  <p>정말 삭제할까요?</p>
                  <div className="quest-confirm-actions">
                    <button type="button" className="btn btn-danger" onClick={() => { archiveQuest(q.id); setConfirmId(null) }}>
                      삭제하기
                    </button>
                    <button type="button" className="btn btn-quiet" onClick={() => setConfirmId(null)}>
                      취소
                    </button>
                  </div>
                </div>
              ) : (
                <div className="row">
                  <button type="button" className="btn btn-quiet" onClick={() => setEditing({ kind: 'edit', id: q.id, initial: toDraft(q) })}>
                    수정
                  </button>
                  <button type="button" className="btn btn-quiet" onClick={() => setConfirmId(q.id)}>
                    삭제
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <button type="button" className="btn btn-quiet" onClick={() => go('today')}>
        오늘로 돌아가기
      </button>
    </div>
  )
}
