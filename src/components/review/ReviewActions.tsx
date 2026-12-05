import { FlipIcon, TargetIcon } from '../common/Icons'

export interface ReviewActionsProps {
  currentPly: number
  totalPlies: number
  showBestMove: boolean
  canNext: boolean
  onFlip: () => void
  onToggleBestMove: () => void
  onNext: () => void
}

export function ReviewActions({
  currentPly,
  totalPlies,
  showBestMove,
  canNext,
  onFlip,
  onToggleBestMove,
  onNext,
}: ReviewActionsProps) {
  return (
    <div className="review-actions">
      <div className="review-actions-left">
        <button
          type="button"
          className="action-ghost"
          onClick={onFlip}
          aria-label="Flip board"
          title="Flip board"
        >
          <FlipIcon size={17} />
          <span>Flip</span>
        </button>
        <button
          type="button"
          className={`action-ghost ${showBestMove ? 'is-on' : ''}`}
          onClick={onToggleBestMove}
          aria-pressed={showBestMove}
          title="Show the engine's best move in this position"
        >
          <TargetIcon size={17} />
          <span>Best move</span>
        </button>
      </div>

      <div className="review-actions-right">
        <span className="action-progress">
          {currentPly} / {totalPlies}
        </span>
        <button
          type="button"
          className="btn btn-primary action-next"
          onClick={onNext}
          disabled={!canNext}
        >
          Next
        </button>
      </div>
    </div>
  )
}
