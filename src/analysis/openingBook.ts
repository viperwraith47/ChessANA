export interface OpeningLine {
  name: string
  moves: string[]
}

/**
 * A compact opening book used only to tag book moves and name the opening.
 * This is a small mainline table, not Chess.com's master database, so unusual
 * openings and transpositions are not recognised.
 */
export const OPENING_LINES: OpeningLine[] = [
  { name: 'Italian Game', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4'] },
  { name: 'Italian Game: Giuoco Piano', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'] },
  { name: 'Italian Game: Two Knights Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nf6'] },
  { name: 'Italian Game: Evans Gambit', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4'] },
  { name: 'Ruy López', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'] },
  { name: 'Ruy López: Morphy Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6'] },
  { name: 'Ruy López: Berlin Defense', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'Nf6'] },
  { name: 'Scotch Game', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'] },
  { name: 'Petrov Defense', moves: ['e4', 'e5', 'Nf3', 'Nf6'] },
  { name: 'Philidor Defense', moves: ['e4', 'e5', 'Nf3', 'd6'] },
  { name: 'Vienna Game', moves: ['e4', 'e5', 'Nc3'] },
  { name: "King's Gambit", moves: ['e4', 'e5', 'f4'] },
  { name: 'Four Knights Game', moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Nc3', 'Nf6'] },
  { name: 'Sicilian Defense', moves: ['e4', 'c5'] },
  {
    name: 'Sicilian Defense: Najdorf Variation',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6'],
  },
  {
    name: 'Sicilian Defense: Dragon Variation',
    moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'g6'],
  },
  {
    name: 'Sicilian Defense: Accelerated Dragon',
    moves: ['e4', 'c5', 'Nf3', 'Nc6', 'd4', 'cxd4', 'Nxd4', 'g6'],
  },
  { name: 'Sicilian Defense: Alapin Variation', moves: ['e4', 'c5', 'c3'] },
  { name: 'Sicilian Defense: Closed', moves: ['e4', 'c5', 'Nc3'] },
  { name: 'French Defense', moves: ['e4', 'e6'] },
  { name: 'French Defense: Winawer Variation', moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Bb4'] },
  { name: 'French Defense: Classical Variation', moves: ['e4', 'e6', 'd4', 'd5', 'Nc3', 'Nf6'] },
  { name: 'French Defense: Tarrasch Variation', moves: ['e4', 'e6', 'd4', 'd5', 'Nd2'] },
  { name: 'Caro-Kann Defense', moves: ['e4', 'c6'] },
  { name: 'Caro-Kann Defense: Main Line', moves: ['e4', 'c6', 'd4', 'd5', 'Nc3', 'dxe4'] },
  { name: 'Pirc Defense', moves: ['e4', 'd6', 'd4', 'Nf6', 'Nc3', 'g6'] },
  { name: 'Modern Defense', moves: ['e4', 'g6'] },
  { name: 'Alekhine Defense', moves: ['e4', 'Nf6'] },
  { name: 'Scandinavian Defense', moves: ['e4', 'd5'] },
  { name: 'English Opening', moves: ['c4'] },
  { name: 'English Opening: Reversed Sicilian', moves: ['c4', 'e5'] },
  { name: 'English Opening: Symmetrical', moves: ['c4', 'c5'] },
  { name: 'English Opening: Anglo-Indian', moves: ['c4', 'Nf6'] },
  { name: "Queen's Gambit", moves: ['d4', 'd5', 'c4'] },
  { name: "Queen's Gambit Declined", moves: ['d4', 'd5', 'c4', 'e6'] },
  { name: "Queen's Gambit Accepted", moves: ['d4', 'd5', 'c4', 'dxc4'] },
  { name: 'Slav Defense', moves: ['d4', 'd5', 'c4', 'c6'] },
  {
    name: 'Semi-Slav Defense',
    moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Nf3', 'c6'],
  },
  { name: 'London System', moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4'] },
  { name: 'London System', moves: ['d4', 'd5', 'Bf4'] },
  {
    name: "King's Indian Defense",
    moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'Bg7', 'e4', 'd6'],
  },
  { name: 'Nimzo-Indian Defense', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nc3', 'Bb4'] },
  { name: "Queen's Indian Defense", moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'b6'] },
  { name: 'Bogo-Indian Defense', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'Bb4+'] },
  { name: 'Grünfeld Defense', moves: ['d4', 'Nf6', 'c4', 'g6', 'Nc3', 'd5'] },
  { name: 'Benoni Defense', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5'] },
  { name: 'Benko Gambit', moves: ['d4', 'Nf6', 'c4', 'c5', 'd5', 'b5'] },
  { name: 'Catalan Opening', moves: ['d4', 'Nf6', 'c4', 'e6', 'Nf3', 'd5', 'g3'] },
  { name: 'Trompowsky Attack', moves: ['d4', 'Nf6', 'Bg5'] },
  { name: 'Dutch Defense', moves: ['d4', 'f5'] },
  { name: 'Réti Opening', moves: ['Nf3', 'd5', 'c4'] },
  { name: "Bird's Opening", moves: ['f4'] },
  { name: 'Nimzo-Larsen Attack', moves: ['b3'] },
  { name: "King's Fianchetto Opening", moves: ['g3'] },
]

export interface OpeningMatch {
  name: string
  /** How many plies from the start match a known line. */
  plies: number
}

/** Find the longest known opening line matching the start of the game. */
export function findOpening(sans: string[]): OpeningMatch | null {
  let best: OpeningMatch | null = null
  for (const line of OPENING_LINES) {
    if (line.moves.length > sans.length) continue
    const matches = line.moves.every((san, index) => san === sans[index])
    if (!matches) continue
    if (!best || line.moves.length > best.plies) {
      best = { name: line.name, plies: line.moves.length }
    }
  }
  return best
}
