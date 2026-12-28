import { useState } from 'react'
import { buildReportNote, deriveStats, estimateRating } from '../../analysis/coach'
import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import type {
  AnalysisProgress,
  AnalysisResult,
  MoveAnalysis,
  ParsedGame,
  PlayerSummary,
  ReviewPhase,
} from '../../analysis/types'
import type { EngineStatus, ReviewStatus } from '../../hooks/useChessReview'
import { formatDate, formatResult, plural } from '../../utils/format'
import { ArrowRightIcon, ChevronDownIcon } from '../common/Icons'
import { CoachAvatar } from '../common/CoachAvatar'
import { EvalGraph } from '../graph/EvalGraph'

interface AccuracyCell {
  value: string
  note: string
}

function accuracyCell(
  player: PlayerSummary | null,
  hasSummary: boolean,
  status: ReviewPhase,
): AccuracyCell {
  if (!hasSummary || !player) {
    if (status === 'analyzing') return { value: '—', note: 'Analysing' }
    if (status === 'cancelled') return { value: '—', note: 'Partial analysis' }
    if (status === 'error') return { value: '—', note: 'Analysis failed' }
    return { value: '—', note: 'Awaiting engine' }
  }
  if (player.moveCount === 0) return { value: '—', note: 'No moves' }
  if (player.scoredMoveCount === 0) {
    return {
      value: '—',
      note: player.counts.book === player.moveCount ? 'Book only' : 'No scored moves',
    }
  }
  if (!Number.isFinite(player.accuracy)) return { value: '—', note: 'Not scored' }
  return { value: player.accuracy.toFixed(1), note: `${Math.round(player.acpl)} ACPL` }
}

const pct = (value: number | null): string =>
  value === null ? '—' : `${Math.round(value)}%`
const acplText = (value: number | null): string =>
  value === null ? '—' : String(Math.round(value))

const BEST_KEYS = ['brilliant', 'great', 'best'] as const
const ERROR_KEYS = ['inaccuracy', 'mistake', 'miss', 'blunder'] as const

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
  onSelectPly,
}: GameReportProps) {
  const [expanded, setExpanded] = useState(false)

  const note = buildReportNote(game, summary, records, status)
  const opening = summary?.opening ?? game.openingHeader ?? null
  const dateText = formatDate(game.date)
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
  const startSub =
    isAnalyzing && progress
      ? `${progress.completed} of ${progress.total} positions · depth ${progress.depth || depth}`
      : summary
        ? `${plural(records.length, 'ply', 'plies')} analysed · depth ${progress?.depth || depth}`
        : canEnter
          ? `Analysis stopped after ${plural(records.length, 'ply', 'plies')}.`
          : status === 'error'
            ? 'Analysis failed. Check the engine message.'
            : status === 'cancelled'
              ? 'Analysis stopped before any positions were graded.'
              : 'Stockfish will grade every move in this tab.'

  const whiteRecords = records.filter((record) => record.move.color === 'w')
  const blackRecords = records.filter((record) => record.move.color === 'b')
  const hasRecords = records.length > 0
  const countOf = (list: MoveAnalysis[], key: string) =>
    list.filter((record) => record.classification === key).length
  const sumKeys = (list: MoveAnalysis[], keys: readonly string[]) =>
    keys.reduce((total, key) => total + countOf(list, key), 0)

  const bestWhite = sumKeys(whiteRecords, BEST_KEYS)
  const bestBlack = sumKeys(blackRecords, BEST_KEYS)
  const errorsWhite = sumKeys(whiteRecords, ERROR_KEYS)
  const errorsBlack = sumKeys(blackRecords, ERROR_KEYS)

  const whiteMoves = whiteRecords.length > 0 ? whiteRecords.length : summary?.white.moveCount ?? 0
  const blackMoves = blackRecords.length > 0 ? blackRecords.length : summary?.black.moveCount ?? 0

  const whiteAcc = accuracyCell(summary?.white ?? null, summary !== null, status)
  const blackAcc = accuracyCell(summary?.black ?? null, summary !== null, status)
  const whiteRating = summary
    ? estimateRating(summary.white.accuracy, summary.white.scoredMoveCount)
    : null
  const blackRating = summary
    ? estimateRating(summary.black.accuracy, summary.black.scoredMoveCount)
    : null

  const statsWhite = deriveStats(summary, records, 'w')
  const statsBlack = deriveStats(summary, records, 'b')

  const num = (value: number) => (hasRecords ? String(value) : '—')

  return (
    <section className="rpt-inner" aria-labelledby="report-title">
      <header className="rpt-head">
        <div>
          <span className="eyebrow">Game report</span>
          <h1 id="report-title" className="rpt-title">
            {game.white} <span className="rpt-vs">vs</span> {game.black}
          </h1>
          <div className="rpt-meta">
            {game.result && game.result !== '*' && (
              <>
                <span className="rpt-result">{formatResult(game.result)}</span>
                <span className="rpt-dot" aria-hidden="true" />
              </>
            )}
            {dateText && (
              <>
                <span>{dateText}</span>
                <span className="rpt-dot" aria-hidden="true" />
              </>
            )}
            {opening && (
              <>
                <span>{opening}</span>
                <span className="rpt-dot" aria-hidden="true" />
              </>
            )}
            {game.eco && (
              <>
                <span className="rpt-eco">{game.eco}</span>
                <span className="rpt-dot" aria-hidden="true" />
              </>
            )}
            <span className="rpt-moves">{game.moves.length} moves</span>
          </div>
        </div>

        <div className="rpt-cta">
          <button
            type="button"
            className="rpt-start"
            onClick={onStartReview}
            disabled={isAnalyzing}
          >
            {isAnalyzing && <span className="spinner" aria-hidden="true" />}
            {startLabel}
            {!isAnalyzing && <ArrowRightIcon size={15} />}
          </button>
          <p className="rpt-sub mono">{startSub}</p>

          {isAnalyzing ? (
            <>
              <div
                className="rpt-progress"
                role="progressbar"
                aria-label="Analysis progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(percent)}
              >
                <i style={{ width: `${percent}%` }} />
              </div>
              <div className="rpt-tools">
                <button type="button" className="rpt-quiet" onClick={onCancel}>
                  Cancel analysis
                </button>
              </div>
            </>
          ) : (
            <div className="rpt-tools">
              <label className="sr-only" htmlFor="rpt-depth">
                Search depth
              </label>
              <select
                id="rpt-depth"
                className="rpt-depth"
                value={depth}
                onChange={(event) => onDepthChange(Number(event.target.value))}
              >
                {MOVE_CLASSIFICATION_CONFIG.engine.depthOptions.map((option) => (
                  <option key={option.depth} value={option.depth}>
                    {option.label} · {option.depth}
                  </option>
                ))}
              </select>
              <button type="button" className="rpt-quiet" onClick={onAnalyze}>
                {summary ? 'Re-analyse' : 'Analyse game'}
              </button>
            </div>
          )}

          {(error || engineStatus === 'error') && (
            <p className="rpt-alert" role="alert">
              <span>
                {engineStatus === 'error'
                  ? engineError ?? 'Stockfish failed to load.'
                  : error}
              </span>
              {engineStatus === 'error' && (
                <button type="button" className="rpt-quiet" onClick={onRetryEngine}>
                  Retry engine
                </button>
              )}
            </p>
          )}
        </div>
      </header>

      <div className="rpt-coach" aria-live="polite">
        <CoachAvatar className="rpt-avatar" />
        <div>
          <p className="rpt-coach-head">{note.head}</p>
          <p className="rpt-coach-body">{note.body}</p>
        </div>
      </div>

      <div className="rpt-accuracy">
        <div className="rpt-acc">
          <div className="rpt-acc-head">
            <span className="eyebrow">White</span>
            <span className="rpt-acc-name">{game.white}</span>
            <span className="mono rpt-acc-moves">{plural(whiteMoves, 'move')}</span>
          </div>
          <div className="rpt-acc-num">
            {whiteAcc.value}
            {whiteAcc.value !== '—' && <span className="rpt-acc-pct">%</span>}
          </div>
          <div className="mono rpt-acc-meta">
            <span>ACCURACY</span>
            <span>{whiteAcc.note}</span>
            <span>RATING ≈ {whiteRating ?? '—'}</span>
          </div>
        </div>

        <div className="rpt-acc rpt-acc-b">
          <div className="rpt-acc-head">
            <span className="mono rpt-acc-moves">{plural(blackMoves, 'move')}</span>
            <span className="rpt-acc-name">{game.black}</span>
            <span className="eyebrow">Black</span>
          </div>
          <div className="rpt-acc-num">
            {blackAcc.value}
            {blackAcc.value !== '—' && <span className="rpt-acc-pct">%</span>}
          </div>
          <div className="mono rpt-acc-meta">
            <span>ACCURACY</span>
            <span>{blackAcc.note}</span>
            <span>RATING ≈ {blackRating ?? '—'}</span>
          </div>
        </div>
      </div>

      <div className="rpt-graph">
        <EvalGraph
          records={records}
          totalPlies={game.moves.length}
          currentPly={currentPly}
          onSelect={onSelectPly}
        />
      </div>

      <section className="rpt-summary" aria-labelledby="rpt-summary-title">
        <div className="rpt-summary-head">
          <h2 id="rpt-summary-title" className="eyebrow">
            Summary
          </h2>
          <button
            type="button"
            className="rpt-toggle"
            aria-expanded={expanded}
            aria-controls="rpt-breakdown"
            onClick={() => setExpanded((value) => !value)}
          >
            <span>{expanded ? 'Hide breakdown' : 'Show breakdown'}</span>
            <ChevronDownIcon size={14} className={expanded ? 'is-open' : ''} />
          </button>
        </div>

        <div className="rpt-bento-card">
          <div className="rpt-bento">
            <div className="rpt-cell">
              <span className="eyebrow">Best moves</span>
              <div className="rpt-cell-nums">
                <div>
                  <div className="rpt-big">{num(bestWhite)}</div>
                  <div className="rpt-cell-label">White</div>
                </div>
                <div>
                  <div className="rpt-big">{num(bestBlack)}</div>
                  <div className="rpt-cell-label">Black</div>
                </div>
              </div>
              <p className="rpt-cell-note">Brilliant, great and best — combined.</p>
            </div>

            <div className="rpt-cell">
              <span className="eyebrow">Errors</span>
              <div className="rpt-cell-nums">
                <div>
                  <div className="rpt-big">{num(errorsWhite)}</div>
                  <div className="rpt-cell-label">White</div>
                </div>
                <div>
                  <div className="rpt-big">{num(errorsBlack)}</div>
                  <div className="rpt-cell-label">Black</div>
                </div>
              </div>
              <p className="rpt-cell-note">Inaccuracy, mistake, miss and blunder — combined.</p>
            </div>

            <div className="rpt-cell rpt-cell-dark">
              <span className="eyebrow">Game rating · estimate</span>
              <div className="rpt-cell-nums">
                <div>
                  <div className="rpt-big">{whiteRating ?? '—'}</div>
                  <div className="rpt-cell-label">White</div>
                </div>
                <div>
                  <div className="rpt-big">{blackRating ?? '—'}</div>
                  <div className="rpt-cell-label">Black</div>
                </div>
              </div>
              <p className="rpt-cell-note">Rough estimate from accuracy. Not an Elo.</p>
            </div>

            <div className="rpt-cell">
              <div className="rpt-cell-top">
                <span className="eyebrow">Advanced</span>
                <span className="mono rpt-wb">WHITE · BLACK</span>
              </div>
              <div className="rpt-adv">
                <div>
                  <span>Opening</span>
                  <span>
                    {hasRecords ? statsWhite.bookMoves : '—'} ·{' '}
                    {hasRecords ? statsBlack.bookMoves : '—'}
                  </span>
                </div>
                <div>
                  <span>Tactics</span>
                  <span>
                    {pct(statsWhite.bestRate)} · {pct(statsBlack.bestRate)}
                  </span>
                </div>
                <div>
                  <span>Strategy</span>
                  <span>
                    {acplText(statsWhite.acpl)} · {acplText(statsBlack.acpl)}
                  </span>
                </div>
              </div>
              <p className="rpt-cell-note">Book moves · first-choice share · average centipawn loss.</p>
            </div>
          </div>

          {expanded && (
            <div className="rpt-breakdown" id="rpt-breakdown">
              <div>
                <span className="eyebrow">All ten labels</span>
                <table className="rpt-table">
                  <caption className="sr-only">
                    Move classifications for White and Black
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col" aria-label="Colour" />
                      <th scope="col">Label</th>
                      <th scope="col" className="num">
                        White
                      </th>
                      <th scope="col" className="num">
                        Black
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {MOVE_CLASSIFICATION_CONFIG.classificationOrder.map((key) => {
                      const label = MOVE_CLASSIFICATION_CONFIG.labels[key]
                      const whiteCount = countOf(whiteRecords, key)
                      const blackCount = countOf(blackRecords, key)
                      return (
                        <tr key={key}>
                          <td>
                            <span
                              className="rpt-dot"
                              style={{ background: label.color }}
                              aria-hidden="true"
                            />
                          </td>
                          <td className="label">{label.name}</td>
                          <td className={`num${whiteCount === 0 ? ' is-zero' : ''}`}>
                            {whiteCount}
                          </td>
                          <td className={`num${blackCount === 0 ? ' is-zero' : ''}`}>
                            {blackCount}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div>
                <span className="eyebrow">Advanced stats</span>
                <div className="rpt-adv-detail">
                  <div>
                    <div>
                      <div className="name">Opening</div>
                      <div className="desc">book moves played</div>
                    </div>
                    <span className="val">
                      {statsWhite.bookMoves} <i>·</i> {statsBlack.bookMoves}
                    </span>
                  </div>
                  <div>
                    <div>
                      <div className="name">Tactics</div>
                      <div className="desc">share matching Stockfish's first choice</div>
                    </div>
                    <span className="val">
                      {pct(statsWhite.bestRate)} <i>·</i> {pct(statsBlack.bestRate)}
                    </span>
                  </div>
                  <div>
                    <div>
                      <div className="name">Strategy</div>
                      <div className="desc">average centipawn loss</div>
                    </div>
                    <span className="val">
                      {acplText(statsWhite.acpl)} <i>·</i> {acplText(statsBlack.acpl)}
                    </span>
                  </div>
                </div>
                <p className="rpt-adv-note">
                  Derived from this review run, not official Chess.com metrics.
                </p>
              </div>
            </div>
          )}
        </div>
      </section>

      <p className="rpt-foot">
        Classifications, accuracy and the game rating are an independent approximation of
        Chess.com's Game Review — not Chess.com's algorithm or official ratings.
      </p>
    </section>
  )
}
