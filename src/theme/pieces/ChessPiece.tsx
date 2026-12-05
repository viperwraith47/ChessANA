import type { CSSProperties } from 'react'

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
export type PieceColor = 'w' | 'b'

interface Palette {
  body: string
  round: string
  stroke: string
  detail: string
  shade: string
  shine: string
  eye: string
  baseLine: string
}

const PALETTES: Record<PieceColor, Palette> = {
  w: {
    body: 'url(#neoPieceWhite)',
    round: 'url(#neoPieceWhiteRound)',
    stroke: '#3d4045',
    detail: '#b7b2a3',
    shade: 'rgba(74, 72, 62, 0.16)',
    shine: 'rgba(255, 255, 255, 0.92)',
    eye: '#2f3236',
    baseLine: 'rgba(61, 64, 69, 0.26)',
  },
  b: {
    body: 'url(#neoPieceBlack)',
    round: 'url(#neoPieceBlackRound)',
    stroke: '#15171a',
    detail: '#23262b',
    shade: 'rgba(0, 0, 0, 0.3)',
    shine: 'rgba(216, 222, 232, 0.34)',
    eye: '#0c0d0f',
    baseLine: 'rgba(226, 231, 239, 0.16)',
  },
}

const NAMES: Record<PieceType, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
}

/** Single outline weight for every silhouette, so the set reads as one family. */
const STROKE = 2.2

/**
 * The Neo-style reference pieces are broader than these silhouettes, so the
 * whole set is stretched horizontally on the board (and in the small king and
 * knight marks) instead of widening every path by hand. Vertical proportions
 * and the shared baseline are untouched.
 */
const HORIZONTAL_SCALE = 1.1

/**
 * Two-step pedestal shared by all six pieces. The plinth is the widest part of
 * the set, which keeps every piece sitting on the same baseline (y = 96).
 */
function Base({ palette, half }: { palette: Palette; half: number }) {
  const left = 50 - half
  const width = half * 2
  return (
    <g>
      <ellipse cx="50" cy="95.8" rx={half + 5} ry="2.2" fill="rgba(17, 22, 12, 0.22)" />
      <rect
        x={left}
        y="80.4"
        width={width}
        height="7.6"
        rx="2.5"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <rect
        x={left - 4}
        y="86.6"
        width={width + 8}
        height="9.4"
        rx="4.2"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d={`M${left - 1} 89.6 H${50 + half + 1}`}
        fill="none"
        stroke={palette.shine}
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d={`M${left} 93.7 H${50 + half}`}
        fill="none"
        stroke={palette.baseLine}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </g>
  )
}

function Pawn({ palette }: { palette: Palette }) {
  return (
    <g>
      <circle
        cx="50"
        cy="41.4"
        r="11.4"
        fill={palette.round}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <ellipse
        cx="45.7"
        cy="36.6"
        rx="4"
        ry="5.4"
        transform="rotate(-24 45.7 36.6)"
        fill={palette.shine}
        opacity="0.78"
      />
      <path
        d="M43.2 56.4 C43.6 65.4 40.2 74.2 38.4 82.2 H61.6 C59.8 74.2 56.4 65.4 56.8 56.4 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M42.2 50.6 Q50 48 57.8 50.6 L59.4 57.4 Q50 60.4 40.6 57.4 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M42.6 57.2 Q50 60.2 57.4 57.2"
        fill="none"
        stroke={palette.baseLine}
        strokeWidth="1.5"
      />
      <path
        d="M45.4 63.2 C44.6 69.8 42.8 75.4 41.6 80.4"
        fill="none"
        stroke={palette.shine}
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.45"
      />
      <Base palette={palette} half={17} />
    </g>
  )
}

function Rook({ palette }: { palette: Palette }) {
  return (
    <g>
      <path
        d="M25 24 V13.5 H33.2 V19 H40.4 V13.5 H47.4 V19 H52.6 V13.5 H59.6 V19 H66.8 V13.5 H75 V24 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M24.6 23.2 H75.4 Q77.6 23.2 77.2 25.4 L75.3 32.6 Q74.9 34.4 72.9 34.4 H27.1 Q25.1 34.4 24.7 32.6 L22.8 25.4 Q22.4 23.2 24.6 23.2 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M30.2 34 H69.8 L67.4 70.4 Q67.1 72.6 64.8 72.6 H35.2 Q32.9 72.6 32.6 70.4 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M31.4 37.4 H68.6"
        fill="none"
        stroke={palette.baseLine}
        strokeWidth="1.5"
        opacity="0.85"
      />
      <path
        d="M36.6 41 C35.8 52.4 34.9 63 34.1 69.8"
        fill="none"
        stroke={palette.shine}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.42"
      />
      <path
        d="M63.4 41 C64 52 64.7 62 65.3 69.6"
        fill="none"
        stroke={palette.shade}
        strokeWidth="4.2"
        strokeLinecap="round"
        opacity="0.55"
      />
      <rect
        x="30.4"
        y="70.8"
        width="39.2"
        height="8.6"
        rx="2.6"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M33.6 73.8 H66.4"
        fill="none"
        stroke={palette.shine}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.4"
      />
      <Base palette={palette} half={25} />
    </g>
  )
}

function Knight({ palette }: { palette: Palette }) {
  return (
    <g>
      <path
        d="M33 84 C32 76 33 67 36 59 C31 53 30 44 34 36 C37 29 42 24 47 22 L45.5 14 C45 11 49 10 50.5 13 L53 21 C58 18 63 20 66 25 C69 30 72 33 77 35 C80 36 81 40 78 42.5 C75 45 70 45 66 43.5 C64.5 47 62 50 58 52 C65 57 69 65 70 74 C71 78 70.5 81 71 84 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M53 21 L55.5 15 L58 21.5"
        fill="none"
        stroke={palette.baseLine}
        strokeWidth="1.4"
        strokeLinejoin="round"
        opacity="0.85"
      />
      <path
        d="M39 56 C36 49 37 40 40 33 C43 27 47 25 49 24"
        fill="none"
        stroke={palette.baseLine}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.8"
      />
      <path
        d="M47.4 25 C53 28.6 57.6 33.6 61.6 40"
        fill="none"
        stroke={palette.shine}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.34"
      />
      <circle cx="60" cy="31" r="2" fill={palette.eye} />
      <path
        d="M66 43 C63 44.5 61 45.5 58 46"
        fill="none"
        stroke={palette.baseLine}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M71.5 37.5 C72.8 38.3 73.2 39.4 72.5 40.2"
        fill="none"
        stroke={palette.detail}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path
        d="M63 25.5 C67 28.4 70 32 72 36.5"
        fill="none"
        stroke={palette.shade}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.32"
      />
      <Base palette={palette} half={24} />
    </g>
  )
}

function Bishop({ palette }: { palette: Palette }) {
  return (
    <g>
      <circle
        cx="50"
        cy="13.4"
        r="4.3"
        fill={palette.round}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M50 17 C55 20 60.4 25 64.4 31 C68.4 37 70.6 43 69.4 48.4 C67.8 55.6 59.6 61.4 50 61.4 C40.4 61.4 32.2 55.6 30.6 48.4 C29.4 43 31.6 37 35.6 31 C39.6 25 45 20 50 17 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M53.6 27.6 L64.6 43.8"
        fill="none"
        stroke={palette.stroke}
        strokeWidth="4.6"
        strokeLinecap="round"
        opacity="0.42"
      />
      <path
        d="M53.4 26.2 L64.2 42.4"
        fill="none"
        stroke={palette.shine}
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.55"
      />
      <path
        d="M52.6 29.2 L63.4 45"
        fill="none"
        stroke={palette.shade}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M34.8 46 C41.4 50.2 58.6 50.2 65.2 46"
        fill="none"
        stroke={palette.baseLine}
        strokeWidth="1.4"
        opacity="0.8"
      />
      <ellipse
        cx="43.8"
        cy="36.4"
        rx="3.4"
        ry="6.4"
        transform="rotate(-16 43.8 36.4)"
        fill={palette.shine}
        opacity="0.62"
      />
      <path
        d="M42.8 64.4 C43 71.8 39.8 78 37.6 82.4 H62.4 C60.2 78 57 71.8 57.2 64.4 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M35.6 60.6 Q50 56.4 64.4 60.6 L66 67.4 Q50 71.6 34 67.4 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M37.4 63.2 Q50 66.8 62.6 63.2"
        fill="none"
        stroke={palette.baseLine}
        strokeWidth="1.4"
      />
      <path
        d="M44.8 69 C44 74 42.4 77.8 41.2 81.2"
        fill="none"
        stroke={palette.shine}
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.42"
      />
      <Base palette={palette} half={23} />
    </g>
  )
}

function Queen({ palette }: { palette: Palette }) {
  const points = [
    { cx: 26, cy: 26.4 },
    { cx: 39.6, cy: 16.6 },
    { cx: 50, cy: 12.4 },
    { cx: 60.4, cy: 16.6 },
    { cx: 74, cy: 26.4 },
  ]
  return (
    <g>
      <path
        d="M25.4 45.6 L26.6 28 L36.2 36.2 L40.4 20.6 L47.6 33.4 L50 16.4 L52.4 33.4 L59.6 20.6 L63.8 36.2 L73.4 28 L74.6 45.6 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      {points.map((point) => (
        <circle
          key={`${point.cx}-${point.cy}`}
          cx={point.cx}
          cy={point.cy}
          r="3.5"
          fill={palette.round}
          stroke={palette.stroke}
          strokeWidth={STROKE}
        />
      ))}
      <path
        d="M40 51.6 C40.4 63 35.4 73.2 32.4 82.4 H67.6 C64.6 73.2 59.6 63 60 51.6 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M25.4 44.8 Q50 40.4 74.6 44.8 L73.2 52.6 Q50 57 26.8 52.6 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M26.8 48.8 Q50 53 73.2 48.8"
        fill="none"
        stroke={palette.baseLine}
        strokeWidth="1.4"
        opacity="0.9"
      />
      <path
        d="M44.4 55.6 C43.2 64.6 39.6 73.2 37.6 80.2"
        fill="none"
        stroke={palette.shine}
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.4"
      />
      <path
        d="M56.8 56.2 C57.8 65 60.8 73.4 62.6 80.2"
        fill="none"
        stroke={palette.shade}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.45"
      />
      <Base palette={palette} half={27} />
    </g>
  )
}

function King({ palette }: { palette: Palette }) {
  return (
    <g>
      <path
        d="M46.2 5.4 H53.8 V12 H63 V19.2 H53.8 V27.6 H46.2 V19.2 H37 V12 H46.2 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M40.4 52.6 C40.8 64.2 35.6 73.4 32.6 82.4 H67.4 C64.4 73.4 59.2 64.2 59.6 52.6 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M29.4 45.4 C29.4 36.4 35.4 30.8 42.6 30.2 C44.8 30 46.6 30.8 47.4 32.4 C48.2 30.6 49 28.8 50 27.8 C51 28.8 51.8 30.6 52.6 32.4 C53.4 30.8 55.2 30 57.4 30.2 C64.6 30.8 70.6 36.4 70.6 45.4 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M29 43.4 Q50 39 71 43.4 L70 51.6 Q50 56 30 51.6 Z"
        fill={palette.body}
        stroke={palette.stroke}
        strokeWidth={STROKE}
      />
      <path
        d="M30.4 47.6 Q50 51.8 69.6 47.6"
        fill="none"
        stroke={palette.baseLine}
        strokeWidth="1.4"
        opacity="0.9"
      />
      <path
        d="M42 33.2 C45 34.6 48 34.8 50 33.8 C52 34.8 55 34.6 58 33.2"
        fill="none"
        stroke={palette.shine}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.45"
      />
      <path
        d="M44.8 56.6 C43.6 65.4 40 73.6 38 80.8"
        fill="none"
        stroke={palette.shine}
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.4"
      />
      <path
        d="M56.8 57 C57.8 65.6 60.8 73.8 62.6 80.6"
        fill="none"
        stroke={palette.shade}
        strokeWidth="3.2"
        strokeLinecap="round"
        opacity="0.45"
      />
      <Base palette={palette} half={27} />
    </g>
  )
}

export interface ChessPieceProps {
  type: PieceType
  color: PieceColor
  className?: string
  style?: CSSProperties
  /** Set for decorative copies (labels are then provided by the parent). */
  decorative?: boolean
  title?: string
}

export function ChessPiece({
  type,
  color,
  className,
  style,
  decorative = false,
  title,
}: ChessPieceProps) {
  const palette = PALETTES[color]
  return (
    <svg
      viewBox="0 0 100 100"
      className={`chess-piece chess-piece-${color} ${className ?? ''}`}
      style={style}
      role={decorative ? 'presentation' : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : title ?? `${color === 'w' ? 'White' : 'Black'} ${NAMES[type]}`}
    >
      <g
        strokeLinejoin="round"
        strokeLinecap="round"
        transform={`translate(50 0) scale(${HORIZONTAL_SCALE} 1) translate(-50 0)`}
      >
        {type === 'p' && <Pawn palette={palette} />}
        {type === 'r' && <Rook palette={palette} />}
        {type === 'n' && <Knight palette={palette} />}
        {type === 'b' && <Bishop palette={palette} />}
        {type === 'q' && <Queen palette={palette} />}
        {type === 'k' && <King palette={palette} />}
      </g>
    </svg>
  )
}
