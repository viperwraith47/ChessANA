import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import { bestAlternative, coachBody, coachHeadline } from '../../analysis/coach'
import { formatEval } from '../../analysis/evalMath'
import type { ChessReviewState } from '../../hooks/useChessReview'
import { formatDate } from '../../utils/format'
import { ChessBoard } from '../board/ChessBoard'
import { EvalBar } from '../board/EvalBar'
import { CoachAvatar } from '../common/CoachAvatar'
import { ClassificationBadge } from '../common/ClassificationBadge'
import { ChevronLeftIcon, ChevronRightIcon, FlipIcon, TargetIcon } from '../common/Icons'
import { EngineDetail } from './EngineDetail'
import { MoveList } from './MoveList'

export interface ReviewScreenProps {
  review: ChessReviewState
}

function evalWord(value: ChessReviewState['currentEvalWhite']): string | null {
  if (!value) return null
  if (value.mate !== null) {
    if (value.mate === 0) return 'checkmate'
    return `mate in ${Math.abs(value.mate)}`
  }
  return formatEval(value)
}

export function ReviewScreen({ review }: ReviewScreenProps) {
  const {
    game,
    records,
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
    isAnalyzing,
    step,
    jumpTo,
    flip,
    setShowBestMove,
    setDepth,
    analyze,
    cancel,
  } = review

  if (!game) return null

  const lastMove =
    currentPly > 0
      ? { from: game.moves[currentPly - 1].from, to: game.moves[currentPly - 1].to }
      : null
  const accentColor = currentRecord
    ? MOVE_CLASSIFICATION_CONFIG.labels[currentRecord.classification].color
    : null
  const fen = currentFen ?? game.startFen
  const turn = fen.split(' ')[1] === 'b' ? 'Black' : 'White'
  const dateText = formatDate(game.date)

  const headline = currentRecord
    ? coachHeadline(currentRecord)
    : currentPly === 0
      ? 'Starting position'
      : 'No verdict for this move'
  const body = currentRecord
    ? coachBody(currentRecord)
    : currentPly === 0
      ? "Step forward to see Stockfish's verdict on the first move."
      : status === 'cancelled'
        ? 'Analysis stopped before this move was reached. Re-analyse from the report to grade it.'
        : totalPlies === 0
          ? 'This game has no moves to review.'
          : 'This move has not been analysed yet.'
  const alternative = currentRecord ? bestAlternative(currentRecord) : null
  const pillEval = evalWord(currentEvalWhite)
  const analysingPercent =
    progress && progress.total > 0
      ? Math.min(100, Math.round((progress.completed / progress.total) * 100))
      : null

  return (
    <div className="rv">
      <div className="rv-main">
        <div className="rv-meta">
          <span>
            {game.white} — {game.black}
            {dateText ? ` · ${dateText}` : ''}
          </span>
          <span className="rv-dot" aria-hidden="true" />
          <span className="mono">
            {currentPly} / {totalPlies}
          </span>
          <span className="rv-dot" aria-hidden="true" />
          <span>{turn} to move</span>
        </div>

        <div className="rv-stage">
          <button
            type="button"
            className="rv-nav"
            onClick={() => step(-1)}
            disabled={currentPly <= 0}
            aria-label="Previous move"
            title="Previous move (←)"
          >
            <ChevronLeftIcon size={22} />
          </button>

          <div className="rv-board-wrap">
            <EvalBar evaluation={currentEvalWhite} />
            <div className="rv-board">
              <ChessBoard
                fen={fen}
                orientation={orientation}
                lastMove={lastMove}
                checkSquare={checkSquare}
                accentColor={accentColor}
                classification={currentRecord?.classification ?? null}
                bestMoveUci={bestMoveUci}
                showBestMove={showBestMove}
                ply={currentPly}
              />
            </div>
          </div>

          <button
            type="button"
            className="rv-nav"
            onClick={() => step(1)}
            disabled={currentPly >= totalPlies}
            aria-label="Next move"
            title="Next move (→)"
          >
            <ChevronRightIcon size={22} />
          </button>
        </div>

        <div className="rv-pill" aria-live="polite">
          <CoachAvatar className="rv-pill-avatar" />
          {currentRecord && (
            <ClassificationBadge classification={currentRecord.classification} size="md" />
          )}
          <span className="rv-pill-text">{headline}</span>
          {pillEval && <span className="rv-pill-eval">· {pillEval}</span>}
        </div>
      </div>

      <aside className="rv-panel" aria-label="Review panel">
        <div className="rv-panel-head">
          <h2>Move review</h2>
          <div className="rv-panel-tools">
            <button
              type="button"
              className="rv-iconbtn"
              onClick={flip}
              aria-label="Flip board"
              title="Flip board"
            >
              <FlipIcon size={17} />
            </button>
            <button
              type="button"
              className={`rv-iconbtn${showBestMove ? ' is-on' : ''}`}
              onClick={() => setShowBestMove(!showBestMove)}
              aria-pressed={showBestMove}
              aria-label="Show the engine's best move"
              title="Show the engine's best move on the board"
            >
              <TargetIcon size={17} />
            </button>
          </div>
        </div>

        <div className="rv-panel-coach">
          <CoachAvatar className="rv-panel-avatar" />
          <div style={{ minWidth: 0 }}>
            <p className="rv-panel-coach-title">{headline}</p>
            <p className="rv-panel-coach-body">{body}</p>
            {alternative && <p className="rv-panel-coach-best">{alternative}</p>}
            <p className="rv-panel-coach-meta mono">
              {currentRecord
                ? `${Math.round(currentRecord.accuracy)}% MOVE ACCURACY · DEPTH ${
                    currentRecord.depth || '—'
                  }`
                : 'NO MOVE SELECTED'}
            </p>
          </div>
        </div>

        <div className="rv-moves">
          <div className="rv-moves-head">
            <span className="eyebrow">Moves</span>
            <span className="mono">{totalPlies} plies</span>
          </div>
          <MoveList
            records={records}
            moves={game.moves}
            totalPlies={totalPlies}
            currentPly={currentPly}
            onSelect={jumpTo}
          />
        </div>

        <div className="rv-engine">
          <span className="eyebrow">Engine detail</span>
          <EngineDetail record={currentRecord} />
        </div>

        <div className="rv-depth">
          <span className="eyebrow">Search depth</span>
          <div className="rv-depth-pills" role="group" aria-label="Search depth">
            {MOVE_CLASSIFICATION_CONFIG.engine.depthOptions.map((option) => (
              <button
                key={option.depth}
                type="button"
                className={depth === option.depth ? 'is-active' : ''}
                aria-pressed={depth === option.depth}
                onClick={() => setDepth(option.depth)}
                disabled={isAnalyzing}
                title={option.hint}
              >
                {option.label} {option.depth}
              </button>
            ))}
          </div>
          <div className="rv-depth-foot">
            {isAnalyzing ? (
              <button type="button" onClick={cancel}>
                {analysingPercent !== null
                  ? `Cancel analysis · ${analysingPercent}%`
                  : 'Cancel analysis'}
              </button>
            ) : (
              <button type="button" onClick={() => analyze()}>
                Re-analyse game
              </button>
            )}
            <span>
              {isAnalyzing
                ? `depth ${progress?.depth || depth} · keeps the loaded game`
                : 'keeps the loaded game'}
            </span>
          </div>
        </div>
      </aside>
    </div>
  )
}
