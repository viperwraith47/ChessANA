import type { ClassificationKey } from './types'

export interface ClassificationLabel {
  name: string
  symbol: string
  /** Solid colour used for the badge, graph dots and board highlights. */
  color: string
  description: string
}

/**
 * ┌─────────────────────────────────────────────────────────────────────┐
 * │  MOVE CLASSIFICATION CONFIG                                         │
 * │                                                                     │
 * │  Every tunable threshold lives in this one object. Losses are       │
 * │  centipawns given up relative to Stockfish's best line, measured    │
 * │  from the mover's point of view. These values are an independent    │
 * │  approximation modelled on Chess.com's Game Review concepts; they   │
 * │  are not Chess.com's proprietary thresholds.                        │
 * └─────────────────────────────────────────────────────────────────────┘
 */
export const MOVE_CLASSIFICATION_CONFIG = {
  thresholds: {
    /** At or below this loss the move is graded Best. */
    bestMaxLossCp: 10,
    excellentMaxLossCp: 25,
    goodMaxLossCp: 50,
    inaccuracyMaxLossCp: 100,
    /** Anything above this loss is a Blunder. */
    mistakeMaxLossCp: 200,
  },

  great: {
    /** Great requires the engine's actual first choice. */
    requireBestMove: true,
    /** How much worse the second-best line must be (centipawns). */
    onlyMoveGapCp: 150,
  },

  brilliant: {
    /** Brilliant requires the engine's actual first choice. */
    requireBestMove: true,
    /** Material (centipawns) the move must offer to the opponent. */
    minSacrificeCp: 100,
    /** The position must still be playable after the sacrifice. */
    minEvalAfterCp: -150,
    minEvalBeforeCp: -300,
  },

  miss: {
    /** A big winning chance must have existed before the move. */
    winningBeforeCp: 300,
    /** ...and it must be gone after the move. */
    maxAfterCp: 50,
    minLossCp: 150,
    /** Always flag a forced mate that was not kept. */
    countMissedMate: true,
  },

  book: {
    /** Longest opening prefix that can be tagged as Book. */
    maxPly: 24,
  },

  /**
   * A rough performance estimate for the report. It is derived from accuracy
   * only and is not an official rating or Chess.com's Game Rating.
   */
  gameRating: {
    baseAccuracy: 45,
    pointsPerPercent: 40,
    min: 100,
    max: 2900,
    /** Fewer scored moves than this is too little to estimate a rating. */
    minScoredMoves: 3,
  },

  accuracy: {
    // Lichess's published win-probability curve:
    // Win% = 50 + 50 * (2 / (1 + e^(-k * cp)) - 1)
    winPercentScale: 0.00368208,
    // Lichess's published per-move accuracy curve:
    // Acc% = A * e^(-k * winPercentLoss) + B
    curveScale: 103.1668100711649,
    curveDecay: 0.04354415386753951,
    curveOffset: -3.166924740191411,
    /** Small bonus Lichess applies for analysis uncertainty. */
    uncertaintyBonus: 1,
    /** Opening moves are not counted towards the player's accuracy. */
    excludeBookMoves: true,
    /** A single catastrophic move cannot dominate ACPL beyond this. */
    acplCapCp: 1000,
  },

  labels: {
    brilliant: {
      name: 'Brilliant',
      symbol: '!!',
      color: '#1b6b61',
      description: 'A sound material sacrifice that the engine confirms as best.',
    },
    great: {
      name: 'Great',
      symbol: '!',
      color: '#2a5a85',
      description: 'The only move that keeps the position; the alternatives are much worse.',
    },
    best: {
      name: 'Best',
      symbol: '★',
      color: '#3a6432',
      description: "A top-quality move within a small margin of the engine's first choice.",
    },
    excellent: {
      name: 'Excellent',
      symbol: '✓',
      color: '#567345',
      description: 'Almost as strong as the engine move.',
    },
    good: {
      name: 'Good',
      symbol: '✓',
      color: '#6c7458',
      description: 'A reasonable move that keeps the position together.',
    },
    book: {
      name: 'Book',
      symbol: 'B',
      color: '#7a5a2e',
      description: 'Known opening theory; excluded from move grading and accuracy.',
    },
    inaccuracy: {
      name: 'Inaccuracy',
      symbol: '?!',
      color: '#8a6414',
      description: 'A small concession that lets some of the advantage go.',
    },
    mistake: {
      name: 'Mistake',
      symbol: '?',
      color: '#8a4a26',
      description: 'A clear error that changes the evaluation noticeably.',
    },
    miss: {
      name: 'Miss',
      symbol: '✕',
      color: '#8a3b38',
      description: 'A missed win: a forced mate or a winning advantage was available.',
    },
    blunder: {
      name: 'Blunder',
      symbol: '??',
      color: '#7c2925',
      description: 'A serious error that hands the opponent a large advantage.',
    },
  } satisfies Record<ClassificationKey, ClassificationLabel>,

  classificationOrder: [
    'brilliant',
    'great',
    'best',
    'excellent',
    'good',
    'book',
    'inaccuracy',
    'mistake',
    'miss',
    'blunder',
  ] as ClassificationKey[],

  engine: {
    defaultDepth: 16,
    depthOptions: [
      { depth: 12, label: 'Fast', hint: 'Quick scan' },
      { depth: 16, label: 'Balanced', hint: 'Recommended' },
      { depth: 20, label: 'Deep', hint: 'Slower, sharper' },
    ],
    multipv: 2,
    hashMb: 32,
  },
} as const

export type MoveClassificationConfig = typeof MOVE_CLASSIFICATION_CONFIG
