import { Chess, type Move } from 'chess.js'
import type { ParsedGame, ParsedMove } from '../analysis/types'

export class PgnParseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PgnParseError'
  }
}

const MAX_PLIES = 400

function cleanHeader(value: string | undefined): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  if (!trimmed || trimmed === '?') return undefined
  return trimmed
}

/**
 * Parse a single PGN game into an ordered move list with before/after FENs.
 * Variations, comments and clock annotations are handled by chess.js.
 */
export function parsePgn(pgn: string): ParsedGame {
  const trimmed = pgn.trim()
  if (!trimmed) throw new PgnParseError('That game did not contain any PGN text.')

  const chess = new Chess()
  try {
    chess.loadPgn(trimmed)
  } catch (error) {
    const message = (error instanceof Error ? error.message : String(error))
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/\.+$/, '')
    throw new PgnParseError(
      `That PGN could not be read. ${message}. Check that the movetext is complete and uses standard notation.`,
    )
  }

  const headers = chess.getHeaders()
  const declaredVariant = (headers.Variant ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
  const allowedVariants = new Set(['', 'standard', 'standard chess', 'chess', 'from position'])
  if (!allowedVariants.has(declaredVariant)) {
    throw new PgnParseError(
      `Only standard chess is supported. This PGN declares the "${headers.Variant}" variant.`,
    )
  }

  // Some exporters omit a Variant header but name the variant in the event.
  const eventName = (headers.Event ?? '').toLowerCase()
  if (eventName.includes('960') || eventName.includes('crazyhouse')) {
    throw new PgnParseError(
      'Only standard chess is supported. This PGN uses a chess variant (Chess960 or similar).',
    )
  }

  const history = chess.history({ verbose: true }) as Move[]
  if (history.length === 0) {
    throw new PgnParseError('That PGN does not contain any moves.')
  }
  if (history.length > MAX_PLIES) {
    throw new PgnParseError(`That game has ${history.length} plies; the review limit is ${MAX_PLIES}.`)
  }

  const moves: ParsedMove[] = history.map((move, index) => {
    const fenFields = move.before.split(' ')
    const fullMove = Number.parseInt(fenFields[5] ?? '', 10)
    return {
      moveNumber: Number.isFinite(fullMove) ? fullMove : Math.floor(index / 2) + 1,
      color: move.color,
      san: move.san,
      lan: move.lan,
      from: move.from,
      to: move.to,
      piece: move.piece,
      ...(move.captured ? { captured: move.captured } : {}),
      ...(move.promotion ? { promotion: move.promotion } : {}),
      before: move.before,
      after: move.after,
    }
  })

  return {
    moves,
    startFen: moves[0].before,
    finalFen: moves[moves.length - 1].after,
    white: cleanHeader(headers.White) ?? 'White',
    black: cleanHeader(headers.Black) ?? 'Black',
    whiteElo: cleanHeader(headers.WhiteElo),
    blackElo: cleanHeader(headers.BlackElo),
    result: cleanHeader(headers.Result) ?? '*',
    event: cleanHeader(headers.Event),
    date: cleanHeader(headers.Date)?.replace(/\./g, '-'),
    openingHeader: cleanHeader(headers.Opening),
    eco: cleanHeader(headers.ECO),
  }
}
