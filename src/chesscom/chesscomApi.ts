import type { ChessComGame } from '../analysis/types'

const API_BASE = 'https://api.chess.com/pub'
const REQUEST_GAP_MS = 350
const CACHE = new Map<string, unknown>()

export type ChessComErrorCode =
  | 'not-found'
  | 'rate-limit'
  | 'network'
  | 'timeout'
  | 'server'

export class ChessComError extends Error {
  readonly code: ChessComErrorCode

  constructor(code: ChessComErrorCode, message: string) {
    super(message)
    this.name = 'ChessComError'
    this.code = code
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
        'Chess.com blocked this browser request with a Cloudflare check (HTTP 403). This commonly happens on cloud, VPN or unusual networks. Try again on a normal connection.',
      )
    }
    if (response.status === 429) {
      throw new ChessComError(
        'rate-limit',
        'Chess.com is rate-limiting requests. Wait a moment and try again. The app only makes serial requests.',
      )
    }
    if (!response.ok) {
      throw new ChessComError(
        'server',
        `Chess.com answered with HTTP ${response.status}. Try again shortly.`,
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
      "Chess.com's public API could not be reached from this browser. This is usually a CORS or Cloudflare restriction. Try again later or from another network.",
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
