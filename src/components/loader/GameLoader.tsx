import { ChessComImport } from './ChessComImport'

export interface GameLoaderProps {
  onLoadPgn: (pgn: string) => void
}

export function GameLoader({ onLoadPgn }: GameLoaderProps) {
  return (
    <section className="card loader-card">
      <div className="loader-head">
        <span className="eyebrow">Load a game</span>
        <h2>Start a review</h2>
        <p>Enter a Chess.com username and pick one of their recent public games.</p>
      </div>

      <ChessComImport onLoadPgn={onLoadPgn} />
    </section>
  )
}
