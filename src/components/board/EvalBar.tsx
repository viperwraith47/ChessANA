import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import { formatEval, whiteWinPercent } from '../../analysis/evalMath'
import type { NumericEval } from '../../analysis/types'

export interface EvalBarProps {
  evaluation: NumericEval | null
}

/** The horizontal evaluation bar used above the coach bubble in the review screen. */
export function EvalBar({ evaluation }: EvalBarProps) {
  const share = evaluation ? whiteWinPercent(evaluation, MOVE_CLASSIFICATION_CONFIG) : 50
  const safeShare = Math.max(2, Math.min(98, share))
  const label = evaluation ? formatEval(evaluation) : '—'
  const title = evaluation
    ? `Evaluation ${label}, White winning chances ${Math.round(share)} percent`
    : 'Evaluation not available yet'

  return (
    <div className="eval-line">
      <span className="eval-number">{label}</span>
      <div className="eval-strip" role="img" aria-label={title}>
        <div className="eval-strip-white" style={{ width: `${safeShare}%` }} />
        <div className="eval-strip-mid" />
      </div>
    </div>
  )
}
