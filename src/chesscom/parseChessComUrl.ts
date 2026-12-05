export interface ChessComGameRef {
  kind: 'live' | 'daily'
  id: string
}

/**
 * Accepts URLs such as:
 *   https://www.chess.com/game/live/123456789
 *   chess.com/game/daily/123456789
 *   https://www.chess.com/analysis/game/live/123456789
 */
export function parseChessComUrl(input: string): ChessComGameRef | null {
  const trimmed = input.trim()
  if (!trimmed) return null

  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`)
  } catch {
    return null
  }

  if (!/(^|\.)chess\.com$/i.test(url.hostname.toLowerCase())) return null

  const match = /\/game\/(live|daily)\/(\d+)/i.exec(url.pathname)
  if (!match) return null

  return { kind: match[1].toLowerCase() as 'live' | 'daily', id: match[2] }
}

