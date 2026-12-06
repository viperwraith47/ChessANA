import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChessPiece, type PieceColor, type PieceType } from '../../theme/pieces/ChessPiece'
import { parseBoard, squareOffset, type BoardPiece } from './boardPieces'

interface TrackedPiece {
  /** Stable across moves so React keeps the same DOM node and CSS can transition it. */
  id: number
  type: PieceType
  color: PieceColor
  square: string
}

export interface PieceLayerProps {
  fen: string
  orientation: 'w' | 'b'
  /** Current ply. A one-ply change animates; bigger jumps snap to the new position. */
  ply?: number | null
  /** Set false for static/decorative boards. */
  animate?: boolean
}

interface Store {
  fen: string
  orientation: 'w' | 'b'
  ply: number | null
  pieces: TrackedPiece[]
  nextId: number
}

function seed(board: Map<string, BoardPiece>): { pieces: TrackedPiece[]; nextId: number } {
  const pieces: TrackedPiece[] = []
  board.forEach((piece, square) => {
    pieces.push({ id: pieces.length, type: piece.type, color: piece.color, square })
  })
  return { pieces, nextId: pieces.length }
}

function squareDistance(a: string, b: string): number {
  return Math.max(
    Math.abs(a.charCodeAt(0) - b.charCodeAt(0)),
    Math.abs(Number(a[1]) - Number(b[1])),
  )
}

/**
 * Carry piece identity from one position to the next: squares that emptied are
 * matched to squares that filled up, preferring the same piece type and the
 * shortest travel. Castling, en passant and promotion all fall out of this,
 * and a piece that moved keeps its id, so its slot transitions to the new square.
 */
function reconcile(previous: TrackedPiece[], board: Map<string, BoardPiece>, nextId: { current: number }): TrackedPiece[] {
  const previousBySquare = new Map(previous.map((piece) => [piece.square, piece]))
  const kept: TrackedPiece[] = []
  const still = new Set<string>()

  board.forEach((piece, square) => {
    const prior = previousBySquare.get(square)
    if (prior && prior.type === piece.type && prior.color === piece.color) {
      kept.push(prior)
      still.add(square)
    }
  })

  const available = previous.filter((piece) => !still.has(piece.square))
  const arrivals: Array<{ square: string; piece: BoardPiece }> = []
  board.forEach((piece, square) => {
    if (!still.has(square)) arrivals.push({ square, piece })
  })
  arrivals.sort((a, b) => a.square.localeCompare(b.square))

  for (const arrival of arrivals) {
    let bestIndex = -1
    let bestScore = Number.POSITIVE_INFINITY
    available.forEach((candidate, index) => {
      const samePiece = candidate.type === arrival.piece.type && candidate.color === arrival.piece.color
      const score = squareDistance(candidate.square, arrival.square) + (samePiece ? 0 : 100)
      if (score < bestScore) {
        bestScore = score
        bestIndex = index
      }
    })

    if (bestIndex >= 0) {
      const [source] = available.splice(bestIndex, 1)
      kept.push({
        id: source.id,
        type: arrival.piece.type,
        color: arrival.piece.color,
        square: arrival.square,
      })
    } else {
      kept.push({
        id: nextId.current,
        type: arrival.piece.type,
        color: arrival.piece.color,
        square: arrival.square,
      })
      nextId.current += 1
    }
  }

  return kept
}

export function PieceLayer({ fen, orientation, ply = null, animate = true }: PieceLayerProps) {
  const initial = useRef<{ pieces: TrackedPiece[]; nextId: number } | null>(null)
  if (initial.current === null) initial.current = seed(parseBoard(fen))

  const [pieces, setPieces] = useState<TrackedPiece[]>(initial.current.pieces)
  const [instant, setInstant] = useState(false)
  const store = useRef<Store>({
    fen,
    orientation,
    ply,
    pieces: initial.current.pieces,
    nextId: initial.current.nextId,
  })

  useLayoutEffect(() => {
    const previous = store.current
    if (previous.fen === fen && previous.orientation === orientation && previous.ply === ply) return

    const board = parseBoard(fen)
    const nextId = { current: previous.nextId }
    const nextPieces = reconcile(previous.pieces, board, nextId)
    const stepwise =
      animate &&
      previous.orientation === orientation &&
      (previous.ply === null || ply === null || Math.abs(ply - previous.ply) === 1)

    store.current = { fen, orientation, ply, pieces: nextPieces, nextId: nextId.current }
    setInstant(!stepwise)
    setPieces(nextPieces)
  }, [fen, orientation, ply, animate])

  // Drop the no-motion flag once the snapped frame has painted, so the next
  // single step starts its transition cleanly.
  useEffect(() => {
    if (!instant) return
    const frame = requestAnimationFrame(() => setInstant(false))
    return () => cancelAnimationFrame(frame)
  }, [instant])

  // Ids only ever grow, so ordering by id keeps the DOM children in a fixed
  // sequence: React then updates a slot's transform in place. If the order
  // tracked board order instead, React would re-insert the moved slot and the
  // browser would drop the transition (a re-inserted node has no previous style).
  const ordered = [...pieces].sort((a, b) => a.id - b.id)

  return (
    <div className={instant ? 'piece-layer is-instant' : 'piece-layer'} aria-hidden="true">
      {ordered.map((piece) => {
        const { column, row } = squareOffset(piece.square, orientation)
        return (
          <div
            key={piece.id}
            className="piece-slot"
            style={{ transform: `translate3d(${column * 100}%, ${row * 100}%, 0)` }}
          >
            <ChessPiece type={piece.type} color={piece.color} decorative className="board-piece" />
          </div>
        )
      })}
    </div>
  )
}
