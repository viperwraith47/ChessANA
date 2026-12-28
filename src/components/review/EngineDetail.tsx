import { formatEval } from '../../analysis/evalMath'
import type { MoveAnalysis } from '../../analysis/types'

export interface EngineDetailProps {
  record: MoveAnalysis | null
}

export function EngineDetail({ record }: EngineDetailProps) {
  if (!record) {
    return (
      <div className="rv-engine-card">
        <p className="rv-engine-empty">
          Step to an analysed move to see Stockfish’s numbers, best line and full explanation.
        </p>
      </div>
    )
  }

  const mateSwing =
    record.lossCp >= 500 && (record.evalBefore.mate !== null || record.evalAfter.mate !== null)
  const lossText = mateSwing ? 'mate swing' : `−${(record.lossCp / 100).toFixed(2)}`
  const before = formatEval(record.evalBeforeWhite)
  const after = formatEval(record.evalAfterWhite)

  return (
    <div className="rv-engine-card">
      <div className="rv-engine-top">
        <span className="rv-engine-label">Best line</span>
        <span className="rv-engine-evals">
          {before} → {after}
          {!record.isBook && record.lossCp > 0 && (
            <span className="rv-loss" title="Centipawns given up versus Stockfish's best line">
              {lossText}
            </span>
          )}
        </span>
      </div>

      {record.bestLineText ? (
        <p className="rv-engine-line">{record.bestLineText}</p>
      ) : (
        <p className="rv-engine-line">—</p>
      )}

      <details className="rv-engine-more">
        <summary>Full note</summary>
        {record.explanation && <p>{record.explanation}</p>}
        <dl>
          {record.expectedLineText && (
            <div>
              <dt>Expected line</dt>
              <dd>{record.expectedLineText}</dd>
            </div>
          )}
          {!record.playedBest && record.bestMoveSan && (
            <div>
              <dt>Engine pick</dt>
              <dd>{record.bestMoveSan}</dd>
            </div>
          )}
          <div>
            <dt>Move accuracy</dt>
            <dd>{record.accuracy.toFixed(0)}%</dd>
          </div>
          <div>
            <dt>Depth</dt>
            <dd>{record.depth || '—'}</dd>
          </div>
        </dl>
        {record.classification === 'book' && (
          <p>Theory is named from a small bundled opening book, not Chess.com’s master database.</p>
        )}
      </details>
    </div>
  )
}
