import { useEffect, useRef } from 'react'
import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import { formatEvalCompact } from '../../analysis/evalMath'
import type { MoveAnalysis, ParsedMove } from '../../analysis/types'
import { plural } from '../../utils/format'
import { ClassificationBadge } from '../common/ClassificationBadge'

export interface MoveListProps {
  records: MoveAnalysis[]
  moves: ParsedMove[]
  totalPlies: number
  currentPly: number
  onSelect: (ply: number) => void
}

export function MoveList({ records, moves, totalPlies, currentPly, onSelect }: MoveListProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const byPly = new Map(records.map((record) => [record.ply, record]))

  useEffect(() => {
    const container = scrollRef.current
    const active = container?.querySelector<HTMLElement>('[data-active="true"]')
    if (!container || !active) return

    // Scroll only the move-list pane. scrollIntoView() also moves the window,
    // which jumps the whole phone page away from the board.
    const listRect = container.getBoundingClientRect()
    const activeRect = active.getBoundingClientRect()
    if (activeRect.top < listRect.top) {
      container.scrollTop -= listRect.top - activeRect.top + 6
    } else if (activeRect.bottom > listRect.bottom) {
      container.scrollTop += activeRect.bottom - listRect.bottom + 6
    }
  }, [currentPly])

  const rows = Math.max(1, Math.ceil(totalPlies / 2))

  return (
    <section className="card movelist-card" aria-label="Move list">
      <div className="card-head moves-head">
        <div>
          <span className="eyebrow">Move list</span>
          <h2>
            {plural(Math.ceil(totalPlies / 2), 'move')}{' '}
            <span className="moves-sub">({plural(totalPlies, 'ply', 'plies')})</span>
          </h2>
        </div>
        <div className="moves-status">
          <span className="moves-analysed">{records.length}</span> analysed
        </div>
      </div>

      <div className="moves-scroll" ref={scrollRef}>
        {Array.from({ length: rows }, (_, rowIndex) => {
          const whitePly = rowIndex * 2 + 1
          const blackPly = rowIndex * 2 + 2
          return (
            <div className="move-row" key={rowIndex}>
              <span className="move-number">{rowIndex + 1}.</span>
              {[whitePly, blackPly].map((ply) => {
                const record = byPly.get(ply)
                const move = moves[ply - 1]
                const active = currentPly === ply
                if (ply > totalPlies) {
                  return <span className="move-empty" key={ply} />
                }
                return (
                  <button
                    key={ply}
                    type="button"
                    className={`move-btn ${active ? 'is-active' : ''}`}
                    data-active={active ? 'true' : undefined}
                    aria-current={active ? 'step' : undefined}
                    onClick={() => onSelect(ply)}
                    title={
                      record
                        ? MOVE_CLASSIFICATION_CONFIG.labels[record.classification].description
                        : 'Not analysed yet'
                    }
                  >
                    <span className="move-san">{record?.move.san ?? move?.san ?? '—'}</span>
                    <span className="move-tail">
                      {record && <ClassificationBadge classification={record.classification} size="sm" />}
                      {record && (
                        <span className="move-eval">{formatEvalCompact(record.evalAfterWhite)}</span>
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
          )
        })}
      </div>

      <details className="legend">
        <summary>Classification key</summary>
        <div className="legend-grid">
          {MOVE_CLASSIFICATION_CONFIG.classificationOrder.map((key) => {
            const label = MOVE_CLASSIFICATION_CONFIG.labels[key]
            return (
              <div className="legend-item" key={key}>
                <ClassificationBadge classification={key} size="sm" />
                <div>
                  <strong>{label.name}</strong>
                  <span>{label.description}</span>
                </div>
              </div>
            )
          })}
        </div>
        <p className="legend-note">
          Thresholds are adjustable in one config object: <code>classificationConfig.ts</code>.
        </p>
      </details>
    </section>
  )
}
