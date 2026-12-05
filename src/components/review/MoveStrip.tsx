import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import type { MoveAnalysis, ParsedMove } from '../../analysis/types'
import { ChevronLeftIcon, ChevronRightIcon } from '../common/Icons'
import { ClassificationBadge } from '../common/ClassificationBadge'

export interface MoveStripProps {
  moves: ParsedMove[]
  records: MoveAnalysis[]
  totalPlies: number
  currentPly: number
  onSelect: (ply: number) => void
  onStep: (delta: number) => void
}

const WINDOW_SIZE = 5

export function MoveStrip({
  moves,
  records,
  totalPlies,
  currentPly,
  onSelect,
  onStep,
}: MoveStripProps) {
  const byPly = new Map(records.map((record) => [record.ply, record]))
  let start = Math.max(1, currentPly - Math.floor(WINDOW_SIZE / 2))
  let end = Math.min(totalPlies, start + WINDOW_SIZE - 1)
  start = Math.max(1, end - WINDOW_SIZE + 1)
  const windowPlies = Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index)

  return (
    <nav className="move-strip" aria-label="Move navigation">
      <button
        type="button"
        className="strip-nav"
        onClick={() => onStep(-1)}
        disabled={currentPly <= 0}
        aria-label="Previous move"
        title="Previous move (←)"
      >
        <ChevronLeftIcon size={20} />
      </button>

      <div className="strip-moves">
        {windowPlies.map((ply) => {
          const move = moves[ply - 1]
          if (!move) return null
          const record = byPly.get(ply)
          const active = ply === currentPly
          const label = record
            ? MOVE_CLASSIFICATION_CONFIG.labels[record.classification]
            : null
          return (
            <button
              key={ply}
              type="button"
              className={`strip-move ${active ? 'is-active' : ''}`}
              aria-current={active ? 'step' : undefined}
              aria-label={`${move.moveNumber}${move.color === 'w' ? '.' : '…'} ${move.san}${
                label ? `, ${label.name}` : ''
              }`}
              onClick={() => onSelect(ply)}
            >
              <span className="strip-san">
                {move.color === 'w' && <span className="strip-number">{move.moveNumber}.</span>}
                {move.san}
              </span>
              {record && <ClassificationBadge classification={record.classification} size="sm" />}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        className="strip-nav"
        onClick={() => onStep(1)}
        disabled={currentPly >= totalPlies}
        aria-label="Next move"
        title="Next move (→)"
      >
        <ChevronRightIcon size={20} />
      </button>
    </nav>
  )
}
