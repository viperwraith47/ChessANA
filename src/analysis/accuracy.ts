import type { MoveClassificationConfig } from './classificationConfig'
import { moveAccuracy, winPercentFromPov } from './evalMath'
import type { NumericEval } from './types'

export interface MoveAccuracyResult {
  accuracy: number
  winBefore: number
  winAfter: number
}

/** Accuracy of one move, comparing the mover's win chances before and after it. */
export function accuracyForMove(
  beforeMover: NumericEval,
  afterMover: NumericEval,
  config: MoveClassificationConfig,
): MoveAccuracyResult {
  const winBefore = winPercentFromPov(beforeMover, config)
  const winAfter = winPercentFromPov(afterMover, config)
  return {
    accuracy: moveAccuracy(winBefore, winAfter, config),
    winBefore,
    winAfter,
  }
}

function mean(values: number[]): number {
  if (values.length === 0) return 0
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0
  const average = mean(values)
  return Math.sqrt(mean(values.map((value) => (value - average) ** 2)))
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export interface AccuracyEntry {
  accuracy: number
  winPercentBefore: number
}

/**
 * Aggregate move accuracies the way Lichess does: blend a volatility-weighted
 * mean with a harmonic mean. The harmonic term stops a couple of disasters
 * from disappearing inside a good average. This is still an approximation of
 * Chess.com's unpublished accuracy model.
 */
export function aggregateAccuracy(entries: AccuracyEntry[], config: MoveClassificationConfig): number {
  if (entries.length === 0) return 0
  const accuracies = entries.map((entry) => clamp(entry.accuracy, 0, 100))
  if (accuracies.length < 3) return mean(accuracies)

  const windowSize = clamp(Math.round(accuracies.length / 10), 2, 8)
  const weights = entries.map((_, index) => {
    const start = Math.max(0, index - windowSize + 1)
    const window = entries.slice(start, index + 1).map((entry) => entry.winPercentBefore)
    return clamp(standardDeviation(window), 0.5, 12)
  })

  const weightTotal = weights.reduce((sum, weight) => sum + weight, 0)
  const weighted =
    weightTotal > 0
      ? accuracies.reduce((sum, accuracy, index) => sum + accuracy * weights[index], 0) / weightTotal
      : mean(accuracies)

  const harmonic =
    accuracies.length /
    accuracies.reduce((sum, accuracy) => sum + 1 / Math.max(accuracy, 1), 0)

  return clamp((weighted + harmonic) / 2, 0, 100)
}

/** Average centipawn loss, capped so one mate swing does not dominate. */
export function averageCentipawnLoss(losses: number[], capCp: number): number {
  if (losses.length === 0) return 0
  return mean(losses.map((loss) => Math.min(loss, capCp)))
}
