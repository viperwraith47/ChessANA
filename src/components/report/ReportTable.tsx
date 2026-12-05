import { useState } from 'react'
import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import { estimateRating } from '../../analysis/coach'
import type {
  AnalysisResult,
  ClassificationKey,
  Color,
  MoveAnalysis,
  ParsedGame,
  PlayerSummary,
  ReviewPhase,
} from '../../analysis/types'
import { plural } from '../../utils/format'
import { ChessPiece } from '../../theme/pieces/ChessPiece'
import { ChevronDownIcon } from '../common/Icons'
import { ClassificationBadge } from '../common/ClassificationBadge'

const PRIMARY_ROWS: ClassificationKey[] = [
  'brilliant',
  'great',
  'best',
  'mistake',
  'miss',
  'blunder',
]

export interface ReportTableProps {
  game: ParsedGame
  summary: AnalysisResult | null
  records: MoveAnalysis[]
  status: ReviewPhase
}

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

function PlayerColumn({
  color,
  name,
  rating,
  moveCount,
}: {
  color: Color
  name: string
  rating?: string
  moveCount: number
}) {
  return (
    <div className="report-player">
      <span className="report-player-name" title={name}>
        {name}
      </span>
      {rating && <span className="report-player-rating">{rating}</span>}
      <span className={`report-avatar avatar-${color}`} aria-hidden="true">
        <ChessPiece type="k" color={color} decorative />
      </span>
      <span className="report-player-moves">{plural(moveCount, 'move')}</span>
    </div>
  )
}

export function ReportTable({ game, summary, records, status }: ReportTableProps) {
  const [expanded, setExpanded] = useState(false)
  const hasSummary = summary !== null
  const white = summary?.white ?? null
  const black = summary?.black ?? null
  const whiteRecords = records.filter((record) => record.move.color === 'w')
  const blackRecords = records.filter((record) => record.move.color === 'b')
  const whiteMoveCount = whiteRecords.length > 0 ? whiteRecords.length : white?.moveCount ?? 0
  const blackMoveCount = blackRecords.length > 0 ? blackRecords.length : black?.moveCount ?? 0
  const whiteAccuracy = accuracyCell(white, hasSummary, status)
  const blackAccuracy = accuracyCell(black, hasSummary, status)
  const whiteRating = summary ? estimateRating(white?.accuracy ?? null, white?.scoredMoveCount ?? 0) : null
  const blackRating = summary ? estimateRating(black?.accuracy ?? null, black?.scoredMoveCount ?? 0) : null
  const ratingNote = summary ? 'from accuracy' : status === 'analyzing' ? 'awaiting' : 'not rated'
  const rows = expanded ? MOVE_CLASSIFICATION_CONFIG.classificationOrder : PRIMARY_ROWS

  return (
    <section className="card report-table-card" aria-label="Game report">
      <div className="report-table">
        <div className="report-row report-players-row">
          <span className="report-row-label">
            Players
          </span>
          <PlayerColumn
            color="w"
            name={game.white}
            rating={game.whiteElo}
            moveCount={whiteMoveCount}
          />
          <span aria-hidden="true" />
          <PlayerColumn
            color="b"
            name={game.black}
            rating={game.blackElo}
            moveCount={blackMoveCount}
          />
        </div>

        <div className="report-row">
          <span className="report-row-label">Accuracy</span>
          <span
            className="accuracy-box"
            aria-label={`White accuracy ${whiteAccuracy.value}, ${whiteAccuracy.note}`}
          >
            <span className="accuracy-number">{whiteAccuracy.value}</span>
            <span className="accuracy-note">{whiteAccuracy.note}</span>
          </span>
          <span aria-hidden="true" />
          <span
            className="accuracy-box"
            aria-label={`Black accuracy ${blackAccuracy.value}, ${blackAccuracy.note}`}
          >
            <span className="accuracy-number">{blackAccuracy.value}</span>
            <span className="accuracy-note">{blackAccuracy.note}</span>
          </span>
        </div>

        {rows.map((key) => {
          const label = MOVE_CLASSIFICATION_CONFIG.labels[key]
          const whiteCount = whiteRecords.filter((record) => record.classification === key).length
          const blackCount = blackRecords.filter((record) => record.classification === key).length
          return (
            <div className="report-row report-classification-row" key={key}>
              <span className="report-row-label">{label.name}</span>
              <span
                className={`report-count ${whiteCount === 0 ? 'is-zero' : ''}`}
                style={{ color: label.color }}
                aria-label={`White ${label.name}: ${whiteCount}`}
              >
                {whiteCount}
              </span>
              <span className="report-icon" aria-hidden="true">
                <ClassificationBadge classification={key} size="md" />
              </span>
              <span
                className={`report-count ${blackCount === 0 ? 'is-zero' : ''}`}
                style={{ color: label.color }}
                aria-label={`Black ${label.name}: ${blackCount}`}
              >
                {blackCount}
              </span>
            </div>
          )
        })}

        <div className="report-table-expand">
          <button
            type="button"
            className="table-expand-button"
            aria-expanded={expanded}
            onClick={() => setExpanded((value) => !value)}
          >
            <ChevronDownIcon size={16} className={expanded ? 'is-open' : ''} />
            {expanded ? 'Show key labels' : 'Show all labels'}
          </button>
        </div>

        <div className="report-row report-rating-row">
          <span className="report-row-label">
            Game rating <span className="row-hint">estimate</span>
          </span>
          <span
            className="accuracy-box"
            aria-label={`White estimated game rating ${whiteRating ?? 'not available'}, ${ratingNote}`}
            title="Rough estimate from accuracy, not an official rating."
          >
            <span className="accuracy-number">{whiteRating ?? '—'}</span>
            <span className="accuracy-note">{ratingNote}</span>
          </span>
          <span aria-hidden="true" />
          <span
            className="accuracy-box"
            aria-label={`Black estimated game rating ${blackRating ?? 'not available'}, ${ratingNote}`}
            title="Rough estimate from accuracy, not an official rating."
          >
            <span className="accuracy-number">{blackRating ?? '—'}</span>
            <span className="accuracy-note">{ratingNote}</span>
          </span>
        </div>
      </div>
    </section>
  )
}
