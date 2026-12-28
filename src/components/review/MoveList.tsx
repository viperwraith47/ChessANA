import { useEffect, useRef } from 'react'
import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import type { MoveAnalysis, ParsedMove } from '../../analysis/types'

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
    // which jumps a phone page away from the board.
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
    <div className="rv-movelist" ref={scrollRef} role="group" aria-label="Move list">
      {Array.from({ length: rows }, (_, rowIndex) => {
        const whitePly = rowIndex * 2 + 1
        const blackPly = rowIndex * 2 + 2
        return (
          <div className="rv-move-row" key={rowIndex}>
            <span className="rv-move-num" aria-hidden="true">
              {rowIndex + 1}
            </span>
            {[whitePly, blackPly].map((ply) => {
              if (ply > totalPlies) {
                return <span className="rv-move-empty" key={ply} />
              }
              const record = byPly.get(ply)
              const move = moves[ply - 1]
              const active = currentPly === ply
              const label = record
                ? MOVE_CLASSIFICATION_CONFIG.labels[record.classification]
                : null
              return (
                <button
                  key={ply}
                  type="button"
                  className={`rv-move-btn${active ? ' is-active' : ''}`}
                  data-active={active ? 'true' : undefined}
                  aria-current={active ? 'step' : undefined}
                  aria-label={`${move?.moveNumber ?? ''}${move?.color === 'w' ? '.' : '…'} ${
                    move?.san ?? ''
                  }${label ? `, ${label.name}` : ''}`}
                  title={label ? label.description : 'Not analysed yet'}
                  onClick={() => onSelect(ply)}
                >
                  <span
                    className="rv-move-dot"
                    aria-hidden="true"
                    style={{ background: label ? label.color : '#d8d5cd' }}
                  />
                  <span className="rv-move-san">{move?.san ?? '—'}</span>
                </button>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
