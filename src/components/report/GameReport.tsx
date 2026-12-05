import { buildReportNote } from '../../analysis/coach'
import type { AnalysisProgress, AnalysisResult, MoveAnalysis, ParsedGame } from '../../analysis/types'
import type { EngineStatus, ReviewStatus } from '../../hooks/useChessReview'
import { formatDate, formatResult, plural } from '../../utils/format'
import { BookIcon, InfoIcon, RefreshIcon } from '../common/Icons'
import { CoachAvatar } from '../common/CoachAvatar'
import { EvalGraph } from '../graph/EvalGraph'
import { AnalysisPanel } from '../review/AnalysisPanel'
import { AdvancedStats } from './AdvancedStats'
import { ReportTable } from './ReportTable'

interface StartReviewActionProps {
  className: string
  label: string
  sub: string
  isAnalyzing: boolean
  onClick: () => void
}

function StartReviewAction({
  className,
  label,
  sub,
  isAnalyzing,
  onClick,
}: StartReviewActionProps) {
  return (
    <div className={className}>
      <button
        type="button"
        className="btn btn-primary btn-start"
        onClick={onClick}
        disabled={isAnalyzing}
      >
        {isAnalyzing && <span className="spinner" aria-hidden="true" />}
        {label}
      </button>
      <p className="start-sub">{sub}</p>
    </div>
  )
}

export interface GameReportProps {
  game: ParsedGame
  summary: AnalysisResult | null
  records: MoveAnalysis[]
  currentPly: number
  status: ReviewStatus
  progress: AnalysisProgress | null
  depth: number
  isAnalyzing: boolean
  error: string | null
  engineStatus: EngineStatus
  engineError: string | null
  onDepthChange: (depth: number) => void
  onAnalyze: () => void
  onCancel: () => void
  onRetryEngine: () => void
  onStartReview: () => void
  onReset: () => void
  onSelectPly: (ply: number) => void
}

export function GameReport({
  game,
  summary,
  records,
  currentPly,
  status,
  progress,
  depth,
  isAnalyzing,
  error,
  engineStatus,
  engineError,
  onDepthChange,
  onAnalyze,
  onCancel,
  onRetryEngine,
  onStartReview,
  onReset,
  onSelectPly,
}: GameReportProps) {
  const note = buildReportNote(game, summary, records, status)
  const opening = summary?.opening ?? game.openingHeader ?? null
  const meta = [game.event, formatDate(game.date)].filter(Boolean).join(' · ')
  const percent =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.completed / progress.total) * 100))
      : 0
  const canEnter = summary !== null || records.length > 0

  const startLabel = isAnalyzing
    ? `Analysing… ${percent}%`
    : summary
      ? 'Start review'
      : canEnter
        ? 'Review analysed moves'
        : status === 'error'
          ? 'Try again'
          : status === 'cancelled'
            ? 'Analyse again'
            : 'Start review'
  const startSub = isAnalyzing && progress
    ? `${progress.completed} of ${progress.total} positions · depth ${progress.depth || depth}`
    : summary
      ? `${plural(records.length, 'ply', 'plies')} reviewed · depth ${progress?.depth || depth}`
      : canEnter
        ? `Analysis stopped after ${plural(records.length, 'ply', 'plies')}.`
        : status === 'error'
          ? 'Analysis failed. Check the engine message.'
          : status === 'cancelled'
            ? 'Analysis stopped before any positions were graded.'
            : 'Stockfish will grade every move in this tab.'

  return (
    <section className="report" aria-labelledby="report-title">
      <header className="report-head">
        <div className="report-title-wrap">
          <span className="eyebrow">Game report</span>
          <h1 id="report-title" className="game-title">
            {game.white} <span className="vs">vs</span> {game.black}
          </h1>
          <div className="game-meta">
            {meta && <span>{meta}</span>}
            {game.eco && <span className="meta-chip">{game.eco}</span>}
            {opening && (
              <span className="meta-chip opening-chip">
                <BookIcon size={13} />
                {opening}
              </span>
            )}
            <span className="meta-result" title="Game result">
              {game.result && game.result !== '*' ? formatResult(game.result) : 'Unfinished'}
            </span>
          </div>
        </div>

        <StartReviewAction
          className="report-cta"
          label={startLabel}
          sub={startSub}
          isAnalyzing={isAnalyzing}
          onClick={onStartReview}
        />
      </header>

      <div className="report-grid">
        <div className="report-main">
          <div className="coach-row report-coach" aria-live="polite">
            <CoachAvatar />
            <div className="coach-bubble">
              <h2 className="coach-title">{note.head}</h2>
              <p className="coach-text">{note.body}</p>
            </div>
          </div>

          <EvalGraph
            records={records}
            totalPlies={game.moves.length}
            currentPly={currentPly}
            onSelect={onSelectPly}
          />

          <ReportTable game={game} summary={summary} records={records} status={status} />

          <p className="report-disclaimer">
            <InfoIcon size={14} />
            Classifications, accuracy and the game rating are an independent approximation modelled on
            Chess.com's Game Review concepts. This is not Chess.com's algorithm, exact labels or
            official ratings.
          </p>
        </div>

        <aside className="report-side">
          <StartReviewAction
            className="card start-card"
            label={startLabel}
            sub={startSub}
            isAnalyzing={isAnalyzing}
            onClick={onStartReview}
          />

          <AnalysisPanel
            status={status}
            progress={progress}
            summary={summary}
            recordsCount={records.length}
            totalPlies={game.moves.length}
            depth={depth}
            isAnalyzing={isAnalyzing}
            error={error}
            engineStatus={engineStatus}
            engineError={engineError}
            onDepthChange={onDepthChange}
            onAnalyze={onAnalyze}
            onCancel={onCancel}
            onRetryEngine={onRetryEngine}
          />

          <AdvancedStats summary={summary} records={records} />

          <button type="button" className="btn btn-secondary btn-block" onClick={onReset}>
            <RefreshIcon size={15} />
            New game
          </button>
        </aside>
      </div>
    </section>
  )
}
