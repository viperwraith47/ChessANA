import { useEffect, useRef, useState } from 'react'
import { MOVE_CLASSIFICATION_CONFIG } from './analysis/classificationConfig'
import { useChessReview } from './hooks/useChessReview'
import { AppBar } from './components/common/AppBar'
import { AlertIcon, InfoIcon, SparkIcon, TargetIcon, UsersIcon } from './components/common/Icons'
import { ChessBoard, START_FEN } from './components/board/ChessBoard'
import { EvalBar } from './components/board/EvalBar'
import { EvalGraph } from './components/graph/EvalGraph'
import { GameLoader } from './components/loader/GameLoader'
import { GameReport } from './components/report/GameReport'
import { CoachBubble } from './components/review/CoachBubble'
import { EngineDetail } from './components/review/EngineDetail'
import { MoveList } from './components/review/MoveList'
import { MoveStrip } from './components/review/MoveStrip'
import { ReviewActions } from './components/review/ReviewActions'
import { ChessPiece } from './theme/pieces/ChessPiece'

type Screen = 'report' | 'review'

export default function App() {
  const review = useChessReview()
  const { game, step, jumpTo, totalPlies, currentRecord, records } = review
  const [screen, setScreen] = useState<Screen>('report')
  const mainRef = useRef<HTMLElement | null>(null)
  const hasMounted = useRef(false)

  useEffect(() => {
    if (!game) setScreen('report')
  }, [game])

  useEffect(() => {
    window.scrollTo(0, 0)
    if (hasMounted.current) {
      mainRef.current?.focus({ preventScroll: true })
    } else {
      hasMounted.current = true
    }
  }, [screen, game])

  useEffect(() => {
    if (screen !== 'review' || !game) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented) return
      if (event.key === 'Escape') {
        event.preventDefault()
        setScreen('report')
        return
      }
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"], [role="slider"]')) {
        return
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        step(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        step(1)
      } else if (event.key === 'Home') {
        event.preventDefault()
        jumpTo(0)
      } else if (event.key === 'End') {
        event.preventDefault()
        jumpTo(totalPlies)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [screen, game, step, jumpTo, totalPlies])

  function handleLoad(pgn: string) {
    review.loadPgn(pgn)
    setScreen('report')
  }

  function handleReset() {
    review.reset()
    setScreen('report')
  }

  function handleStartReview() {
    if (review.summary || records.length > 0) {
      jumpTo(1)
      setScreen('review')
    } else {
      review.analyze()
    }
  }

  function handleGraphSelect(ply: number) {
    if (!review.summary && records.length === 0) return
    jumpTo(ply)
    setScreen('review')
  }

  const accentColor = currentRecord
    ? MOVE_CLASSIFICATION_CONFIG.labels[currentRecord.classification].color
    : null
  const lastMove =
    game && review.currentPly > 0
      ? {
          from: game.moves[review.currentPly - 1].from,
          to: game.moves[review.currentPly - 1].to,
        }
      : null

  return (
    <div className="app-shell">
      <AppBar
        hasGame={game !== null}
        screen={screen}
        engineStatus={review.engineStatus}
        onBack={() => setScreen('report')}
        onClose={handleReset}
      />

      {review.engineStatus === 'error' && (
        <div className="notice notice-error page-notice">
          <AlertIcon size={17} />
          <div className="notice-content">
            <strong>Stockfish could not start</strong>
            <span>{review.engineError ?? 'The WebAssembly engine failed to load.'}</span>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={review.retryEngine}>
            Retry engine
          </button>
        </div>
      )}

      {!game ? (
        <main className="page" ref={mainRef} tabIndex={-1}>
          <section className="landing">
            <div className="landing-copy">
              <span className="eyebrow">Local Stockfish review</span>
              <h1>A coach's review, <em>move by move.</em></h1>
              <p className="lede">
                Enter a Chess.com username and pick a recent game. Stockfish 19 grades every position
                in this tab, then shows accuracy, the turning points and a plain-language note on
                every move.
              </p>

              <ul className="feature-list">
                <li>
                  <span className="feature-icon">
                    <SparkIcon size={16} />
                  </span>
                  <div>
                    <strong>A full game report.</strong> Evaluation graph, accuracy, classification
                    counts and a scorecard for both players, modelled on Chess.com's Game Review.
                  </div>
                </li>
                <li>
                  <span className="feature-icon">
                    <UsersIcon size={16} />
                  </span>
                  <div>
                    <strong>Coach notes for every move.</strong> A short verdict, the engine's preferred
                    line, and board arrows for the move played and the best alternative.
                  </div>
                </li>
                <li>
                  <span className="feature-icon">
                    <TargetIcon size={16} />
                  </span>
                  <div>
                    <strong>Runs entirely locally.</strong> The engine is WebAssembly in a Web Worker;
                    games and analysis never leave the browser.
                  </div>
                </li>
              </ul>

              <p className="privacy-note">
                <InfoIcon size={14} />
                Games and analysis stay in memory in this tab, and your Chess.com username is kept
                in a session cookie only to prefill the import form. The only network requests are to
                Chess.com's public archive when you import a game.
              </p>
            </div>

            <div className="landing-side">
              <div className="landing-board">
                <ChessBoard fen={START_FEN} decorative />
              </div>
              <GameLoader onLoadPgn={handleLoad} />
            </div>
          </section>
        </main>
      ) : screen === 'report' ? (
        <main className="page page-report" ref={mainRef} tabIndex={-1}>
          <GameReport
            game={game}
            summary={review.summary}
            records={records}
            currentPly={review.currentPly}
            status={review.status}
            progress={review.progress}
            depth={review.depth}
            isAnalyzing={review.isAnalyzing}
            error={review.error}
            engineStatus={review.engineStatus}
            engineError={review.engineError}
            onDepthChange={review.setDepth}
            onAnalyze={() => review.analyze()}
            onCancel={review.cancel}
            onRetryEngine={review.retryEngine}
            onStartReview={handleStartReview}
            onReset={handleReset}
            onSelectPly={handleGraphSelect}
          />
        </main>
      ) : (
        <main className="page page-review" ref={mainRef} tabIndex={-1}>
          <h1 className="sr-only">Game review, move by move</h1>
          <section className="review" aria-label="Move review">
            <div className="review-stage">
              <EvalBar evaluation={review.currentEvalWhite} />

              <CoachBubble
                record={currentRecord}
                currentPly={review.currentPly}
                evaluation={review.currentEvalWhite}
                status={review.status}
                totalPlies={totalPlies}
              />

              <ChessBoard
                fen={review.currentFen ?? game.startFen}
                orientation={review.orientation}
                lastMove={lastMove}
                checkSquare={review.checkSquare}
                accentColor={accentColor}
                classification={currentRecord?.classification ?? null}
                bestMoveUci={review.bestMoveUci}
                showBestMove={review.showBestMove}
                ply={review.currentPly}
              />

              <MoveStrip
                moves={game.moves}
                records={records}
                totalPlies={totalPlies}
                currentPly={review.currentPly}
                onSelect={review.jumpTo}
                onStep={review.step}
              />
            </div>

            <aside className="review-side">
              <CoachBubble
                record={currentRecord}
                currentPly={review.currentPly}
                evaluation={review.currentEvalWhite}
                status={review.status}
                totalPlies={totalPlies}
              />
              <ReviewActions
                currentPly={review.currentPly}
                totalPlies={totalPlies}
                showBestMove={review.showBestMove}
                canNext={review.currentPly < totalPlies}
                onFlip={review.flip}
                onToggleBestMove={() => review.setShowBestMove(!review.showBestMove)}
                onNext={() => review.step(1)}
              />
              <MoveList
                records={records}
                moves={game.moves}
                totalPlies={totalPlies}
                currentPly={review.currentPly}
                onSelect={review.jumpTo}
              />
              <EvalGraph
                records={records}
                totalPlies={totalPlies}
                currentPly={review.currentPly}
                onSelect={review.jumpTo}
              />
              <EngineDetail record={currentRecord} />
            </aside>
          </section>
        </main>
      )}

      <footer className="site-footer">
        <div className="footer-inner">
          <span>
            Stockfish 19 lite single-threaded WebAssembly (GPL-3.0). Move classifications, accuracy and
            the estimated game rating are an independent approximation of Chess.com's Game Review, not
            Chess.com's algorithm.
          </span>
          <span>
            Board and piece artwork follows the supplied reference set. Not affiliated with
            Chess.com.
          </span>
        </div>
      </footer>
    </div>
  )
}
