import type { PieceColor, PieceType } from '../../theme/pieces/ChessPiece'

export const BOARD_FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const
export const BOARD_RANKS = [8, 7, 6, 5, 4, 3, 2, 1] as const

export interface BoardPiece {
  type: PieceType
  color: PieceColor
}

/** Read the piece placement field of a FEN into a square → piece map. */
export function parseBoard(fen: string): Map<string, BoardPiece> {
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
      board.set(`${BOARD_FILES[fileIndex]}${rank}`, { type, color })
      fileIndex += 1
    }
  })
  return board
}

/** Display grid cell (0–7 on both axes) for a square in the given orientation. */
export function squareOffset(square: string, orientation: 'w' | 'b'): { column: number; row: number } {
  const file = square.charCodeAt(0) - 97
  const rank = Number(square[1]) - 1
  return orientation === 'w'
    ? { column: file, row: 7 - rank }
    : { column: 7 - file, row: rank }
}
