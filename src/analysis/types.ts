export type Color = 'w' | 'b'

export type ReviewPhase = 'idle' | 'analyzing' | 'complete' | 'cancelled' | 'error'

export type ClassificationKey =
  | 'brilliant'
  | 'great'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder'

/** Raw UCI score from Stockfish, relative to the side to move. `mate 0` means that side is already mated. */
export type EngineScore =
  | { type: 'cp'; value: number }
  | { type: 'mate'; value: number }

export interface EngineLine {
  multipv: number
  score: EngineScore
  pv: string[]
}

export interface PositionEvaluation {
  depth: number
  lines: EngineLine[]
  bestMove: string | null
}

/**
 * A numeric evaluation. `cp` is always from White's point of view.
 * `mate` is the signed mate distance (positive = White mates, negative = Black mates);
 * `0` means checkmate is already on the board and `cp` says who won.
 */
export interface NumericEval {
  cp: number
  mate: number | null
}

export interface ParsedMove {
  moveNumber: number
  color: Color
  san: string
  lan: string
  from: string
  to: string
  piece: string
  captured?: string
  promotion?: string
  before: string
  after: string
}

export interface ParsedGame {
  moves: ParsedMove[]
  startFen: string
  finalFen: string
  white: string
  black: string
  whiteElo?: string
  blackElo?: string
  result: string
  event?: string
  date?: string
  openingHeader?: string
  eco?: string
}

export interface MoveAnalysis {
  ply: number
  move: ParsedMove
  classification: ClassificationKey
  /** In the mover's point of view. */
  evalBefore: NumericEval
  evalAfter: NumericEval
  evalBeforeWhite: NumericEval
  evalAfterWhite: NumericEval
  /** Centipawns given up versus the engine's best line, from the mover's side. */
  lossCp: number
  winBefore: number
  winAfter: number
  accuracy: number
  /** Whether the played move is the engine's exact first choice. */
  playedBest: boolean
  bestMoveUci: string | null
  bestMoveSan: string | null
  bestLineText: string
  expectedLineText: string
  secondBestGapCp: number | null
  isBook: boolean
  opening: string | null
  explanation: string
  depth: number
}

export interface PlayerSummary {
  color: Color
  accuracy: number
  acpl: number
  moveCount: number
  /** Moves that count towards accuracy (book moves excluded). */
  scoredMoveCount: number
  counts: Record<ClassificationKey, number>
}

export interface AnalysisResult {
  moves: MoveAnalysis[]
  white: PlayerSummary
  black: PlayerSummary
  opening: string | null
}

export interface AnalysisProgress {
  completed: number
  total: number
  depth: number
  elapsedMs: number
}

export interface ChessComPlayer {
  username: string
  rating?: number
  result?: string
}

export interface ChessComGame {
  url: string
  pgn: string
  end_time: number
  time_class: string
  rules: string
  white: ChessComPlayer
  black: ChessComPlayer
}
