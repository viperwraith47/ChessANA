import { bestAlternative, coachBody, coachHeadline } from '../../analysis/coach'
import { formatEval } from '../../analysis/evalMath'
import type { MoveAnalysis, NumericEval } from '../../analysis/types'
import type { ReviewStatus } from '../../hooks/useChessReview'
import { BookIcon, InfoIcon } from '../common/Icons'
import { ClassificationBadge } from '../common/ClassificationBadge'
import { CoachAvatar } from '../common/CoachAvatar'

export interface CoachBubbleProps {
  record: MoveAnalysis | null
  currentPly: number
  evaluation: NumericEval | null
  status: ReviewStatus
  totalPlies: number
}

export function CoachBubble({
  record,
  currentPly,
  evaluation,
  status,
  totalPlies,
}: CoachBubbleProps) {
  const alternative = record ? bestAlternative(record) : null
  const headline = record
    ? coachHeadline(record)
    : currentPly === 0
      ? 'Starting position'
      : 'No verdict for this move'
  const body = record
    ? coachBody(record)
    : currentPly === 0
                ? "Step forward to see Stockfish's verdict on the first move."
      : status === 'cancelled'
        ? 'Analysis stopped before this move was reached. Re-analyse from the report to grade it.'
        : totalPlies === 0
          ? 'This game has no moves to review.'
          : 'This move has not been analysed yet.'

  return (
    <section className="coach-row review-coach" aria-live="polite">
      <CoachAvatar />
      <div className="coach-bubble">
        <div className="coach-bubble-head">
          {record ? (
            <span aria-hidden="true">
              <ClassificationBadge classification={record.classification} size="md" />
            </span>
          ) : (
            <span className="coach-neutral-icon" aria-hidden="true">
              <BookIcon size={16} />
            </span>
          )}
          <h2 className="coach-title">{headline}</h2>
          <span
            className="coach-eval"
            title={evaluation ? `Evaluation ${formatEval(evaluation)} from White's side` : undefined}
          >
            {evaluation ? formatEval(evaluation) : '—'}
          </span>
        </div>
        <p className="coach-text">{body}</p>
        {alternative && (
          <p className="coach-best">
            <InfoIcon size={14} />
            {alternative}
          </p>
        )}
      </div>
    </section>
  )
}
