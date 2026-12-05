import { plural } from '../utils/format'
import { MOVE_CLASSIFICATION_CONFIG } from './classificationConfig'
import type {
  AnalysisResult,
  Color,
  MoveAnalysis,
  NumericEval,
  ParsedGame,
  ReviewPhase,
} from './types'

export interface CoachNote {
  head: string
  body: string
}

export interface DerivedStats {
  bookMoves: number
  bestRate: number | null
  acpl: number | null
}

function playerFor(game: ParsedGame, color: Color): string {
  return color === 'w' ? game.white : game.black
}

function pawnsText(cp: number): string {
  const pawns = Math.abs(cp) / 100
  if (pawns < 0.1) return 'almost nothing'
  return `${pawns.toFixed(1)} pawns`
}

function winChance(cp: number | null): string {
  return cp === null ? '' : `${Math.round(cp)}%`
}

/** Neutral description of the position after the move, from White's point of view. */
function standingText(evaluation: NumericEval): string {
  if (evaluation.mate !== null) {
    if (evaluation.mate === 0) return 'The game is over.'
    return evaluation.mate > 0
      ? `White has a forced mate in ${Math.ceil(Math.abs(evaluation.mate))}.`
      : `Black has a forced mate in ${Math.ceil(Math.abs(evaluation.mate))}.`
  }
  const pawns = evaluation.cp / 100
  if (Math.abs(pawns) < 0.3) return 'The position is roughly equal.'
  const leader = pawns > 0 ? 'White' : 'Black'
  if (Math.abs(pawns) >= 3) return `${leader} is winning.`
  if (Math.abs(pawns) >= 1.5) return `${leader} is clearly better.`
  return `${leader} is slightly better.`
}

export function coachHeadline(record: MoveAnalysis): string {
  const san = record.move.san
  switch (record.classification) {
    case 'book':
      return `${san} is a book move`
    case 'brilliant':
      return `${san} is brilliant`
    case 'great':
      return `${san} is a great move`
    case 'best':
      return `${san} is best`
    case 'excellent':
      return `${san} is excellent`
    case 'good':
      return `${san} is a good move`
    case 'inaccuracy':
      return `${san} is an inaccuracy`
    case 'mistake':
      return `${san} is a mistake`
    case 'miss':
      return `${san} is a missed win`
    case 'blunder':
      return `${san} is a blunder`
  }
}

export function coachBody(record: MoveAnalysis): string {
  const before = winChance(record.winBefore)
  const after = winChance(record.winAfter)
  const expected = record.expectedLineText
    ? ` The engine now expects ${record.expectedLineText}.`
    : ''

  switch (record.classification) {
    case 'book':
      return record.opening
        ? `${record.opening}. A known, sound line. Book moves are not graded and are left out of accuracy.`
        : 'A known opening line. Book moves are not graded and are left out of accuracy.'
    case 'brilliant':
      return `Stockfish confirms this material offer is the strongest move. ${standingText(record.evalAfterWhite)}`
    case 'great':
      return `Stockfish's top choice, and the next-best line was ${pawnsText(record.secondBestGapCp ?? 0)} worse. That made it the only move. ${standingText(record.evalAfterWhite)}`
    case 'best':
      if (!record.playedBest && record.lossCp > 0) {
        return `Within ${pawnsText(record.lossCp)} of the engine's top choice. ${standingText(record.evalAfterWhite)}`
      }
      return `Matches Stockfish's first choice. ${standingText(record.evalAfterWhite)}`
    case 'excellent':
      return `Nearly as strong as the engine move, costing about ${pawnsText(record.lossCp)}. ${standingText(record.evalAfterWhite)}`
    case 'good':
      return `A reasonable move, but it gives up about ${pawnsText(record.lossCp)}. ${standingText(record.evalAfterWhite)}`
    case 'inaccuracy':
      return `Win chances slip from ${before} to ${after}.${expected}`
    case 'mistake':
      return `A clear error. Win chances drop from ${before} to ${after}.${expected}`
    case 'blunder':
      return `This swings the game: win chances fall from ${before} to ${after}.${expected}`
    case 'miss': {
      const hadMate = record.evalBefore.mate !== null && record.evalBefore.mate > 0
      if (hadMate) {
        return `A forced mate in ${Math.ceil(Math.abs(record.evalBefore.mate ?? 0))} was available, and this move lets it slip.`
      }
      return `A winning advantage slips away. Win chances fall from ${before} to ${after}.${expected}`
    }
  }
}

/** The engine's preferred move, shown under the coach's note when the played move was not best. */
export function bestAlternative(record: MoveAnalysis): string | null {
  if (record.classification === 'book' || record.playedBest || !record.bestMoveSan) return null
  return `Stockfish preferred ${record.bestMoveSan}${record.bestLineText ? ` (${record.bestLineText})` : ''}.`
}

function accuracySentence(game: ParsedGame, summary: AnalysisResult): string {
  const describe = (color: Color): string => {
    const player = color === 'w' ? summary.white : summary.black
    if (player.moveCount === 0) return 'made no moves'
    if (player.scoredMoveCount === 0) return 'had no scored moves'
    return `finished on ${player.accuracy.toFixed(1)}% accuracy`
  }
  return `${game.white} ${describe('w')} and ${game.black} ${describe('b')}.`
}

function moveNumberText(record: MoveAnalysis): string {
  return `${record.move.moveNumber}${record.move.color === 'w' ? '.' : '…'} ${record.move.san}`
}

/** A game-level note for the report screen, using only data this run actually produced. */
export function buildReportNote(
  game: ParsedGame,
  summary: AnalysisResult | null,
  records: MoveAnalysis[],
  phase: ReviewPhase,
): CoachNote {
  if (!summary) {
    if (phase === 'analyzing') {
      return {
        head: 'Reviewing every move…',
        body: `Stockfish is grading ${plural(game.moves.length, 'ply', 'plies')} locally in this tab. The graph and classification counts fill in as it runs; accuracy, the game rating and the final summary appear when it finishes.`,
      }
    }
    if (phase === 'cancelled') {
      return {
        head: 'Analysis stopped early.',
        body:
          records.length > 0
            ? `Stockfish graded ${plural(records.length, 'ply', 'plies')} of ${plural(game.moves.length, 'ply', 'plies')}. The graph and those moves are still available; accuracy and ratings need a complete run.`
            : 'No positions were graded. The game is still loaded; re-analyse to build the report.',
      }
    }
    if (phase === 'error') {
      return {
        head: 'Analysis did not finish.',
        body:
          records.length > 0
            ? `Stockfish stopped after ${plural(records.length, 'ply', 'plies')} of ${plural(game.moves.length, 'ply', 'plies')}. The completed moves are still available; re-analyse to finish the report.`
            : 'No positions were graded. Check the engine message, then try again.',
      }
    }
    return {
      head: 'Ready for a full game review.',
      body: `${game.white} and ${game.black} played ${plural(game.moves.length, 'ply', 'plies')}. Stockfish will check every position, flag the turning points and explain the best move each time.`,
    }
  }

  const accuracy = accuracySentence(game, summary)

  if (records.length > 0 && records.every((record) => record.classification === 'book')) {
    return {
      head: 'Book moves, all the way.',
      body:
        records.length === 1
          ? 'The only ply in this game is in the bundled opening book, so there is no scored move to grade. Accuracy and game rating stay blank.'
          : `All ${records.length} plies are in the bundled opening book, so there are no scored moves to grade. Accuracy and game rating stay blank.`,
    }
  }

  const brilliant = records.find((record) => record.classification === 'brilliant')
  if (brilliant) {
    return {
      head: 'A brilliant move to remember.',
      body: `${playerFor(game, brilliant.move.color)} found ${moveNumberText(brilliant)}, a material offer the engine still rates as best. ${accuracy}`,
    }
  }

  const missedMate = records.find(
    (record) => record.classification === 'miss' && record.evalBefore.mate !== null,
  )
  if (missedMate) {
    return {
      head: 'One missed mate changed everything.',
      body: `${playerFor(game, missedMate.move.color)}'s ${moveNumberText(missedMate)} let a forced mate slip. ${accuracy}`,
    }
  }

  const biggestSwing = records
    .filter((record) => ['miss', 'mistake', 'blunder'].includes(record.classification))
    .sort((a, b) => b.lossCp - a.lossCp)[0]
  if (biggestSwing) {
    const label = MOVE_CLASSIFICATION_CONFIG.labels[biggestSwing.classification].name
    const allowedMate = biggestSwing.evalBefore.mate === null && biggestSwing.evalAfter.mate !== null
    const swing = allowedMate
      ? `a ${label.toLowerCase()} that allowed a forced mate`
      : `a ${label.toLowerCase()} worth ${pawnsText(biggestSwing.lossCp)}`
    return {
      head: 'One move swung the game.',
      body: `${playerFor(game, biggestSwing.move.color)}'s ${moveNumberText(biggestSwing)} was the biggest swing. It was ${swing}. ${accuracy}`,
    }
  }

  if (summary.white.moveCount === 0 || summary.black.moveCount === 0) {
    return {
      head: 'Only one move to review.',
      body: `${accuracy} There is not enough play here for a meaningful game summary.`,
    }
  }

  const clean = records.every(
    (record) =>
      record.classification === 'book' ||
      record.classification === 'best' ||
      record.classification === 'excellent' ||
      record.classification === 'good' ||
      record.classification === 'great' ||
      record.classification === 'brilliant',
  )
  return {
    head: clean ? 'A clean game from both sides.' : 'A steady game.',
    body: `${accuracy} No blunders or missed wins were flagged in this run.`,
  }
}

/** Rough performance estimate for the report; deliberately labelled as an estimate in the UI. */
export function estimateRating(accuracy: number | null, scoredMoves: number): number | null {
  const { baseAccuracy, pointsPerPercent, min, max, minScoredMoves } =
    MOVE_CLASSIFICATION_CONFIG.gameRating
  if (accuracy === null || scoredMoves < minScoredMoves || !Number.isFinite(accuracy)) return null
  return Math.round(Math.min(max, Math.max(min, (accuracy - baseAccuracy) * pointsPerPercent)))
}

export function deriveStats(
  summary: AnalysisResult | null,
  records: MoveAnalysis[],
  color: Color,
): DerivedStats {
  const playerRecords = records.filter((record) => record.move.color === color)
  const scored = playerRecords.filter((record) => !record.isBook)
  const player = summary ? (color === 'w' ? summary.white : summary.black) : null
  return {
    bookMoves: playerRecords.filter((record) => record.isBook).length,
    bestRate:
      scored.length > 0
        ? (scored.filter((record) => record.playedBest).length / scored.length) * 100
        : null,
    acpl: player && player.scoredMoveCount > 0 ? player.acpl : null,
  }
}

