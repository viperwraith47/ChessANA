import { useEffect, useRef, useState } from 'react'
import type { ChessComGame } from '../../analysis/types'
import { fetchRecentGames } from '../../chesscom/chesscomApi'
import { chessComDate, chessComResult, plural, timeClassLabel } from '../../utils/format'
import {
  getRememberedChessComUsername,
  rememberChessComUsername,
} from '../../utils/chessComUsernameCookie'
import { SearchIcon } from '../common/Icons'

interface RecentMeta {
  monthsLoaded: number
  archivesAvailable: number
  skippedVariants: number
}

export interface ChessComImportProps {
  onLoadPgn: (pgn: string) => void
}

export function ChessComImport({ onLoadPgn }: ChessComImportProps) {
  const [username, setUsername] = useState(() => getRememberedChessComUsername())
  const [games, setGames] = useState<ChessComGame[]>([])
  const [meta, setMeta] = useState<RecentMeta | null>(null)
  const [months, setMonths] = useState(2)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  async function runTask(task: (signal: AbortSignal) => Promise<void>) {
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setLoading(true)
    setError(null)

    try {
      await task(controller.signal)
    } catch (taskError) {
      if (taskError instanceof DOMException && taskError.name === 'AbortError') return
      setError(taskError instanceof Error ? taskError.message : String(taskError))
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
        setLoading(false)
      }
    }
  }

  async function searchPlayer(count = months) {
    const name = username.trim()
    if (!name) {
      setError('Enter a Chess.com username first.')
      return
    }

    rememberChessComUsername(name)

    await runTask(async (signal) => {
      const result = await fetchRecentGames(name, count, signal)
      setGames(result.games)
      setMonths(result.monthsLoaded)
      setMeta({
        monthsLoaded: result.monthsLoaded,
        archivesAvailable: result.archivesAvailable,
        skippedVariants: result.skippedVariants,
      })
      if (result.games.length === 0) {
        setError(
          result.skippedVariants > 0
            ? 'Only variant games were found in these months. Only standard chess can be reviewed.'
            : `No finished standard games were found in the last ${plural(result.monthsLoaded, 'public month')}.`,
        )
      }
    })
  }

  function loadChosenGame(game: ChessComGame) {
    try {
      setError(null)
      onLoadPgn(game.pgn)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError))
    }
  }

  const retryable = error !== null && games.length === 0

  return (
    <div className="import-panel">
      <form
        className="import-form"
        onSubmit={(event) => {
          event.preventDefault()
          void searchPlayer()
        }}
      >
        <label className="field">
          <span>
            Chess.com username
            <span className="field-optional">no login required</span>
          </span>
          <input
            value={username}
            onChange={(event) => {
              const next = event.target.value
              setUsername(next)
              setError(null)
              // Keeps the cookie in step with the field, including clears.
              if (!next.trim()) rememberChessComUsername('')
            }}
            onBlur={() => rememberChessComUsername(username)}
            placeholder="e.g. Hikaru"
            autoComplete="off"
            spellCheck={false}
            disabled={loading}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={loading || !username.trim()}>
          {loading ? <span className="spinner" /> : <SearchIcon size={16} />}
          {loading ? 'Finding games…' : 'Find recent games'}
        </button>
      </form>

      <p className="form-note">
        Uses Chess.com's public <code>api.chess.com/pub</code> archive, with no authentication.
        Requests are serial and limited to the latest {plural(months, 'month')} to respect their rate
        limits.
      </p>

      {meta && (
        <div className="import-result-meta">
          <span>
            {games.length} standard game{games.length === 1 ? '' : 's'} · {meta.monthsLoaded} month
            {meta.monthsLoaded === 1 ? '' : 's'} loaded
          </span>
          {meta.skippedVariants > 0 && (
            <span>{plural(meta.skippedVariants, 'variant')} skipped</span>
          )}
        </div>
      )}

      {games.length > 0 && (
        <div className="game-list" aria-label="Recent Chess.com games">
          {games.slice(0, 30).map((game) => (
            <button
              type="button"
              className="game-option"
              key={game.url}
              onClick={() => loadChosenGame(game)}
            >
              <span className="game-players">
                <span className="player-line">
                  <span className="color-dot white" />
                  {game.white.username}
                  {game.white.rating && <span className="rating">{game.white.rating}</span>}
                </span>
                <span className="player-line">
                  <span className="color-dot black" />
                  {game.black.username}
                  {game.black.rating && <span className="rating">{game.black.rating}</span>}
                </span>
              </span>
              <span className="game-score">{chessComResult(game)}</span>
              <span className="game-badges">
                <span className="game-badge">{timeClassLabel(game.time_class)}</span>
                <span>{chessComDate(game.end_time)}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {meta && meta.monthsLoaded < Math.min(12, meta.archivesAvailable) && (
        <button
          type="button"
          className="btn btn-ghost btn-sm month-button"
          onClick={() => void searchPlayer(Math.min(12, meta.monthsLoaded + 2))}
          disabled={loading}
        >
          Load 2 older months
        </button>
      )}
      {meta &&
        meta.archivesAvailable > 0 &&
        meta.monthsLoaded >= Math.min(12, meta.archivesAvailable) && (
          <p className="form-note">
            {meta.archivesAvailable > 12
              ? 'Reached the 12-month import limit.'
              : 'No older public archives available.'}
          </p>
        )}

      {error && (
        <div className="form-error" role="alert">
          <span>{error}</span>
          {retryable && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => void searchPlayer()}
              disabled={loading || !username.trim()}
            >
              Try again
            </button>
          )}
        </div>
      )}
      <p className="import-disclaimer">
        Not affiliated with Chess.com. Browser requests cannot set a custom User-Agent; the API may
        throttle parallel or unusual traffic.
      </p>
    </div>
  )
}
