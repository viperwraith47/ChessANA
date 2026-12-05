import { Chess, type Square } from 'chess.js'
import type { MoveClassificationConfig } from './classificationConfig'
import type { ClassificationKey, NumericEval, ParsedMove } from './types'

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20_000,
}

function cheapestPieceValue(chess: Chess, squares: Square[]): number {
  let cheapest = Infinity
  for (const square of squares) {
    const piece = chess.get(square)
    if (!piece) continue
    cheapest = Math.min(cheapest, PIECE_VALUES[piece.type] ?? 0)
  }
  return cheapest
}

/**
 * Heuristic material-sacrifice detector used to approximate Chess.com's
 * Brilliant category. It flags a move that lands a piece on a square where a
 * cheaper enemy piece can win it and the defence is insufficient.
 *
 * This is static and does not resolve pins or full exchange sequences, so it
 * can produce false positives. It is intentionally conservative.
 */
export function isMaterialSacrifice(
  fenAfter: string,
  move: ParsedMove,
  minSacrificeCp = 0,
): boolean {
  if (move.piece === 'k') return false

  let chess: Chess
  try {
    chess = new Chess(fenAfter)
  } catch {
    return false
  }

  const target = move.to as Square
  const movedPiece = chess.get(target)
  if (!movedPiece) return false

  const mover = movedPiece.color
  const opponent = mover === 'w' ? 'b' : 'w'
  const attackers = chess.attackers(target, opponent)
  if (attackers.length === 0) return false

  const defenders = chess.attackers(target, mover)
  const movedValue = PIECE_VALUES[movedPiece.type] ?? 0
  const capturedValue = move.captured ? (PIECE_VALUES[move.captured] ?? 0) : 0

  // A capture that wins at least the value of the capturing piece is not a sacrifice.
  if (capturedValue >= movedValue) return false

  const cheapestAttacker = cheapestPieceValue(chess, attackers)
  const cheapestDefender = defenders.length ? cheapestPieceValue(chess, defenders) : Infinity

  // The material genuinely at risk must meet the configured minimum.
  const materialAtRisk = movedValue - capturedValue
  if (materialAtRisk < minSacrificeCp) return false

  // The opponent must be able to win material with a cheaper piece than the one offered.
  return cheapestAttacker < movedValue && cheapestAttacker < cheapestDefender
}

export interface ClassifyMoveInput {
  move: ParsedMove
  isBook: boolean
  lossCp: number
  playedBest: boolean
  evalBeforeMover: NumericEval
  evalAfterMover: NumericEval
  secondBestGapCp: number | null
  fenAfter: string
  config: MoveClassificationConfig
}

/**
 * Classification precedence follows the concepts of Chess.com's Game Review:
 * Book → Missed win → Brilliant → Great → Best → Excellent → Good →
 * Inaccuracy → Mistake → Blunder. The thresholds are our approximation.
 */
export function classifyMove(input: ClassifyMoveInput): ClassificationKey {
  const { move, isBook, lossCp, playedBest, evalBeforeMover, evalAfterMover, secondBestGapCp, fenAfter, config } = input

  if (isBook) return 'book'

  // A positive mate score for the opponent means the mate was missed. Mate 0
  // with a positive cp means the played move delivered checkmate, which is a
  // success, not a miss.
  const afterKeepsMate =
    evalAfterMover.mate !== null &&
    (evalAfterMover.mate > 0 || (evalAfterMover.mate === 0 && evalAfterMover.cp > 0))

  const missedMate =
    config.miss.countMissedMate &&
    evalBeforeMover.mate !== null &&
    evalBeforeMover.mate > 0 &&
    !afterKeepsMate

  const lostWinningAdvantage =
    evalBeforeMover.cp >= config.miss.winningBeforeCp &&
    evalAfterMover.cp <= config.miss.maxAfterCp &&
    lossCp >= config.miss.minLossCp

  if (missedMate || lostWinningAdvantage) return 'miss'

  const qualifiesAsBest = config.brilliant.requireBestMove
    ? playedBest
    : lossCp <= config.thresholds.bestMaxLossCp

  if (
    qualifiesAsBest &&
    evalBeforeMover.cp >= config.brilliant.minEvalBeforeCp &&
    evalAfterMover.cp >= config.brilliant.minEvalAfterCp &&
    isMaterialSacrifice(fenAfter, move, config.brilliant.minSacrificeCp)
  ) {
    return 'brilliant'
  }

  const qualifiesAsGreat = config.great.requireBestMove
    ? playedBest
    : lossCp <= config.thresholds.bestMaxLossCp

  if (
    qualifiesAsGreat &&
    secondBestGapCp !== null &&
    secondBestGapCp >= config.great.onlyMoveGapCp
  ) {
    return 'great'
  }

  if (lossCp <= config.thresholds.bestMaxLossCp) return 'best'
  if (lossCp <= config.thresholds.excellentMaxLossCp) return 'excellent'
  if (lossCp <= config.thresholds.goodMaxLossCp) return 'good'
  if (lossCp <= config.thresholds.inaccuracyMaxLossCp) return 'inaccuracy'
  if (lossCp <= config.thresholds.mistakeMaxLossCp) return 'mistake'
  return 'blunder'
}
