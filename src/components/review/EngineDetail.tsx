import { formatEval } from '../../analysis/evalMath'
import type { MoveAnalysis } from '../../analysis/types'
import { ChevronDownIcon, InfoIcon } from '../common/Icons'

export interface EngineDetailProps {
  record: MoveAnalysis | null
}

export function EngineDetail({ record }: EngineDetailProps) {
  if (!record) {
    return (
      <section className="card detail-card detail-empty">
        <span className="eyebrow">Engine detail</span>
        <p>Step to an analysed move to see Stockfish’s numbers, best line and full explanation.</p>
      </section>
    )
  }

  const mateSwing =
    record.lossCp >= 500 && (record.evalBefore.mate !== null || record.evalAfter.mate !== null)
  const lossText = mateSwing ? 'mate swing' : `−${(record.lossCp / 100).toFixed(2)}`

  return (
    <section className="card detail-card">
      <details>
        <summary className="detail-summary">
          <span className="detail-summary-main">
            <span className="eyebrow">Engine detail</span>
            <span className="detail-evals">
              {formatEval(record.evalBeforeWhite)}
              <span aria-hidden="true">→</span>
              {formatEval(record.evalAfterWhite)}
            </span>
          </span>
          {!record.isBook && record.lossCp > 0 && (
            <span
              className="loss-chip"
              title={
                mateSwing
                  ? 'The evaluation swung across a forced mate'
                  : "Centipawns given up versus Stockfish's best line"
              }
            >
              {lossText}
            </span>
          )}
          <ChevronDownIcon size={17} className="detail-chevron" />
        </summary>

        <div className="detail-body">
          <p className="detail-explanation">{record.explanation}</p>

          <dl className="detail-grid">
            {record.bestLineText && (
              <div>
                <dt>Best line</dt>
                <dd>{record.bestLineText}</dd>
              </div>
            )}
            {record.expectedLineText && (
              <div>
                <dt>Expected</dt>
                <dd>{record.expectedLineText}</dd>
              </div>
            )}
            {!record.playedBest && record.bestMoveSan && (
              <div>
                <dt>Engine pick</dt>
                <dd>{record.bestMoveSan}</dd>
              </div>
            )}
          </dl>

          <p className="detail-meta">
            <InfoIcon size={13} />
            Eval from White’s side · {record.accuracy.toFixed(0)}% move accuracy · depth{' '}
            {record.depth || '—'}
          </p>

          {record.classification === 'book' && (
            <p className="detail-footnote">
              Theory is named from a small bundled opening book, not Chess.com’s master database.
            </p>
          )}
        </div>
      </details>
    </section>
  )
}
