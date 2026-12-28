import { useEffect, useRef, useState } from 'react'
import { useChessReview } from './hooks/useChessReview'
import { AppBar } from './components/common/AppBar'
import { AlertIcon } from './components/common/Icons'
import { ChessComImport } from './components/loader/ChessComImport'
import { GameReport } from './components/report/GameReport'
import { ReviewScreen } from './components/review/ReviewScreen'

type Screen = 'report' | 'review'

export default function App() {
  const review = useChessReview()
  const { game, step, jumpTo, totalPlies } = review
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
    if (review.summary || review.records.length > 0) {
      jumpTo(1)
      setScreen('review')
    } else {
      review.analyze()
    }
  }

  function handleGraphSelect(ply: number) {
    if (!review.summary && review.records.length === 0) return
    jumpTo(ply)
    setScreen('review')
  }

  const screenKind = !game ? 'landing' : screen === 'report' ? 'report' : 'review'

  return (
    <div className="app-shell">
      <AppBar
        screen={screenKind}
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
        <main className="lp" ref={mainRef} tabIndex={-1}>
          <div className="lp-wm" aria-hidden="true" />
          <div className="lp-hero">
            <span className="eyebrow">Local Stockfish review</span>
            <h1 className="lp-title">
              A coach&rsquo;s review,
              <br />
              <em>move by move.</em>
            </h1>
            <p className="lp-lede">
              Enter your Chess.com username. Stockfish 19 grades every move, right in this tab.
            </p>
            <ChessComImport onLoadPgn={handleLoad} />
          </div>
          <p className="lp-foot">
            Stockfish 19 lite runs locally · Not affiliated with Chess.com
          </p>
        </main>
      ) : screen === 'report' ? (
        <main className="rpt" ref={mainRef} tabIndex={-1}>
          <GameReport
            game={game}
            summary={review.summary}
            records={review.records}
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
            onSelectPly={handleGraphSelect}
          />
        </main>
      ) : (
        <main className="rv-page" ref={mainRef} tabIndex={-1}>
          <h1 className="sr-only">Game review, move by move</h1>
          <ReviewScreen review={review} />
        </main>
      )}
    </div>
  )
}
