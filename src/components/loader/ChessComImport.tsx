import { useEffect, useRef, useState } from 'react'
import type { ChessComGame } from '../../analysis/types'
import { fetchRecentGames } from '../../chesscom/chesscomApi'
import { chessComDate, chessComResult, plural, timeClassLabel } from '../../utils/format'
import {
  getRememberedChessComUsername,
  rememberChessComUsername,
} from '../../utils/chessComUsernameCookie'
import { ChessPiece } from '../../theme/pieces/ChessPiece'
import { ArrowRightIcon, ChevronRightIcon, CloseIcon } from '../common/Icons'

interface RecentMeta {
  monthsLoaded: number
  archivesAvailable: number
  skippedVariants: number
}

export interface ChessComImportProps {
  onLoadPgn: (pgn: string) => void
}

/** Tint the score chip by what the searched player got out of the game. */
function outcomeClass(game: ChessComGame, username: string): string {
  const me = username.trim().toLowerCase()
  const score = chessComResult(game)
  if (score === '½–½' || score === '—') return ''
  const whiteWon = score === '1–0'
  const white = game.white.username.toLowerCase()
  const black = game.black.username.toLowerCase()
  if (me === white) return whiteWon ? 'is-win' : 'is-loss'
  if (me === black) return whiteWon ? 'is-loss' : 'is-win'
  return ''
}

export function ChessComImport({ onLoadPgn }: ChessComImportProps) {
  const [username, setUsername] = useState(() => getRememberedChessComUsername())
  const [games, setGames] = useState<ChessComGame[]>([])
  const [meta, setMeta] = useState<RecentMeta | null>(null)
  const [months, setMonths] = useState(2)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const abortRef = useRef<AbortController | null>(null)

  useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  // Lift the hero while the bottom sheet is open, and put it back when it closes.
  useEffect(() => {
    document.body.classList.toggle('lp-drawer-open', open)
    return () => document.body.classList.remove('lp-drawer-open')
  }, [open])

  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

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
      setOpen(true)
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
      setOpen(false)
      onLoadPgn(game.pgn)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError))
    }
  }

  const retryable = error !== null && games.length === 0
  const me = username.trim().toLowerCase()
  const searching = username.trim()

  const subParts: string[] = []
  if (searching) subParts.push(`@${searching}`)
  if (meta) {
    subParts.push(`last ${plural(meta.monthsLoaded, 'month')}`)
    subParts.push(`${games.length} standard game${games.length === 1 ? '' : 's'}`)
  }

  const canLoadMore =
    meta !== null && meta.monthsLoaded < Math.min(12, meta.archivesAvailable)
  const reachedLimit =
    meta !== null &&
    meta.archivesAvailable > 0 &&
    meta.monthsLoaded >= Math.min(12, meta.archivesAvailable)

  const errorBlock = error ? (
    <p className="lp-error" role="alert">
      {error}{' '}
      {retryable && !loading && (
        <button
          type="button"
          className="lp-loadmore"
          onClick={() => void searchPlayer()}
          disabled={loading || !username.trim()}
        >
          Try again
        </button>
      )}
    </p>
  ) : null

  return (
    <>
      <div className="lp-import">
        <form
          className="lp-form"
          onSubmit={(event) => {
            event.preventDefault()
            void searchPlayer()
          }}
        >
          <label className="sr-only" htmlFor="chesscom-user">
            Chess.com username
          </label>
          <div className="lp-pill">
            <span className="lp-pill-mark" aria-hidden="true">
              <ChessPiece type="p" color="w" decorative />
            </span>
            <input
              id="chesscom-user"
              name="username"
              value={username}
              onChange={(event) => {
                const next = event.target.value
                setUsername(next)
                setError(null)
                // Keeps the cookie in step with the field, including clears.
                if (!next.trim()) rememberChessComUsername('')
              }}
              onBlur={() => rememberChessComUsername(username)}
              placeholder="Chess.com username"
              autoComplete="off"
              spellCheck={false}
              disabled={loading}
            />
            <button
              type="submit"
              className="lp-submit"
              disabled={loading || !username.trim()}
            >
              {loading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Finding games…
                </>
              ) : (
                <>
                  Review games
                  <ArrowRightIcon size={15} />
                </>
              )}
            </button>
          </div>
        </form>

        <p className="lp-note mono">No login · Nothing leaves this tab</p>

        {!open && errorBlock}
      </div>

      <div
        className={`lp-drawer${open ? ' is-open' : ''}`}
        role="dialog"
        aria-label="Recent games"
        aria-hidden={!open}
        inert={!open}
      >
        <div className="lp-grabber" aria-hidden="true" />

        <div className="lp-drawer-head">
          <div>
            <h2 className="lp-drawer-title">Recent games</h2>
            <p className="lp-drawer-sub">{subParts.join(' · ')}</p>
          </div>
          <button
            type="button"
            className="lp-iconbtn"
            onClick={() => setOpen(false)}
            aria-label="Close recent games"
          >
            <CloseIcon size={17} />
          </button>
        </div>

        {games.length > 0 ? (
          <div className="lp-games" aria-label="Recent Chess.com games">
            {games.slice(0, 30).map((game) => {
              const whiteIsUser = game.white.username.toLowerCase() === me
              const blackIsUser = game.black.username.toLowerCase() === me
              return (
                <button
                  type="button"
                  className="lp-game"
                  key={game.url}
                  onClick={() => loadChosenGame(game)}
                >
                  <span className="lp-game-left">
                    <span className={`lp-score ${outcomeClass(game, username)}`}>
                      {chessComResult(game)}
                    </span>
                    <span className="lp-game-names">
                      <span className={`lp-game-line${whiteIsUser ? ' is-user' : ''}`}>
                        {game.white.username}
                        {game.white.rating && <b>{game.white.rating}</b>}
                      </span>
                      <span className={`lp-game-line${blackIsUser ? ' is-user' : ''}`}>
                        {game.black.username}
                        {game.black.rating && <b>{game.black.rating}</b>}
                      </span>
                    </span>
                  </span>
                  <span className="lp-game-right">
                    <span className="lp-game-meta">
                      <span>{timeClassLabel(game.time_class)}</span>
                      <span>{chessComDate(game.end_time)}</span>
                    </span>
                    <ChevronRightIcon size={15} />
                  </span>
                </button>
              )
            })}
          </div>
        ) : (
          error && (
            <p className="lp-empty">
              {error}{' '}
              {retryable && !loading && (
                <button
                  type="button"
                  className="lp-loadmore"
                  onClick={() => void searchPlayer()}
                  disabled={loading || !username.trim()}
                >
                  Try again
                </button>
              )}
            </p>
          )
        )}

        {open && error && games.length > 0 && errorBlock}

        <div className="lp-drawer-foot">
          <span>Standard chess only · variants skipped</span>
          {canLoadMore && (
            <button
              type="button"
              className="lp-loadmore"
              onClick={() => void searchPlayer(Math.min(12, (meta?.monthsLoaded ?? months) + 2))}
              disabled={loading}
            >
              {loading ? 'Loading…' : 'Load 2 older months'}
            </button>
          )}
          {reachedLimit && (
            <span>
              {meta && meta.archivesAvailable > 12
                ? 'Reached the 12-month import limit.'
                : 'No older public archives available.'}
            </span>
          )}
        </div>
      </div>
    </>
  )
}
