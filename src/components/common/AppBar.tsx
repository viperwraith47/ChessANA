import type { EngineStatus } from '../../hooks/useChessReview'
import { ChessPiece } from '../../theme/pieces/ChessPiece'
import { ChevronLeftIcon, CloseIcon } from './Icons'

export interface AppBarProps {
  hasGame: boolean
  screen: 'report' | 'review'
  engineStatus: EngineStatus
  onBack: () => void
  onClose: () => void
}

function engineLabel(status: EngineStatus): string {
  if (status === 'ready') return 'Stockfish 19 ready'
  if (status === 'loading') return 'Loading Stockfish'
  return 'Engine unavailable'
}

export function AppBar({ hasGame, screen, engineStatus, onBack, onClose }: AppBarProps) {
  return (
    <header className="app-bar">
      <div className="app-bar-left">
        {hasGame && (
          <button
            type="button"
            className="app-bar-icon"
            onClick={screen === 'review' ? onBack : onClose}
            aria-label={screen === 'review' ? 'Back to game report' : 'Load another game'}
            title={screen === 'review' ? 'Back to game report' : 'Load another game'}
          >
            {screen === 'review' ? <ChevronLeftIcon size={21} /> : <CloseIcon size={19} />}
          </button>
        )}
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <ChessPiece type="n" color="b" decorative />
          </span>
          <span className="brand-name">Chess Review</span>
        </div>
      </div>

      {hasGame && <span className="app-bar-title">Game review</span>}

      <div className="app-bar-right">
        <span
          className={`engine-pill engine-${engineStatus}`}
          role="status"
          aria-label={engineLabel(engineStatus)}
          title={engineLabel(engineStatus)}
        >
          <span className="ping" />
          <span className="engine-label">{engineLabel(engineStatus)}</span>
        </span>
      </div>
    </header>
  )
}
