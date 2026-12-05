import type { MoveClassificationConfig } from './classificationConfig'
import { formatPawnAmount } from './evalMath'
import type { ClassificationKey, NumericEval, ParsedMove } from './types'

export interface ExplanationInput {
  classification: ClassificationKey
  move: ParsedMove
  lossCp: number
  winBefore: number
  winAfter: number
  evalBefore: NumericEval
  evalAfter: NumericEval
  bestMoveSan: string | null
  bestLineText: string
  expectedLineText: string
  secondBestGapCp: number | null
  opening: string | null
  isBest: boolean
  config: MoveClassificationConfig
}

function sideName(move: ParsedMove): string {
  return move.color === 'w' ? 'White' : 'Black'
}

function pawnLabel(cp: number): string {
  const amount = formatPawnAmount(cp)
  return /^\d/.test(amount) ? `${amount} pawns` : amount
}

function lossPhrase(cp: number): string {
  const amount = formatPawnAmount(cp)
  return /^\d/.test(amount) ? `about ${amount} pawns` : amount
}

function moverEvalPhrase(evaluation: NumericEval): string {
  if (evaluation.mate !== null) {
    if (evaluation.mate === 0) return evaluation.cp > 0 ? 'checkmate' : 'a mated position'
    return evaluation.mate > 0
      ? `a forced mate in ${Math.ceil(Math.abs(evaluation.mate))}`
      : 'a forced mate against them'
  }
  const pawns = evaluation.cp / 100
  if (Math.abs(pawns) < 0.05) return 'an equal position'
  return `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`
}

/**
 * Turn a classified move into a short, plain-language sentence. The engine's
 * best alternative is always mentioned when the played move was not best.
 */
export function buildExplanation(input: ExplanationInput): string {
  const {
    classification,
    move,
    lossCp,
    winBefore,
    winAfter,
    evalBefore,
    evalAfter,
    bestMoveSan,
    bestLineText,
    expectedLineText,
    secondBestGapCp,
    opening,
    config,
    isBest,
  } = input

  const label = config.labels[classification].name
  const side = sideName(move)
  const loss = pawnLabel(lossCp)
  const before = Math.round(winBefore)
  const after = Math.round(winAfter)
  const bestSentence = bestMoveSan
    ? `Stockfish preferred ${bestMoveSan}${bestLineText ? ` (${bestLineText})` : ''}.`
    : ''
  const expectedSentence = expectedLineText ? `The engine now expects ${expectedLineText}.` : ''

  switch (classification) {
    case 'book':
      return opening
        ? `Book move: ${opening}. This position is known opening theory, so it is not judged as a good or bad move.`
        : 'Book move. This line is known opening theory, so it is not judged as a good or bad move.'

    case 'brilliant':
      return [
        `Brilliant. ${move.san} offers material, and Stockfish ${
          isBest ? 'confirms it is the strongest move' : 'rates it among the strongest moves'
        }${bestLineText ? ` (${bestLineText})` : ''}.`,
        `${side} still has ${moverEvalPhrase(evalAfter)}.`,
      ]
        .filter(Boolean)
        .join(' ')

    case 'great':
      return [
        `Great move. ${move.san} ${isBest ? "is Stockfish's top choice" : 'is within a whisker of Stockfish’s top choice'}, and the next-best line is ${pawnLabel(secondBestGapCp ?? 0)} worse.`,
        'That made it effectively the only move.',
      ].join(' ')

    case 'best':
      if (!isBest) {
        return [
          `Best move. ${move.san} is within ${Math.max(1, lossCp)} centipawns of Stockfish's top choice${bestMoveSan ? `, ${bestMoveSan}` : ''}.`,
          `${side} keeps ${moverEvalPhrase(evalAfter)}.`,
        ].join(' ')
      }
      return [
        `Best move. ${move.san} matches Stockfish's first choice${bestLineText ? ` (${bestLineText})` : ''}.`,
        `${side} keeps ${moverEvalPhrase(evalAfter)}.`,
      ].join(' ')

    case 'excellent':
      return [
        `Excellent. ${move.san} is nearly as strong as the engine move, costing only ${loss} of evaluation.`,
        bestSentence,
      ]
        .filter(Boolean)
        .join(' ')

    case 'good':
      return [
        `Good. ${move.san} keeps the position together, though it gives up ${loss}.`,
        bestSentence,
      ]
        .filter(Boolean)
        .join(' ')

    case 'inaccuracy':
    case 'mistake':
    case 'blunder':
      return [
        `${label}. ${move.san} gives up ${lossPhrase(lossCp)} (win chances ${before}% to ${after}%).`,
        bestSentence,
        expectedSentence,
      ]
        .filter(Boolean)
        .join(' ')

    case 'miss': {
      const missedMate = evalBefore.mate !== null && evalBefore.mate > 0
      if (missedMate) {
        return [
          `Missed win. ${move.san} misses the forced mate. ${side} had mate in ${Math.ceil(Math.abs(evalBefore.mate ?? 0))}.`,
          bestSentence,
          expectedSentence,
        ]
          .filter(Boolean)
          .join(' ')
      }
      return [
        `Missed win. ${move.san} lets a winning advantage slip away: win chances fall from ${before}% to ${after}%.`,
        bestSentence,
        expectedSentence,
      ]
        .filter(Boolean)
        .join(' ')
    }

    default:
      return `${label}. ${move.san}${expectedSentence ? ` ${expectedSentence}` : ''}`
  }
}

