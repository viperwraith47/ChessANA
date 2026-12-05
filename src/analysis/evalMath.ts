import type { EngineScore, NumericEval, Color } from './types'
import type { MoveClassificationConfig } from './classificationConfig'

/** Mate is mapped to a huge centipawn value so normal arithmetic keeps working. */
export const MATE_CP = 10_000

/** Convert a raw UCI score (side-to-move point of view) into numeric form, keeping that POV. */
export function scoreToNumeric(score: EngineScore): NumericEval {
  if (score.type === 'cp') return { cp: score.value, mate: null }
  if (score.value === 0) {
    // UCI "mate 0" means the side to move is already checkmated.
    return { cp: -MATE_CP, mate: 0 }
  }
  const distance = Math.abs(score.value)
  const cp = MATE_CP - distance * 10
  return { cp: score.value > 0 ? cp : -cp, mate: score.value }
}

/** Score POV -> White POV. */
export function toWhiteEval(score: EngineScore, sideToMove: Color): NumericEval {
  const numeric = scoreToNumeric(score)
  return sideToMove === 'w' ? numeric : flipEval(numeric)
}

/** Flip the point of view of a numeric evaluation. */
export function flipEval(evaluation: NumericEval): NumericEval {
  return {
    cp: -evaluation.cp,
    // Mate 0 stays 0: mate is on the board, and `cp` carries who delivered it.
    mate: evaluation.mate === null ? null : -evaluation.mate,
  }
}

/** Convert a White-POV evaluation to a player's point of view. */
export function toColorEval(whiteEval: NumericEval, color: Color): NumericEval {
  return color === 'w' ? whiteEval : flipEval(whiteEval)
}

export function evalLoss(beforeMover: NumericEval, afterMover: NumericEval): number {
  return Math.max(0, Math.round(beforeMover.cp - afterMover.cp))
}

/** Win probability for the side whose point of view the evaluation is in. */
export function winPercentFromPov(evaluation: NumericEval, config: MoveClassificationConfig): number {
  if (evaluation.mate !== null) {
    return evaluation.cp > 0 ? 100 : 0
  }
  const cp = Math.max(-2000, Math.min(2000, evaluation.cp))
  const raw = 50 + 50 * (2 / (1 + Math.exp(-config.accuracy.winPercentScale * cp)) - 1)
  return Math.max(0, Math.min(100, raw))
}

/** Win probability for White, used by the eval bar and graph. */
export function whiteWinPercent(whiteEval: NumericEval, config: MoveClassificationConfig): number {
  return winPercentFromPov(whiteEval, config)
}

export function moveAccuracy(winBefore: number, winAfter: number, config: MoveClassificationConfig): number {
  if (winAfter >= winBefore) return 100
  const drop = winBefore - winAfter
  const raw =
    config.accuracy.curveScale * Math.exp(-config.accuracy.curveDecay * drop) +
    config.accuracy.curveOffset +
    config.accuracy.uncertaintyBonus
  return Math.max(0, Math.min(100, raw))
}

/** Format a White-POV evaluation for display: +0.42, -1.30, M3, M-2, #. */
export function formatEval(whiteEval: NumericEval): string {
  if (whiteEval.mate !== null) {
    if (whiteEval.mate === 0) return '#'
    return `M${whiteEval.mate}`
  }
  const pawns = whiteEval.cp / 100
  if (Math.abs(pawns) < 0.005) return '0.00'
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(2)}`
}

/** Short form for the move list: +0.4, -1.2, M3. */
export function formatEvalCompact(whiteEval: NumericEval): string {
  if (whiteEval.mate !== null) return whiteEval.mate === 0 ? '#' : `M${whiteEval.mate}`
  const pawns = whiteEval.cp / 100
  if (Math.abs(pawns) < 0.05) return '0.0'
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`
}

/** "0.4", used inside sentences (never negative). */
export function formatPawnAmount(cp: number): string {
  const pawns = Math.abs(cp) / 100
  if (pawns >= 100) return 'more than a queen'
  if (pawns >= 9) return 'about a queen'
  if (pawns >= 4.5) return 'about a rook'
  if (pawns >= 2.5) return 'about a piece'
  return pawns < 0.1 ? 'almost nothing' : pawns.toFixed(1)
}

