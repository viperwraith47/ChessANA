import { Chess } from 'chess.js'

/** Convert UCI moves from a FEN into SAN, stopping at the first illegal move. */
export function pvToSan(fen: string, uciMoves: string[], limit = 6): string[] {
  const chess = new Chess()
  try {
    chess.load(fen)
  } catch {
    return []
  }

  const sans: string[] = []
  for (const uci of uciMoves.slice(0, limit)) {
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) break
    try {
      const move = chess.move({
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        ...(uci.length > 4 ? { promotion: uci[4] } : {}),
      })
      sans.push(move.san)
    } catch {
      break
    }
  }
  return sans
}

/** Convert a single UCI move to SAN. */
export function uciToSan(fen: string, uci: string): string | null {
  return pvToSan(fen, [uci], 1)[0] ?? null
}

/** Add move numbers to a SAN sequence that starts from the given FEN. */
export function numberedPvLine(fen: string, sans: string[]): string {
  if (sans.length === 0) return ''

  const fields = fen.split(' ')
  const startTurn = fields[1] === 'b' ? 'b' : 'w'
  let moveNumber = Number.parseInt(fields[5] ?? '1', 10)
  if (!Number.isFinite(moveNumber)) moveNumber = 1

  const parts: string[] = []
  let index = 0

  if (startTurn === 'b') {
    parts.push(`${moveNumber}...${sans[0]}`)
    index = 1
    moveNumber += 1
  }

  while (index < sans.length) {
    const whiteMove = sans[index]
    const blackMove = sans[index + 1]
    parts.push(blackMove ? `${moveNumber}. ${whiteMove} ${blackMove}` : `${moveNumber}. ${whiteMove}`)
    index += 2
    moveNumber += 1
  }

  return parts.join(' ')
}
