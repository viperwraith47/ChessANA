import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import { formatEval, whiteWinPercent } from '../../analysis/evalMath'
import type { NumericEval } from '../../analysis/types'

export interface EvalBarProps {
  evaluation: NumericEval | null
}

/** The slim vertical evaluation strip beside the board in Move Review. */
export function EvalBar({ evaluation }: EvalBarProps) {
  const share = evaluation ? whiteWinPercent(evaluation, MOVE_CLASSIFICATION_CONFIG) : 50
  const safeShare = Math.max(2, Math.min(98, share))
  const label = evaluation ? formatEval(evaluation) : '—'
  const title = evaluation
    ? `Evaluation ${label}, White winning chances ${Math.round(share)} percent`
    : 'Evaluation not available yet'

  return (
    <>
      <span className="rv-eval-chip" title={title}>
        {label}
      </span>
      <div className="rv-evalbar" role="img" aria-label={title}>
        <div className="rv-evalbar-white" style={{ height: `${safeShare}%` }} />
      </div>
    </>
  )
}
