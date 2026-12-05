import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import type { AnalysisProgress, AnalysisResult } from '../../analysis/types'
import type { EngineStatus, ReviewStatus } from '../../hooks/useChessReview'
import { formatDuration, plural } from '../../utils/format'
import { AlertIcon, ChevronRightIcon } from '../common/Icons'

export interface AnalysisPanelProps {
  status: ReviewStatus
  progress: AnalysisProgress | null
  summary: AnalysisResult | null
  recordsCount: number
  totalPlies: number
  depth: number
  isAnalyzing: boolean
  error: string | null
  engineStatus: EngineStatus
  engineError: string | null
  onDepthChange: (depth: number) => void
  onAnalyze: () => void
  onCancel: () => void
  onRetryEngine: () => void
}

function statusTitle(
  status: ReviewStatus,
  progress: AnalysisProgress | null,
  recordsCount: number,
): string {
  if (status === 'analyzing') {
    if (progress && progress.completed >= progress.total) return 'Finishing the review…'
    return 'Analysing every position…'
  }
  if (status === 'complete') return 'Review complete'
  if (status === 'cancelled') return 'Analysis stopped'
  if (status === 'error') return 'Analysis failed'
  return recordsCount > 0 ? 'Ready to continue' : 'Ready to analyse'
}

export function AnalysisPanel({
  status,
  progress,
  summary,
  recordsCount,
  totalPlies,
  depth,
  isAnalyzing,
  error,
  engineStatus,
  engineError,
  onDepthChange,
  onAnalyze,
  onCancel,
  onRetryEngine,
}: AnalysisPanelProps) {
  const percent =
    progress && progress.total > 0
      ? Math.min(100, (progress.completed / progress.total) * 100)
      : status === 'complete'
        ? 100
        : 0
  const currentDepth = progress?.depth || depth

  const progressLabel = (() => {
    if (status === 'analyzing' && progress) {
      const position = Math.min(progress.total, progress.completed + 1)
      return `Position ${position} of ${progress.total} · depth ${currentDepth || '…'}`
    }
    if (status === 'complete') {
      return `${plural(recordsCount, 'ply', 'plies')} analysed · depth ${progress?.depth || depth}`
    }
    if (status === 'cancelled') {
      return `${plural(recordsCount, 'ply', 'plies')} of ${plural(totalPlies, 'ply', 'plies')} analysed`
    }
    if (status === 'error') return 'Stockfish could not finish'
    return `Stockfish 19 · ${depth} ply search · MultiPV 2`
  })()

  return (
    <section className="card analysis-card" aria-labelledby="analysis-title">
      <div className="card-head">
        <div>
          <span className="eyebrow">Engine review</span>
          <h2 id="analysis-title">{statusTitle(status, progress, recordsCount)}</h2>
        </div>
        <span className={`status-dot status-${status}`} aria-hidden="true" />
      </div>

      <div
        className="progress-track"
        role="progressbar"
        aria-label="Analysis progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(percent)}
      >
        <div className="progress-bar" style={{ width: `${percent}%` }} />
      </div>
      <div className="progress-meta">
        <span>{progressLabel}</span>
        {progress && <span>{formatDuration(progress.elapsedMs)}</span>}
      </div>

      <div className="depth-row">
        <label className="depth-field">
          <span>Search depth</span>
          <select
            value={depth}
            onChange={(event) => onDepthChange(Number(event.target.value))}
            disabled={isAnalyzing}
          >
            {MOVE_CLASSIFICATION_CONFIG.engine.depthOptions.map((option) => (
              <option key={option.depth} value={option.depth}>
                {option.label} · {option.depth}
              </option>
            ))}
          </select>
        </label>
        <div className="analysis-actions">
          {isAnalyzing ? (
            <button type="button" className="btn btn-secondary" onClick={onCancel}>
              Cancel
            </button>
          ) : (
            <button type="button" className="btn btn-secondary" onClick={onAnalyze}>
              {summary ? 'Re-analyse' : 'Analyse game'}
              <ChevronRightIcon size={16} />
            </button>
          )}
        </div>
      </div>

      {(error || engineStatus === 'error') && (
        <div className="analysis-alert" role="alert">
          <AlertIcon size={16} />
          <span>{engineStatus === 'error' ? engineError ?? 'Stockfish failed to load.' : error}</span>
          {engineStatus === 'error' && (
            <button type="button" className="link-button" onClick={onRetryEngine}>
              Retry engine
            </button>
          )}
        </div>
      )}
    </section>
  )
}
