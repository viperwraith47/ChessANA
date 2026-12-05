import { Chess } from 'chess.js'
import type { EngineClient } from '../engine/EngineClient'
import { accuracyForMove, aggregateAccuracy, averageCentipawnLoss } from './accuracy'
import { MOVE_CLASSIFICATION_CONFIG, type MoveClassificationConfig } from './classificationConfig'
import { classifyMove } from './classifier'
import { MATE_CP, evalLoss, scoreToNumeric, toColorEval, toWhiteEval } from './evalMath'
import { buildExplanation } from './explanation'
import { findOpening } from './openingBook'
import { numberedPvLine, pvToSan, uciToSan } from './pv'
import type {
  AnalysisProgress,
  AnalysisResult,
  ClassificationKey,
  Color,
  EngineScore,
  MoveAnalysis,
  ParsedGame,
  ParsedMove,
  PlayerSummary,
  PositionEvaluation,
  NumericEval,
} from './types'

export interface AnalyzeGameOptions {
  game: ParsedGame
  engine: EngineClient
  depth: number
  config?: MoveClassificationConfig
  signal: AbortSignal
  onProgress?: (progress: AnalysisProgress) => void
  onMove?: (move: MoveAnalysis) => void
}

interface PositionState {
  evaluation: PositionEvaluation
  whiteEval: NumericEval
}

function sideToMove(fen: string): Color {
  return fen.split(' ')[1] === 'b' ? 'b' : 'w'
}

function checkAbort(signal: AbortSignal): void {
  if (signal.aborted) throw new DOMException('Analysis cancelled', 'AbortError')
}

/** The exact value of a terminal position, from White's point of view. */
function terminalWhiteEval(fen: string): NumericEval | null {
  let chess: Chess
  try {
    chess = new Chess(fen)
  } catch {
    return null
  }
  if (!chess.isGameOver()) return null
  if (chess.isCheckmate()) {
    return { cp: chess.turn() === 'w' ? -MATE_CP : MATE_CP, mate: 0 }
  }
  // Stalemate, insufficient material and the 50-move rule. Threefold repetition
  // cannot be reconstructed from a bare FEN because it needs move history.
  return { cp: 0, mate: null }
}

function scoreOfLine(evaluation: PositionEvaluation, index: number): EngineScore | null {
  return evaluation.lines[index]?.score ?? null
}

function topWhiteEval(evaluation: PositionEvaluation, fallbackFen: string): NumericEval {
  const score = scoreOfLine(evaluation, 0)
  if (!score) return { cp: 0, mate: null }
  return toWhiteEval(score, sideToMove(fallbackFen))
}

function emptyCounts(config: MoveClassificationConfig): Record<ClassificationKey, number> {
  return Object.fromEntries(config.classificationOrder.map((key) => [key, 0])) as Record<
    ClassificationKey,
    number
  >
}

function normalizeUci(uci: string | null): string | null {
  return uci ? uci.trim().toLowerCase().replace(/[+#]$/, '') : null
}

function summarize(
  color: Color,
  records: MoveAnalysis[],
  config: MoveClassificationConfig,
): PlayerSummary {
  const own = records.filter((record) => record.move.color === color)
  const counts = emptyCounts(config)
  for (const record of own) counts[record.classification] += 1

  const scored = own.filter(
    (record) => !(config.accuracy.excludeBookMoves && record.isBook),
  )
  const accuracy = aggregateAccuracy(
    scored.map((record) => ({
      accuracy: record.accuracy,
      winPercentBefore: record.winBefore,
    })),
    config,
  )
  const acpl = averageCentipawnLoss(
    scored.map((record) => record.lossCp),
    config.accuracy.acplCapCp,
  )

  return {
    color,
    accuracy,
    acpl,
    moveCount: own.length,
    scoredMoveCount: scored.length,
    counts,
  }
}

/**
 * Analyse a game by evaluating every position once, with two principal
 * variations. The value of the move actually played at position P(i+1) gives
 * the "after" score, so we efficiently get before/after evals for each move.
 */
export async function analyzeGame(options: AnalyzeGameOptions): Promise<AnalysisResult> {
  const { game, engine, depth, signal } = options
  const config = options.config ?? MOVE_CLASSIFICATION_CONFIG
  const startedAt = performance.now()

  if (game.moves.length === 0) throw new Error('There are no moves to analyse.')

  const bookMatch = findOpening(game.moves.map((move) => move.san))
  const positions = [...game.moves.map((move) => move.before), game.finalFen]
  const total = positions.length
  const evaluations: PositionState[] = []
  const records: MoveAnalysis[] = []

  const report = (completed: number, reachedDepth: number) => {
    options.onProgress?.({
      completed,
      total,
      depth: reachedDepth,
      elapsedMs: performance.now() - startedAt,
    })
  }

  report(0, 0)

  for (let index = 0; index < positions.length; index += 1) {
    checkAbort(signal)
    const fen = positions[index]
    const terminal = terminalWhiteEval(fen)

    let evaluation: PositionEvaluation
    let whiteEval: NumericEval

    if (terminal) {
      whiteEval = terminal
      evaluation = { depth: 0, lines: [], bestMove: null }
    } else {
      evaluation = await engine.evaluate(fen, {
        depth,
        multipv: config.engine.multipv,
        signal,
        onProgress: (progress) => report(index, progress.depth),
      })
      whiteEval = topWhiteEval(evaluation, fen)
      if (evaluation.lines.length === 0) {
        throw new Error(`Stockfish returned no evaluation for position ${index + 1}.`)
      }
    }

    evaluations.push({ evaluation, whiteEval })
    report(index + 1, evaluation.depth)

    // Once the position after move i exists, move i can be scored.
    if (index >= 1) {
      const moveIndex = index - 1
      const move = game.moves[moveIndex]
      const beforeState = evaluations[moveIndex]
      const afterState = evaluations[index]
      const beforeWhite = beforeState.whiteEval
      const afterWhite = afterState.whiteEval
      const beforeMover = toColorEval(beforeWhite, move.color)
      const afterMover = toColorEval(afterWhite, move.color)
      const lossCp = evalLoss(beforeMover, afterMover)

      const bestLine = beforeState.evaluation.lines[0]
      const bestMoveUci =
        beforeState.evaluation.bestMove ?? bestLine?.pv[0] ?? null
      const bestMoveSan =
        (bestMoveUci ? uciToSan(move.before, bestMoveUci) : null) ??
        (bestLine ? pvToSan(move.before, bestLine.pv, 1)[0] ?? null : null)
      const bestLineSan = bestLine ? pvToSan(move.before, bestLine.pv, 6) : []
      const bestLineText = numberedPvLine(move.before, bestLineSan)

      const secondLine = beforeState.evaluation.lines.find((line) => line.multipv === 2)
      const secondBestGapCp =
        bestLine && secondLine
          ? Math.max(0, scoreToNumeric(bestLine.score).cp - scoreToNumeric(secondLine.score).cp)
          : null

      const expectedLineSan = afterState.evaluation.lines[0]
        ? pvToSan(move.after, afterState.evaluation.lines[0].pv, 5)
        : []
      const expectedLineText = numberedPvLine(move.after, expectedLineSan)

      const playedBest =
        normalizeUci(bestMoveUci) !== null &&
        normalizeUci(bestMoveUci) === normalizeUci(move.lan)

      const isBook =
        bookMatch !== null &&
        moveIndex < bookMatch.plies &&
        moveIndex < config.book.maxPly

      const { accuracy, winBefore, winAfter } = accuracyForMove(beforeMover, afterMover, config)

      const classification = classifyMove({
        move: move as ParsedMove,
        isBook,
        lossCp,
        playedBest,
        evalBeforeMover: beforeMover,
        evalAfterMover: afterMover,
        secondBestGapCp,
        fenAfter: move.after,
        config,
      })

      const opening = bookMatch?.name ?? game.openingHeader ?? null
      const explanation = buildExplanation({
        classification,
        move,
        lossCp,
        winBefore,
        winAfter,
        evalBefore: beforeMover,
        evalAfter: afterMover,
        bestMoveSan,
        bestLineText,
        expectedLineText,
        secondBestGapCp,
        opening,
        isBest: playedBest,
        config,
      })

      const record: MoveAnalysis = {
        ply: moveIndex + 1,
        move,
        classification,
        evalBefore: beforeMover,
        evalAfter: afterMover,
        evalBeforeWhite: beforeWhite,
        evalAfterWhite: afterWhite,
        lossCp,
        winBefore,
        winAfter,
        accuracy,
        playedBest,
        bestMoveUci,
        bestMoveSan,
        bestLineText,
        expectedLineText,
        secondBestGapCp,
        isBook,
        opening,
        explanation,
        depth: beforeState.evaluation.depth,
      }

      records.push(record)
      options.onMove?.(record)
    }
  }

  checkAbort(signal)

  const result: AnalysisResult = {
    moves: records,
    white: summarize('w', records, config),
    black: summarize('b', records, config),
    opening: bookMatch?.name ?? game.openingHeader ?? null,
  }

  options.onProgress?.({
    completed: total,
    total,
    depth,
    elapsedMs: performance.now() - startedAt,
  })

  return result
}
