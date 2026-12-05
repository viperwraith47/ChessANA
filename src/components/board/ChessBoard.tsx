import { MOVE_CLASSIFICATION_CONFIG } from '../../analysis/classificationConfig'
import type { ClassificationKey } from '../../analysis/types'
import { ChessPiece, type PieceColor, type PieceType } from '../../theme/pieces/ChessPiece'
import { BookIcon } from '../common/Icons'

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const

interface BoardPiece {
  type: PieceType
  color: PieceColor
}

export interface ChessBoardProps {
  fen: string
  orientation?: 'w' | 'b'
  lastMove?: { from: string; to: string } | null
  checkSquare?: string | null
  /** Classification colour for the move highlight and played-move arrow. */
  accentColor?: string | null
  classification?: ClassificationKey | null
  bestMoveUci?: string | null
  showBestMove?: boolean
  decorative?: boolean
}

function parseBoard(fen: string): Map<string, BoardPiece> {
  const board = new Map<string, BoardPiece>()
  const placement = fen.split(' ')[0] ?? ''
  const rows = placement.split('/')
  rows.forEach((row, rowIndex) => {
    const rank = 8 - rowIndex
    let fileIndex = 0
    for (const symbol of row) {
      if (/\d/.test(symbol)) {
        fileIndex += Number(symbol)
        continue
      }
      const color: PieceColor = symbol === symbol.toUpperCase() ? 'w' : 'b'
      const type = symbol.toLowerCase() as PieceType
      board.set(`${FILES[fileIndex]}${rank}`, { type, color })
      fileIndex += 1
    }
  })
  return board
}

function squareCenter(square: string, orientation: 'w' | 'b'): { x: number; y: number } {
  const file = square.charCodeAt(0) - 97
  const rank = Number(square[1]) - 1
  const column = orientation === 'w' ? file : 7 - file
  const row = orientation === 'w' ? 7 - rank : rank
  return { x: column * 12.5 + 6.25, y: row * 12.5 + 6.25 }
}

function isUciMove(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(value)
}

function hexToRgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  const full = value.length === 3 ? value.split('').map((part) => part + part).join('') : value
  if (!/^[0-9a-f]{6}$/i.test(full)) return `rgba(247, 247, 105, ${alpha})`
  const r = Number.parseInt(full.slice(0, 2), 16)
  const g = Number.parseInt(full.slice(2, 4), 16)
  const b = Number.parseInt(full.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** A thick coach arrow that stays readable on both board colours. */
function buildArrowPoints(
  from: { x: number; y: number },
  to: { x: number; y: number },
): string | null {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy)
  if (length < 4) return null

  const ux = dx / length
  const uy = dy / length
  const px = -uy
  const py = ux

  const startInset = 3
  const tipInset = 2
  const headLength = Math.min(6.2, length * 0.48)
  const headHalf = 3.2
  const shaftHalf = 1.35

  const sx = from.x + ux * startInset
  const sy = from.y + uy * startInset
  const tx = to.x - ux * tipInset
  const ty = to.y - uy * tipInset
  const bx = tx - ux * headLength
  const by = ty - uy * headLength

  const point = (x: number, y: number) => `${x.toFixed(2)},${y.toFixed(2)}`
  return [
    point(sx + px * shaftHalf, sy + py * shaftHalf),
    point(bx + px * shaftHalf, by + py * shaftHalf),
    point(bx + px * headHalf, by + py * headHalf),
    point(tx, ty),
    point(bx - px * headHalf, by - py * headHalf),
    point(bx - px * shaftHalf, by - py * shaftHalf),
    point(sx - px * shaftHalf, sy - py * shaftHalf),
  ].join(' ')
}

export function ChessBoard({
  fen,
  orientation = 'w',
  lastMove = null,
  checkSquare = null,
  accentColor = null,
  classification = null,
  bestMoveUci = null,
  showBestMove = false,
  decorative = false,
}: ChessBoardProps) {
  const pieces = parseBoard(fen)
  const fileOrder = orientation === 'w' ? FILES : [...FILES].reverse()
  const rankOrder = orientation === 'w' ? RANKS : [...RANKS].reverse()
  const label = classification ? MOVE_CLASSIFICATION_CONFIG.labels[classification] : null
  const turn = fen.split(' ')[1] === 'b' ? 'Black' : 'White'
  const boardLabel = decorative
    ? undefined
    : `Chess board, ${turn} to move${lastMove ? `, last move ${lastMove.from} to ${lastMove.to}` : ''}${label ? `, ${label.name}` : ''}`

  const bestArrowVisible =
    !decorative &&
    showBestMove &&
    isUciMove(bestMoveUci) &&
    (!lastMove ||
      bestMoveUci.slice(0, 2) !== lastMove.from ||
      bestMoveUci.slice(2, 4) !== lastMove.to)
  const playedArrow =
    !decorative &&
    !bestArrowVisible &&
    lastMove &&
    classification !== null &&
    classification !== 'book'
      ? lastMove
      : null
  const playedFrom = playedArrow ? squareCenter(playedArrow.from, orientation) : null
  const playedTo = playedArrow ? squareCenter(playedArrow.to, orientation) : null
  const playedPoints =
    playedFrom && playedTo ? buildArrowPoints(playedFrom, playedTo) : null

  const bestFrom = bestArrowVisible ? squareCenter(bestMoveUci.slice(0, 2), orientation) : null
  const bestTo = bestArrowVisible ? squareCenter(bestMoveUci.slice(2, 4), orientation) : null
  const bestPoints = bestFrom && bestTo ? buildArrowPoints(bestFrom, bestTo) : null

  const moveTint = accentColor ?? '#cbb678'
  const highlightFrom = lastMove ? hexToRgba(moveTint, 0.18) : undefined
  const highlightTo = lastMove ? hexToRgba(moveTint, 0.4) : undefined

  return (
    <div className="board-frame">
      <div
        className="board"
        role={decorative ? 'presentation' : 'img'}
        aria-label={boardLabel}
      >
        {rankOrder.map((rank, displayRow) =>
          fileOrder.map((file, displayColumn) => {
            const square = `${file}${rank}`
            const piece = pieces.get(square)
            const light = (file.charCodeAt(0) - 97 + rank) % 2 === 0
            const isTo = lastMove?.to === square
            const classes = [
              'square',
              light ? 'light' : 'dark',
              lastMove?.from === square ? 'last-from' : '',
              isTo ? 'last-to' : '',
              checkSquare === square ? 'in-check' : '',
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <div
                key={square}
                className={classes}
                style={
                  !decorative && lastMove
                    ? {
                        ['--move-from' as string]: highlightFrom,
                        ['--move-to' as string]: isTo ? highlightTo : highlightFrom,
                      }
                    : undefined
                }
              >
                {piece && (
                  <ChessPiece
                    type={piece.type}
                    color={piece.color}
                    decorative
                    className="board-piece"
                  />
                )}
                {displayRow === 7 && (
                  <span className={`coord coord-file ${light ? 'on-light' : 'on-dark'}`} aria-hidden="true">
                    {file}
                  </span>
                )}
                {displayColumn === 0 && (
                  <span className={`coord coord-rank ${light ? 'on-light' : 'on-dark'}`} aria-hidden="true">
                    {rank}
                  </span>
                )}
                {!decorative && isTo && label && (
                  <span
                    className="board-badge"
                    style={{ background: label.color }}
                    aria-hidden="true"
                  >
                    {classification === 'book' ? (
                      <BookIcon size={15} />
                    ) : (
                      <span>{label.symbol}</span>
                    )}
                  </span>
                )}
              </div>
            )
          }),
        )}

        {(playedPoints || bestPoints) && (
          <svg className="board-arrow" viewBox="0 0 100 100" aria-hidden="true">
            {bestPoints && (
              <polygon
                points={bestPoints}
                fill="#2f5d3a"
                stroke="rgba(247, 246, 243, 0.72)"
                strokeWidth="0.7"
                strokeLinejoin="round"
                opacity="0.92"
              />
            )}
            {playedPoints && (
              <polygon
                points={playedPoints}
                fill={accentColor ?? '#cbb678'}
                stroke="rgba(247, 246, 243, 0.72)"
                strokeWidth="0.7"
                strokeLinejoin="round"
                opacity="0.92"
              />
            )}
          </svg>
        )}
      </div>
    </div>
  )
}
