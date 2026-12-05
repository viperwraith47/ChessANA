import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Chess } from 'chess.js'
import { MOVE_CLASSIFICATION_CONFIG } from '../analysis/classificationConfig'
import { analyzeGame } from '../analysis/reviewGame'
import type {
  AnalysisProgress,
  AnalysisResult,
  MoveAnalysis,
  NumericEval,
  ParsedGame,
  ReviewPhase,
} from '../analysis/types'
import { getSharedEngine } from '../engine/EngineClient'
import { parsePgn } from '../pgn/parsePgn'

export type EngineStatus = 'loading' | 'ready' | 'error'
/** Kept as the hook's public name; the lifecycle itself lives in analysis/types. */
export type ReviewStatus = ReviewPhase

export interface ChessReviewState {
  game: ParsedGame | null
  records: MoveAnalysis[]
  summary: AnalysisResult | null
  currentPly: number
  currentFen: string | null
  currentRecord: MoveAnalysis | null
  currentEvalWhite: NumericEval | null
  bestMoveUci: string | null
  checkSquare: string | null
  totalPlies: number
  orientation: 'w' | 'b'
  showBestMove: boolean
  depth: number
  status: ReviewPhase
  progress: AnalysisProgress | null
  error: string | null
  engineStatus: EngineStatus
  engineError: string | null
  isAnalyzing: boolean
  loadPgn: (pgn: string) => void
  analyze: (options?: { depth?: number }) => void
  cancel: () => void
  reset: () => void
  step: (delta: number) => void
  jumpTo: (ply: number) => void
  flip: () => void
  setShowBestMove: (value: boolean) => void
  setDepth: (depth: number) => void
  retryEngine: () => void
}

function clampPly(ply: number, total: number): number {
  return Math.max(0, Math.min(total, ply))
}

/**
 * The engine is single-threaded WebAssembly, so a phone starts on the Fast
 * depth instead of the desktop default. The depth controls still override it.
 */
function initialDepth(): number {
  if (typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches) {
    return 12
  }
  return MOVE_CLASSIFICATION_CONFIG.engine.defaultDepth
}

export function useChessReview(): ChessReviewState {
  const [game, setGame] = useState<ParsedGame | null>(null)
  const [records, setRecords] = useState<MoveAnalysis[]>([])
  const [summary, setSummary] = useState<AnalysisResult | null>(null)
  const [currentPly, setCurrentPly] = useState(0)
  const [orientation, setOrientation] = useState<'w' | 'b'>('w')
  const [showBestMove, setShowBestMove] = useState(false)
  const [depth, setDepth] = useState<number>(initialDepth)
  const [status, setStatus] = useState<ReviewPhase>('idle')
  const [progress, setProgress] = useState<AnalysisProgress | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [engineStatus, setEngineStatus] = useState<EngineStatus>('loading')
  const [engineError, setEngineError] = useState<string | null>(null)

  const engineRef = useRef(getSharedEngine())
  const abortRef = useRef<AbortController | null>(null)
  const runIdRef = useRef(0)
  const depthRef = useRef(depth)
  depthRef.current = depth

  useEffect(() => {
    let cancelled = false
    engineRef.current
      .init({ hashMb: MOVE_CLASSIFICATION_CONFIG.engine.hashMb })
      .then(() => {
        if (cancelled) return
        setEngineStatus('ready')
        setEngineError(null)
      })
      .catch((initError: unknown) => {
        if (cancelled) return
        setEngineStatus('error')
        setEngineError(initError instanceof Error ? initError.message : String(initError))
      })
    return () => {
      cancelled = true
    }
  }, [])

  const runAnalysis = useCallback(async (target: ParsedGame, analysisDepth: number) => {
    const runId = runIdRef.current + 1
    runIdRef.current = runId
    abortRef.current?.abort()

    const controller = new AbortController()
    abortRef.current = controller
    setStatus('analyzing')
    setRecords([])
    setSummary(null)
    setError(null)
    setProgress({
      completed: 0,
      total: target.moves.length + 1,
      depth: 0,
      elapsedMs: 0,
    })

    try {
      await engineRef.current.init({ hashMb: MOVE_CLASSIFICATION_CONFIG.engine.hashMb })
      if (runIdRef.current !== runId) return
      setEngineStatus('ready')

      const result = await analyzeGame({
        game: target,
        engine: engineRef.current,
        depth: analysisDepth,
        signal: controller.signal,
        onProgress: (nextProgress) => {
          if (runIdRef.current === runId) setProgress(nextProgress)
        },
        onMove: (record) => {
          if (runIdRef.current === runId) setRecords((previous) => [...previous, record])
        },
      })

      if (runIdRef.current !== runId) return
      setRecords(result.moves)
      setSummary(result)
      setStatus('complete')
    } catch (analysisError) {
      if (runIdRef.current !== runId) return
      if (analysisError instanceof DOMException && analysisError.name === 'AbortError') {
        setStatus('cancelled')
        return
      }
      setStatus('error')
      setError(analysisError instanceof Error ? analysisError.message : String(analysisError))
    }
  }, [])

  const loadPgn = useCallback(
    (pgn: string) => {
      const parsed = parsePgn(pgn)
      abortRef.current?.abort()
      runIdRef.current += 1
      setGame(parsed)
      setRecords([])
      setSummary(null)
      setCurrentPly(0)
      setStatus('analyzing')
      setProgress(null)
      setError(null)
      void runAnalysis(parsed, depthRef.current)
    },
    [runAnalysis],
  )

  const analyze = useCallback(
    (options?: { depth?: number }) => {
      if (!game) return
      const requestedDepth = options?.depth ?? depthRef.current
      setDepth(requestedDepth)
      void runAnalysis(game, requestedDepth)
    },
    [game, runAnalysis],
  )

  const cancel = useCallback(() => {
    abortRef.current?.abort()
    setStatus('cancelled')
  }, [])

  const reset = useCallback(() => {
    abortRef.current?.abort()
    runIdRef.current += 1
    setGame(null)
    setRecords([])
    setSummary(null)
    setCurrentPly(0)
    setStatus('idle')
    setProgress(null)
    setError(null)
  }, [])

  const totalPlies = game?.moves.length ?? 0

  const step = useCallback(
    (delta: number) => {
      setCurrentPly((previous) => clampPly(previous + delta, totalPlies))
    },
    [totalPlies],
  )

  const jumpTo = useCallback(
    (ply: number) => {
      setCurrentPly(clampPly(ply, totalPlies))
    },
    [totalPlies],
  )

  const flip = useCallback(() => {
    setOrientation((previous) => (previous === 'w' ? 'b' : 'w'))
  }, [])

  const retryEngine = useCallback(() => {
    setEngineStatus('loading')
    setEngineError(null)
    const engine = engineRef.current
    engine.dispose()
    engine
      .init({ hashMb: MOVE_CLASSIFICATION_CONFIG.engine.hashMb })
      .then(() => setEngineStatus('ready'))
      .catch((initError: unknown) => {
        setEngineStatus('error')
        setEngineError(initError instanceof Error ? initError.message : String(initError))
      })
  }, [])

  const currentFen = useMemo(() => {
    if (!game) return null
    if (currentPly === 0) return game.startFen
    return game.moves[currentPly - 1]?.after ?? game.finalFen
  }, [game, currentPly])

  const currentRecord = currentPly > 0 ? records[currentPly - 1] ?? null : null

  const currentEvalWhite: NumericEval | null = currentPly === 0
    ? records[0]?.evalBeforeWhite ?? null
    : currentRecord?.evalAfterWhite ?? null

  const bestMoveUci = records[currentPly]?.bestMoveUci ?? null

  const checkSquare = useMemo(() => {
    if (!currentFen) return null
    try {
      const chess = new Chess(currentFen)
      if (!chess.isCheck()) return null
      return chess.findPiece({ type: 'k', color: chess.turn() })[0] ?? null
    } catch {
      return null
    }
  }, [currentFen])

  return {
    game,
    records,
    summary,
    currentPly,
    currentFen,
    currentRecord,
    currentEvalWhite,
    bestMoveUci,
    checkSquare,
    totalPlies,
    orientation,
    showBestMove,
    depth,
    status,
    progress,
    error,
    engineStatus,
    engineError,
    isAnalyzing: status === 'analyzing',
    loadPgn,
    analyze,
    cancel,
    reset,
    step,
    jumpTo,
    flip,
    setShowBestMove,
    setDepth,
    retryEngine,
  }
}
