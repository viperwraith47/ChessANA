import type { EngineStatus } from '../../hooks/useChessReview'
import { ChessPiece } from '../../theme/pieces/ChessPiece'
import { ChevronLeftIcon } from './Icons'

export interface AppBarProps {
  screen: 'landing' | 'report' | 'review'
  engineStatus: EngineStatus
  onBack: () => void
  onClose: () => void
}

function engineState(status: EngineStatus): string {
  if (status === 'ready') return 'READY'
  if (status === 'loading') return 'LOADING'
  return 'UNAVAILABLE'
}

function Brand({ asButton, onClose }: { asButton?: boolean; onClose?: () => void }) {
  const inner = (
    <>
      <span className="apphdr-mark" aria-hidden="true">
        <ChessPiece type="n" color="w" decorative />
      </span>
      <span className="apphdr-name">ChessANA</span>
    </>
  )
  if (asButton) {
    return (
      <button
        type="button"
        className="apphdr-brandbtn"
        onClick={onClose}
        aria-label="Back to the start"
        title="Back to the start"
      >
        {inner}
      </button>
    )
  }
  return <span className="apphdr-brand">{inner}</span>
}

export function AppBar({ screen, engineStatus, onBack, onClose }: AppBarProps) {
  if (screen === 'review') {
    return (
      <header className="apphdr">
        <button type="button" className="apphdr-back" onClick={onBack}>
          <ChevronLeftIcon size={16} />
          Game report
        </button>
        <span className="apphdr-side">STOCKFISH 19 · LOCAL</span>
      </header>
    )
  }

  if (screen === 'report') {
    return (
      <header className="apphdr">
        <Brand asButton onClose={onClose} />
        <div className="apphdr-right">
          <span className={`apphdr-status is-${engineStatus}`} role="status">
            <i className="apphdr-dot" aria-hidden="true" />
            STOCKFISH 19 · {engineState(engineStatus)}
          </span>
          <button type="button" className="apphdr-link" onClick={onClose}>
            New game
          </button>
        </div>
      </header>
    )
  }

  return (
    <header className="apphdr">
      <Brand />
      <span className="apphdr-side">STOCKFISH 19 · LOCAL</span>
    </header>
  )
}
