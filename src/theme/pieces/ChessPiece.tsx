import type { CSSProperties } from 'react'

export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
export type PieceColor = 'w' | 'b'

const NAMES: Record<PieceType, string> = {
  p: 'pawn',
  n: 'knight',
  b: 'bishop',
  r: 'rook',
  q: 'queen',
  k: 'king',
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

/**
 * Pieces come from the supplied reference set: twelve transparent PNGs, one
 * canvas and one baseline per colour, served from `public/pieces/`.
 */
export function ChessPiece({
  type,
  color,
  className,
  style,
  decorative = false,
  title,
}: ChessPieceProps) {
  const label = title ?? `${color === 'w' ? 'White' : 'Black'} ${NAMES[type]}`
  return (
    <img
      src={`${import.meta.env.BASE_URL}pieces/${color}${type}.png`}
      className={`chess-piece chess-piece-${color} ${className ?? ''}`}
      style={style}
      alt={decorative ? '' : label}
      role={decorative ? 'presentation' : 'img'}
      aria-hidden={decorative || undefined}
      draggable={false}
    />
  )
}
