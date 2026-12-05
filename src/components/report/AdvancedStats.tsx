import { deriveStats } from '../../analysis/coach'
import type { AnalysisResult, MoveAnalysis } from '../../analysis/types'
import { BookIcon, ChartIcon, TargetIcon } from '../common/Icons'

export interface AdvancedStatsProps {
  summary: AnalysisResult | null
  records: MoveAnalysis[]
}

function percent(value: number | null): string {
  return value === null ? '—' : `${Math.round(value)}%`
}

function count(value: number | null): string {
  return value === null ? '—' : String(value)
}

export function AdvancedStats({ summary, records }: AdvancedStatsProps) {
  const white = deriveStats(summary, records, 'w')
  const black = deriveStats(summary, records, 'b')

  return (
    <section className="card stats-card" aria-labelledby="advanced-stats-title">
      <div className="stats-head">
        <h2 id="advanced-stats-title">Advanced stats</h2>
        <span>this run</span>
      </div>

      <div className="stats-table">
        <div className="stats-row stats-columns" aria-hidden="true">
          <span />
          <span>White</span>
          <span>Black</span>
        </div>
        <div className="stats-row">
          <span className="stats-label">
            <span className="stats-icon stats-icon-book">
              <BookIcon size={14} />
            </span>
            Opening
          </span>
          <span>{count(white.bookMoves)}</span>
          <span>{count(black.bookMoves)}</span>
        </div>
        <div className="stats-row">
          <span className="stats-label">
            <span className="stats-icon stats-icon-tactics">
              <TargetIcon size={14} />
            </span>
            Tactics
          </span>
          <span>{percent(white.bestRate)}</span>
          <span>{percent(black.bestRate)}</span>
        </div>
        <div className="stats-row">
          <span className="stats-label">
            <span className="stats-icon stats-icon-strategy">
              <ChartIcon size={14} />
            </span>
            Strategy
          </span>
          <span>{white.acpl === null ? '—' : Math.round(white.acpl)}</span>
          <span>{black.acpl === null ? '—' : Math.round(black.acpl)}</span>
        </div>
      </div>

      <p className="stats-note">
        Opening: book moves. Tactics: share of moves matching Stockfish's first choice. Strategy:
        average centipawn loss. Derived from this review, not official Chess.com stats.
      </p>
    </section>
  )
}
