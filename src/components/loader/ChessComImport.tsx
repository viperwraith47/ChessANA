import { useEffect, useRef, useState } from 'react'
import type { ChessComGame } from '../../analysis/types'
import {
  ChessComError,
  ChessComNeedsUsernameError,
  fetchRecentGames,
  loadChessComGameFromUrl,
} from '../../chesscom/chesscomApi'
import { chessComDate, chessComResult, plural, timeClassLabel } from '../../utils/format'
import {
  getRememberedChessComUsername,
  rememberChessComUsername,
} from '../../utils/chessComUsernameCookie'
import { SearchIcon } from '../common/Icons'

type ImportMode = 'username' | 'url'

interface RecentMeta {
  monthsLoaded: number
  archivesAvailable: number
  skippedVariants: number
}

export interface ChessComImportProps {
  onLoadPgn: (pgn: string) => void
  onUsePgn: () => void
}

export function ChessComImport({ onLoadPgn, onUsePgn }: ChessComImportProps) {
  const [mode, setMode] = useState<ImportMode>('username')
  const [username, setUsername] = useState(() => getRememberedChessComUsername())
  const [url, setUrl] = useState('')
  const [urlUsername, setUrlUsername] = useState('')
  const [needsUsername, setNeedsUsername] = useState(false)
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
      if (taskError instanceof ChessComError) {
        setError(taskError.message)
        if (taskError instanceof ChessComNeedsUsernameError) setNeedsUsername(true)
      } else {
        setError(taskError instanceof Error ? taskError.message : String(taskError))
      }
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

  async function loadFromUrl() {
    const target = url.trim()
    if (!target) {
      setError('Paste a Chess.com game URL first.')
      return
    }

    await runTask(async (signal) => {
      const loaded = await loadChessComGameFromUrl(target, {
        username: urlUsername.trim() || undefined,
        signal,
      })
      setNeedsUsername(false)
      onLoadPgn(loaded.pgn)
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

  return (
    <div
      className="import-panel"
      role="tabpanel"
      id="loader-panel-chesscom"
      aria-labelledby="loader-tab-chesscom"
    >
      <div className="segmented small" role="tablist" aria-label="Chess.com import method">
        <button
          type="button"
          role="tab"
          id="chesscom-tab-username"
          aria-controls="chesscom-panel-username"
          aria-selected={mode === 'username'}
          className={mode === 'username' ? 'is-active' : ''}
          onClick={() => {
            setMode('username')
            setError(null)
          }}
        >
          By username
        </button>
        <button
          type="button"
          role="tab"
          id="chesscom-tab-url"
          aria-controls="chesscom-panel-url"
          aria-selected={mode === 'url'}
          className={mode === 'url' ? 'is-active' : ''}
          onClick={() => {
            setMode('url')
            setError(null)
          }}
        >
          By game URL
        </button>
      </div>

      {mode === 'username' ? (
        <div
          className="import-tabpanel"
          role="tabpanel"
          id="chesscom-panel-username"
          aria-labelledby="chesscom-tab-username"
        >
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
            Requests are serial and limited to the latest {plural(months, 'month')} to respect their
            rate limits.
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
        </div>
      ) : (
        <div
          className="import-tabpanel"
          role="tabpanel"
          id="chesscom-panel-url"
          aria-labelledby="chesscom-tab-url"
        >
          <form
            className="import-form"
            onSubmit={(event) => {
              event.preventDefault()
              void loadFromUrl()
            }}
          >
            <label className="field">
              <span>Chess.com game URL</span>
              <input
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value)
                  setNeedsUsername(false)
                  setError(null)
                }}
                placeholder="https://www.chess.com/game/live/123456789"
                autoComplete="off"
                spellCheck={false}
                disabled={loading}
              />
            </label>
            <label className={`field ${needsUsername ? 'field-attention' : ''}`}>
              <span>
                Player username
                <span className="field-optional">
                  {needsUsername ? 'needed for this game' : 'optional fallback'}
                </span>
              </span>
              <input
                value={urlUsername}
                onChange={(event) => {
                  setUrlUsername(event.target.value)
                  setError(null)
                }}
                placeholder="The player whose archive contains this game"
                autoComplete="off"
                spellCheck={false}
                disabled={loading}
              />
            </label>
            <button type="submit" className="btn btn-primary" disabled={loading || !url.trim()}>
              {loading ? <span className="spinner" /> : <SearchIcon size={16} />}
              {loading ? 'Loading game…' : 'Load game'}
            </button>
          </form>

          <p className="form-note">
            Chess.com has no documented single-game endpoint. The app first tries its internal resolver
            to find the player and month, then reads the PGN from the official published archive. If the
            browser blocks that resolver, enter the player’s username above (or paste the PGN).
          </p>
        </div>
      )}

      {error && (
        <div className="form-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onUsePgn}>
            Paste PGN instead
          </button>
        </div>
      )}
      <p className="import-disclaimer">
        Not affiliated with Chess.com. Browser requests cannot set a custom User-Agent; the API may
        throttle parallel or unusual traffic.
      </p>
    </div>
  )
}
