import { useEffect, useMemo, useRef, useState } from 'react'
import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import { formatEval, formatEvalCompact } from '../../analysis/evalMath'
import type { ClassificationKey, MoveAnalysis, NumericEval } from '../../analysis/types'

const WIDTH = 600
const HEIGHT = 214
const LEFT = 32
const RIGHT = 582
const TOP = 14
const BOTTOM = 184
const MID = (TOP + BOTTOM) / 2
const MAX_PAWNS = 8

const KEY_MOVES: ClassificationKey[] = ['brilliant', 'great', 'miss', 'mistake', 'blunder']

interface Point {
  ply: number
  x: number
  y: number
  evaluation: NumericEval
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function pawnValue(evaluation: NumericEval): number {
  if (evaluation.mate !== null) return evaluation.cp > 0 ? MAX_PAWNS : -MAX_PAWNS
  return clamp(evaluation.cp / 100, -MAX_PAWNS, MAX_PAWNS)
}

export interface EvalGraphProps {
  records: MoveAnalysis[]
  totalPlies: number
  currentPly: number
  onSelect: (ply: number) => void
}

export function EvalGraph({ records, totalPlies, currentPly, onSelect }: EvalGraphProps) {
  const svgRef = useRef<SVGSVGElement | null>(null)
  const draggingRef = useRef(false)
  const graphSelectRef = useRef<number | null>(null)
  const [hoverPly, setHoverPly] = useState<number | null>(null)
  const [chartWidth, setChartWidth] = useState(WIDTH)

  // SVG text and markers scale with the viewBox. Measure the rendered width
  // so ticks stay at one readable size in the 790 px report, the 330 px rail
  // and the 390 px phone layout.
  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return
    const observer = new ResizeObserver(([entry]) => {
      const width = entry?.contentRect.width
      if (width && width > 0) setChartWidth(width)
    })
    observer.observe(svg)
    return () => observer.disconnect()
  }, [])

  const unit = WIDTH / Math.max(1, chartWidth)
  const tickFont = 10.5 * unit
  const dotRadius = (key: boolean) => (key ? 5 : 2.9) * unit
  const cursorRadius = 5.5 * unit

  // The board/move list are the owners of the current ply. Drop a stale hover
  // so the graph cursor and tooltip cannot describe a different ply after a
  // keyboard or move-list jump. A selection made on the graph keeps its hover.
  useEffect(() => {
    if (graphSelectRef.current === currentPly) {
      graphSelectRef.current = null
      return
    }
    setHoverPly(null)
  }, [currentPly])

  const points = useMemo(() => {
    const values: (NumericEval | null)[] = new Array(totalPlies + 1).fill(null)
    if (records[0]) values[0] = records[0].evalBeforeWhite
    for (const record of records) {
      if (record.ply <= totalPlies) values[record.ply] = record.evalAfterWhite
    }
    return values
  }, [records, totalPlies])

  const step = totalPlies > 0 ? (RIGHT - LEFT) / totalPlies : 0
  const xFor = (ply: number) => (totalPlies > 0 ? LEFT + ply * step : (LEFT + RIGHT) / 2)
  const yFor = (evaluation: NumericEval) =>
    MID - (pawnValue(evaluation) / MAX_PAWNS) * (MID - TOP)

  const segments = useMemo(() => {
    const output: Point[][] = []
    let current: Point[] = []
    for (let ply = 0; ply <= totalPlies; ply += 1) {
      const evaluation = points[ply]
      if (!evaluation) {
        if (current.length > 0) output.push(current)
        current = []
        continue
      }
      current.push({ ply, x: xFor(ply), y: yFor(evaluation), evaluation })
    }
    if (current.length > 0) output.push(current)
    return output
  }, [points, totalPlies, step])

  const linePath = (segment: Point[]) =>
    segment
      .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
      .join(' ')

  // The reference graph fills the space above the curve with White's colour,
  // leaving Black's colour underneath.
  const areaPath = (segment: Point[]) => {
    if (segment.length === 0) return ''
    const line = linePath(segment)
    const first = segment[0]
    const last = segment[segment.length - 1]
    return `${line} L${last.x.toFixed(2)} ${TOP} L${first.x.toFixed(2)} ${TOP} Z`
  }

  const plyFromClientX = (clientX: number): number => {
    const svg = svgRef.current
    if (!svg) return 0
    const rect = svg.getBoundingClientRect()
    const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1)
    const x = ratio * WIDTH
    if (totalPlies === 0) return 0
    return clamp(Math.round((x - LEFT) / step), 0, totalPlies)
  }

  const select = (ply: number) => {
    graphSelectRef.current = ply
    setHoverPly(ply)
    onSelect(ply)
  }

  const activePly = hoverPly ?? currentPly
  const activeRecord = activePly > 0 ? records[activePly - 1] ?? null : null
  const activeEval = points[activePly] ?? null
  const activeLabel = activePly === 0 ? 'Starting position' : activeRecord?.move.san ?? 'Not analysed yet'
  const activeClassification = activeRecord?.classification ?? null
  const activeX = clamp(xFor(activePly), LEFT, RIGHT)

  const moveTicks = useMemo(() => {
    if (totalPlies === 0) return [0]
    const ticks = new Set<number>([0, totalPlies])
    for (let i = 1; i <= 4; i += 1) ticks.add(Math.round((totalPlies * i) / 5))
    return [...ticks].sort((a, b) => a - b)
  }, [totalPlies])

  const currentEvaluation = points[currentPly] ?? null

  return (
    <section className="card graph-card" aria-label="Evaluation graph">
      <div className="graph-head">
        <span className="graph-label">
          Evaluation
          <span className="graph-legend" aria-hidden="true">
            <span className="legend-swatch white" /> White
            <span className="legend-swatch black" /> Black
          </span>
        </span>
        <span className="graph-eval" title="Current evaluation, from White’s side">
          {currentEvaluation ? formatEval(currentEvaluation) : '—'}
        </span>
      </div>

      <div className="graph-wrap">
        <svg
          ref={svgRef}
          className="graph-svg"
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          role="slider"
          tabIndex={0}
          aria-label="Evaluation graph. Use the left and right arrow keys to change move."
          aria-valuemin={0}
          aria-valuemax={totalPlies}
          aria-valuenow={currentPly}
          aria-valuetext={`${currentPly === 0 ? 'Starting position' : `Ply ${currentPly}`}, ${
            currentEvaluation ? formatEval(currentEvaluation) : 'not analysed'
          }`}
          onPointerDown={(event) => {
            draggingRef.current = true
            event.currentTarget.setPointerCapture(event.pointerId)
            select(plyFromClientX(event.clientX))
          }}
          onPointerMove={(event) => {
            const ply = plyFromClientX(event.clientX)
            setHoverPly(ply)
            if (draggingRef.current) onSelect(ply)
          }}
          onPointerUp={(event) => {
            draggingRef.current = false
            event.currentTarget.releasePointerCapture?.(event.pointerId)
          }}
          onPointerCancel={() => {
            draggingRef.current = false
          }}
          onPointerLeave={() => {
            if (!draggingRef.current) setHoverPly(null)
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowLeft') {
              event.preventDefault()
              onSelect(clamp(currentPly - 1, 0, totalPlies))
            } else if (event.key === 'ArrowRight') {
              event.preventDefault()
              onSelect(clamp(currentPly + 1, 0, totalPlies))
            } else if (event.key === 'Home') {
              event.preventDefault()
              onSelect(0)
            } else if (event.key === 'End') {
              event.preventDefault()
              onSelect(totalPlies)
            }
          }}
        >
          <rect
            x={LEFT}
            y={TOP}
            width={RIGHT - LEFT}
            height={BOTTOM - TOP}
            className="graph-bg"
            rx="7"
          />

          {segments.map((segment, index) => (
            <path
              key={`segment-${index}`}
              d={areaPath(segment)}
              className="graph-area"
            />
          ))}

          {segments.map((segment, index) => (
            <path
              key={`line-${index}`}
              d={linePath(segment)}
              className="graph-line"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          <line
            x1={LEFT}
            x2={RIGHT}
            y1={MID}
            y2={MID}
            className="graph-axis-main"
            vectorEffect="non-scaling-stroke"
          />

          {records.map((record) => {
            if (!points[record.ply]) return null
            const evaluation = points[record.ply]!
            const color = MOVE_CLASSIFICATION_CONFIG.labels[record.classification].color
            const key = KEY_MOVES.includes(record.classification)
            return (
              <circle
                key={`marker-${record.ply}`}
                cx={xFor(record.ply)}
                cy={yFor(evaluation)}
                r={dotRadius(key)}
                fill={color}
                stroke="#f3f2ee"
                strokeWidth="1.3"
                vectorEffect="non-scaling-stroke"
              />
            )
          })}

          <line
            x1={activeX}
            x2={activeX}
            y1={TOP}
            y2={BOTTOM}
            className="graph-cursor"
            vectorEffect="non-scaling-stroke"
          />
          {activeEval && (
            <circle
              cx={xFor(activePly)}
              cy={yFor(activeEval)}
              r={cursorRadius}
              className="graph-cursor-dot"
            />
          )}

          {moveTicks.map((ply) => (
            <text
              key={`tick-${ply}`}
              x={clamp(xFor(ply), LEFT + 12, RIGHT - 12)}
              y={HEIGHT - 9}
              fontSize={tickFont}
              className="graph-move-label"
              textAnchor="middle"
            >
              {ply === 0 ? 'Start' : Math.ceil(ply / 2)}
            </text>
          ))}
        </svg>

        {records.length === 0 && (
          <div className="graph-empty">The evaluation curve appears here as Stockfish works.</div>
        )}

        {hoverPly !== null && records.length > 0 && (
          <div
            className="graph-tooltip"
            style={{ left: `clamp(96px, ${(activeX / WIDTH) * 100}%, calc(100% - 96px))` }}
            aria-hidden="true"
          >
            <strong>{activeLabel}</strong>
            <span>{activeEval ? formatEvalCompact(activeEval) : '—'}</span>
            {activeClassification && (
              <em>{MOVE_CLASSIFICATION_CONFIG.labels[activeClassification].name}</em>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
