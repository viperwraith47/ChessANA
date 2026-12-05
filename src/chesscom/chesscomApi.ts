import type { ChessComGame } from '../analysis/types'
import { parseChessComUrl } from './parseChessComUrl'

const API_BASE = 'https://api.chess.com/pub'
const REQUEST_GAP_MS = 350
const CACHE = new Map<string, unknown>()

export type ChessComErrorCode =
  | 'not-found'
  | 'rate-limit'
  | 'network'
  | 'timeout'
  | 'server'
  | 'invalid-url'
  | 'needs-username'

export class ChessComError extends Error {
  readonly code: ChessComErrorCode

  constructor(code: ChessComErrorCode, message: string) {
    super(message)
    this.name = 'ChessComError'
    this.code = code
  }
}

export class ChessComNeedsUsernameError extends ChessComError {
  readonly gameId: string
  readonly gameType: 'live' | 'daily'

  constructor(gameId: string, gameType: 'live' | 'daily') {
    super(
      'needs-username',
      "Chess.com does not offer a public single-game endpoint. Its undocumented resolver can't be reached from this browser, so enter the username that played the game (or paste the PGN).",
    )
    this.name = 'ChessComNeedsUsernameError'
    this.gameId = gameId
    this.gameType = gameType
  }
}

interface RawPlayer {
  username?: string
  rating?: number
  result?: string
  uuid?: string
}

interface RawGame {
  url?: string
  pgn?: string
  end_time?: number
  time_class?: string
  time_control?: string
  rules?: string
  rated?: boolean
  white?: RawPlayer
  black?: RawPlayer
  accuracies?: { white?: number; black?: number }
}

interface RawArchiveResponse {
  archives?: string[]
}

interface RawMonthResponse {
  games?: RawGame[]
}

interface ArchiveMonth {
  year: number
  month: number
}

function normalizeUsername(username: string): string {
  return username.trim().replace(/^@/, '')
}

function toGame(raw: RawGame): ChessComGame | null {
  if (!raw.url || !raw.pgn || !raw.white?.username || !raw.black?.username) return null
  return {
    url: raw.url,
    pgn: raw.pgn,
    end_time: raw.end_time ?? 0,
    time_class: raw.time_class ?? 'unknown',
    rules: raw.rules ?? 'chess',
    white: {
      username: raw.white.username,
      rating: raw.white.rating,
      result: raw.white.result,
    },
    black: {
      username: raw.black.username,
      rating: raw.black.rating,
      result: raw.black.result,
    },
  }
}

function parseArchiveMonth(url: string): ArchiveMonth | null {
  const match = /\/games\/(\d{4})\/(\d{2})\/?$/.exec(url)
  if (!match) return null
  return { year: Number(match[1]), month: Number(match[2]) }
}

function gameIdMatches(url: string, id: string): boolean {
  const clean = url.split('?')[0].replace(/\/+$/, '')
  return clean === id || clean.endsWith(`/${id}`)
}

let queue: Promise<unknown> = Promise.resolve()
let lastRequestAt = 0

function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task)
  queue = run.then(
    () => undefined,
    () => undefined,
  )
  return run
}

async function fetchJson<T>(url: string, signal: AbortSignal, timeoutMs = 20_000): Promise<T> {
  const controller = new AbortController()
  let timedOut = false
  const timer = window.setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const abort = () => controller.abort()
  if (signal.aborted) abort()
  else signal.addEventListener('abort', abort, { once: true })

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })

    if (response.status === 404) {
      throw new ChessComError('not-found', 'Chess.com has no public data for that player or month.')
    }
    if (response.status === 403) {
      throw new ChessComError(
        'network',
        'Chess.com blocked this browser request with a Cloudflare check (HTTP 403). This commonly happens on cloud, VPN or unusual networks. Open the game on Chess.com and paste its PGN in the PGN tab.',
      )
    }
    if (response.status === 429) {
      throw new ChessComError(
        'rate-limit',
        'Chess.com is rate-limiting requests. Wait a moment and try again. The app only makes serial requests. Pasting the PGN avoids the archive entirely.',
      )
    }
    if (!response.ok) {
      throw new ChessComError(
        'server',
        `Chess.com answered with HTTP ${response.status}. Try again shortly, or paste the PGN.`,
      )
    }
    return (await response.json()) as T
  } catch (error) {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
    if (error instanceof ChessComError) throw error
    if (timedOut) {
      throw new ChessComError('timeout', 'Chess.com took too long to answer. Try again.')
    }
    throw new ChessComError(
      'network',
      "Chess.com's public API could not be reached from this browser. This is usually a CORS or Cloudflare restriction; paste the game's PGN in the PGN tab instead.",
    )
  } finally {
    window.clearTimeout(timer)
    signal.removeEventListener('abort', abort)
  }
}

/**
 * Serialized, gently throttled, cached requests. Chess.com documents that
 * parallel requests may be blocked with HTTP 429.
 */
async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  return enqueue(async () => {
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError')
    const cached = CACHE.get(url)
    if (cached) return cached as T

    const wait = Math.max(0, REQUEST_GAP_MS - (Date.now() - lastRequestAt))
    if (wait > 0) {
      await new Promise((resolve) => window.setTimeout(resolve, wait))
    }
    lastRequestAt = Date.now()

    const data = await fetchJson<T>(url, signal)
    CACHE.set(url, data)
    return data
  })
}

export async function fetchArchives(username: string, signal: AbortSignal): Promise<string[]> {
  const clean = normalizeUsername(username)
  if (!clean) throw new ChessComError('not-found', 'Enter a Chess.com username first.')
  const data = await getJson<RawArchiveResponse>(
    `${API_BASE}/player/${encodeURIComponent(clean)}/games/archives`,
    signal,
  )
  return Array.isArray(data.archives) ? data.archives : []
}

export async function fetchMonthGames(
  username: string,
  year: number,
  month: number,
  signal: AbortSignal,
): Promise<ChessComGame[]> {
  const clean = normalizeUsername(username)
  const mm = String(month).padStart(2, '0')
  const data = await getJson<RawMonthResponse>(
    `${API_BASE}/player/${encodeURIComponent(clean)}/games/${year}/${mm}`,
    signal,
  )
  const games = Array.isArray(data.games) ? data.games : []
  return games.map(toGame).filter((game): game is ChessComGame => game !== null)
}

export interface RecentGamesResult {
  games: ChessComGame[]
  monthsLoaded: number
  archivesAvailable: number
  skippedVariants: number
}

export async function fetchRecentGames(
  username: string,
  monthCount: number,
  signal: AbortSignal,
): Promise<RecentGamesResult> {
  const archives = await fetchArchives(username, signal)
  const recent = archives.slice(-Math.max(1, Math.min(monthCount, 12)))
  const games: ChessComGame[] = []
  let skippedVariants = 0

  for (const archiveUrl of recent) {
    const parsed = parseArchiveMonth(archiveUrl)
    if (!parsed) continue
    const monthGames = await fetchMonthGames(username, parsed.year, parsed.month, signal)
    for (const game of monthGames) {
      if (game.rules === 'chess') games.push(game)
      else skippedVariants += 1
    }
  }

  games.sort((a, b) => b.end_time - a.end_time)
  return {
    games,
    monthsLoaded: recent.length,
    archivesAvailable: archives.length,
    skippedVariants,
  }
}

async function findGameInArchives(
  username: string,
  gameId: string,
  archiveUrls: string[],
  signal: AbortSignal,
): Promise<ChessComGame | null> {
  for (const archiveUrl of [...archiveUrls].reverse()) {
    const parsed = parseArchiveMonth(archiveUrl)
    if (!parsed) continue
    const games = await fetchMonthGames(username, parsed.year, parsed.month, signal)
    const match = games.find((game) => gameIdMatches(game.url, gameId))
    if (match) return match
  }
  return null
}

/** Look for a game URL inside a player's documented monthly archives. */
export async function findGameByUrlInArchives(
  username: string,
  gameId: string,
  signal: AbortSignal,
  monthLimit = 6,
): Promise<ChessComGame | null> {
  const archives = await fetchArchives(username, signal)
  return findGameInArchives(username, gameId, archives.slice(-monthLimit), signal)
}

function parsePgnMonth(date: string | undefined): ArchiveMonth | null {
  if (!date) return null
  const match = /^(\d{4})\.(\d{2})/.exec(date)
  if (!match) return null
  return { year: Number(match[1]), month: Number(match[2]) }
}

interface CallbackGameResponse {
  game?: {
    pgnHeaders?: {
      White?: string
      Black?: string
      Date?: string
    }
  }
}

export interface LoadedChessComGame {
  pgn: string
  game: ChessComGame | null
  resolvedVia: 'username' | 'callback'
}

/**
 * Load a game from a Chess.com URL.
 *
 * The documented Published-Data API has no single-game endpoint. If a username
 * is supplied we use the documented monthly archives. Otherwise we try
 * Chess.com's undocumented `/callback/...` resolver only to discover the player
 * and month, then fetch the PGN from the documented archive. If that resolver
 * is blocked by CORS/Cloudflare (likely from a browser), a typed error asks the
 * UI to request the username. No reliance is placed on the undocumented route.
 */
export async function loadChessComGameFromUrl(
  input: string,
  options: { username?: string; signal: AbortSignal },
): Promise<LoadedChessComGame> {
  const ref = parseChessComUrl(input)
  if (!ref) {
    throw new ChessComError(
      'invalid-url',
      'That is not a Chess.com game URL. Use a link like https://www.chess.com/game/live/123456789.',
    )
  }

  const username = options.username?.trim()
  if (username) {
    const game = await findGameByUrlInArchives(username, ref.id, options.signal, 12)
    if (!game) {
      throw new ChessComError(
        'not-found',
        `No game ending in /${ref.id} was found in the last 12 public months for ${username}.`,
      )
    }
    return { pgn: game.pgn, game, resolvedVia: 'username' }
  }

  let info: CallbackGameResponse | null = null
  try {
    info = await fetchJson<CallbackGameResponse>(
      `https://www.chess.com/callback/${ref.kind}/game/${encodeURIComponent(ref.id)}`,
      options.signal,
      8_000,
    )
  } catch (error) {
    if (options.signal.aborted) throw error
    throw new ChessComNeedsUsernameError(ref.id, ref.kind)
  }

  const headers = info?.game?.pgnHeaders
  const white = typeof headers?.White === 'string' ? headers.White : null
  if (!white) throw new ChessComNeedsUsernameError(ref.id, ref.kind)

  const month = parsePgnMonth(headers?.Date)
  const archives = await fetchArchives(white, options.signal)
  let candidateUrls = archives

  if (month) {
    const exact = archives.filter((url) => {
      const parsed = parseArchiveMonth(url)
      return parsed?.year === month.year && parsed.month === month.month
    })
    if (exact.length > 0) candidateUrls = exact
  } else {
    candidateUrls = archives.slice(-3)
  }

  const game = await findGameInArchives(white, ref.id, candidateUrls, options.signal)
  if (!game) {
    throw new ChessComError(
      'not-found',
      `Chess.com knows this game, but its PGN is not in ${white}'s public archive yet. Paste the PGN instead.`,
    )
  }

  return {
    pgn: game.pgn,
    game,
    resolvedVia: 'callback',
  }
}

