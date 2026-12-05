import { useState } from 'react'
import { SAMPLE_GAME_PGN } from '../../analysis/sampleGame'
import { ChessComImport } from './ChessComImport'

type LoaderTab = 'pgn' | 'chesscom'

export interface GameLoaderProps {
  onLoadPgn: (pgn: string) => void
}

export function GameLoader({ onLoadPgn }: GameLoaderProps) {
  const [tab, setTab] = useState<LoaderTab>('pgn')
  const [pgn, setPgn] = useState('')
  const [error, setError] = useState<string | null>(null)

  function load(value: string) {
    try {
      setError(null)
      onLoadPgn(value)
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : String(loadError))
    }
  }

  return (
    <section className="card loader-card">
      <div className="loader-head">
        <span className="eyebrow">Load a game</span>
        <h2>Start a review</h2>
        <p>Paste a PGN or pull a game from Chess.com's public archive.</p>
      </div>

      <div className="segmented" role="tablist" aria-label="Game source">
        <button
          type="button"
          role="tab"
          id="loader-tab-pgn"
          aria-controls="loader-panel-pgn"
          aria-selected={tab === 'pgn'}
          className={tab === 'pgn' ? 'is-active' : ''}
          onClick={() => {
            setTab('pgn')
            setError(null)
          }}
        >
          Paste PGN
        </button>
        <button
          type="button"
          role="tab"
          id="loader-tab-chesscom"
          aria-controls="loader-panel-chesscom"
          aria-selected={tab === 'chesscom'}
          className={tab === 'chesscom' ? 'is-active' : ''}
          onClick={() => {
            setTab('chesscom')
            setError(null)
          }}
        >
          Chess.com
        </button>
      </div>

      {tab === 'pgn' ? (
        <div
          className="tab-panel"
          role="tabpanel"
          id="loader-panel-pgn"
          aria-labelledby="loader-tab-pgn"
        >
          <label className="field">
            <span>
              PGN
              <span className="field-optional">headers and movetext</span>
            </span>
            <textarea
              value={pgn}
              onChange={(event) => {
                setPgn(event.target.value)
                setError(null)
              }}
              rows={6}
              spellCheck={false}
              placeholder={`[Event "Club game"]\n[White "You"]\n[Black "Opponent"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 …`}
            />
          </label>
          <div className="loader-actions">
            <button type="button" className="btn btn-primary" disabled={!pgn.trim()} onClick={() => load(pgn)}>
              Analyse game
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => {
                setPgn(SAMPLE_GAME_PGN)
                load(SAMPLE_GAME_PGN)
              }}
            >
              Use a sample game
            </button>
          </div>
          <p className="form-note">
            One game per PGN. Standard chess only (Chess960 and other variants are rejected). Comments,
            clock annotations and variations are parsed and ignored safely.
          </p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <ChessComImport
          onLoadPgn={onLoadPgn}
          onUsePgn={() => {
            setTab('pgn')
            setError(null)
          }}
        />
      )}
    </section>
  )
}
