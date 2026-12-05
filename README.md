# Chess Review

A browser-only game review built around the Game Review flow in the supplied iOS reference. Load a Chess.com game by username: Stockfish grades every position locally, the report shows accuracy, classification counts, an evaluation graph and an estimated game rating, and **Start review** walks the game move by move with a coach note, board badge/arrow and the engine's best alternative. The engine runs in a Web Worker. There is no backend and no game data is uploaded.

The desktop report is the primary layout. On phones the primary review action is a fixed bottom bar above the safe area, tap targets are at least 44px, the board runs edge to edge, and analysis starts at depth 12 (Fast) because the engine is single-threaded. [`MOBILE_PLAN.md`](MOBILE_PLAN.md) describes the remaining mobile work (move-list and evaluation sheets).

The visual system is warm paper (`#F7F6F3`) with off-black ink, 1px hairlines and one muted green accent. Instrument Serif carries the landing headline, game title and coach headline; Geist runs the interface; Geist Mono carries evaluations, move numbers and coordinates. The fonts are self-hosted in `public/fonts/`. Classification colours are desaturated so the white symbols stay readable.

The board and pieces use an original cream/green "Neo-inspired" theme. The coach portrait is an original generated illustration. No Chess.com image, piece or coach assets are included.

## Run it

Requirements: Node.js 20.19+ or 22.12+ (Vite 8's requirement) and a modern browser with WebAssembly and Web Workers.

```bash
npm install
npm run dev
```

Open the printed URL (the dev server is configured for port 3000). To produce a production build:

```bash
npm run build
npm run preview
```

The Stockfish files are already vendored in `public/engine/`. If they are missing after a clean checkout, restore them with:

```bash
npm run fetch:engine
```

That downloads `stockfish-19-lite-single.js` and `.wasm` from the `stockfish.js` v19.0.1 release. The app needs the files served with the correct `application/wasm` MIME type; Vite does this automatically.

**Try it:** enter a username in the import form (for example `Hikaru`) and pick a game from the list. Loading it starts the analysis.

## Hosting on GitHub Pages

The site is a static build with no backend, so it deploys as-is from `dist/`.

1. Push the repository to GitHub.
2. In the repository, open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main`, or run the **Deploy to GitHub Pages** workflow manually from the Actions tab.

`.github/workflows/deploy-pages.yml` installs dependencies, runs `npm run build` and publishes `dist/`. `vite.config.ts` uses a relative `base` (`./`), so the same build works at `https://<user>.github.io/<repo>/`, at a user site and behind a custom domain without configuring the repository name. The engine and fonts are copied from `public/` to the build root, and the Stockfish worker and its `.wasm` are requested relative to the page, so they follow the deployed path.

The engine is the single-threaded build, so Pages needs no COOP/COEP headers. No `.nojekyll` file is needed either: GitHub Actions artifact deployments skip Jekyll.

## Using the review

- **Chess.com username**: fetches the player's public monthly archives and lists recent standard games. Chess960 and other variants are skipped, and games over 400 plies are refused. The username is kept in a session cookie so the field can prefill, and clearing the field deletes the cookie.
- **Game Report**: loading a game starts local analysis automatically. The graph and classification counts fill in as it runs; accuracy, the estimated Game Rating and the final coach summary appear when the run completes. The six key labels are shown first; **Show all labels** reveals all ten. If analysis is cancelled, the analysed counts remain visible with **Partial analysis** accuracy cells and a **not rated** Game Rating, and the coach says how many plies were graded.
- **Start review**: enters the move-by-move screen once there are records. A cancelled run can still be reviewed up to the moves that were analysed. On desktop the report sidebar stays in view while the table is read, so the primary action does not scroll away. On phones and tablets the same action sits in the report header, above the coach note.
- **Move review**: the horizontal eval strip, coach bubble, board classification badge, played-move arrow and move strip. Turn on **Best move** to replace the played-move arrow with the engine's green suggestion. **Next** advances one ply. On wide desktop the coach moves to the top of the right rail, with Flip/Best/Next below it; at tablet widths the coach stays above the board and the controls span below the board above the move list. On wide desktop the board is height-capped only when necessary so the whole board and move strip stay in view; on shorter tablet windows the move strip may scroll below the fold.
- **Navigation**: tap any move in the move strip, choose a move from the move list, click or drag the evaluation graph, or use `←`/`→`, `Home`/`End`. `Escape` returns to the report. Flip the board at any time.
- **Engine detail**: the sidebar card under the graph expands to the full explanation, best line, expected line, eval change, move accuracy and search depth.
- **Analysis controls**: depth 12 (Fast), 16 (Balanced, default) or 20 (Deep). Re-analysis keeps the loaded game. Cancel stops the current run; completed move records stay visible, but the accuracy summary requires a completed run.

## How the analysis works

1. `src/pgn/parsePgn.ts` parses the game with chess.js and stores the FEN before and after every ply.
2. `src/analysis/reviewGame.ts` asks the engine for one evaluation per **position** (not per move), with `MultiPV=2`. The evaluation before a move and the evaluation after it are therefore both available, and each move's loss is computed from the mover's point of view.
3. `src/analysis/classifier.ts` assigns a classification using a fixed precedence:

   **Book → Miss → Brilliant → Great → Best → Excellent → Good → Inaccuracy → Mistake → Blunder**

4. `src/analysis/accuracy.ts` computes per-move accuracy from the win-probability drop, then aggregates with a volatility-weighted mean blended with a harmonic mean. Book moves are excluded from accuracy and ACPL.
5. `src/analysis/explanation.ts` builds the full engine note shown in **Engine detail**, including the engine's preferred move and line whenever the played move was not best.
6. `src/analysis/coach.ts` turns the same record into the shorter coach-bubble copy, builds the game-level report message, derives the Advanced Stats values and estimates the display-only Game Rating from accuracy.

Every position is searched at the selected depth. Analysis is deliberately sequential so the progress bar, cancel button and UI stay responsive on a single-threaded WASM engine.

### Tuning

All thresholds are in one object:

```
src/analysis/classificationConfig.ts  →  MOVE_CLASSIFICATION_CONFIG
```

| Group | What it controls |
| --- | --- |
| `thresholds` | Maximum centipawn loss for Best / Excellent / Good / Inaccuracy / Mistake; above the last value is Blunder. |
| `great.onlyMoveGapCp` | How much worse the second-best line must be before an exact engine move is called Great (default 150 cp). |
| `brilliant` | Requires the engine's first choice, a material offer, and an evaluation that stays playable. |
| `miss` | A winning advantage (default +300 cp) that drops to +50 cp or less, or a forced mate that is not kept. |
| `book.maxPly` | Longest opening prefix that can be labelled Book (default 24 plies). |
| `accuracy` | Lichess-style win-probability and accuracy constants, ACPL cap, book exclusion. |
| `gameRating` | Base accuracy, points per percentage point, clamp and minimum scored moves for the estimated Game Rating. |
| `engine` | Default depth, depth options, MultiPV and hash size. |
| `labels` | Names, symbols, colours and one-line descriptions used by the UI. |

Opening names come from a deliberately small bundled table (`src/analysis/openingBook.ts`). It is not Chess.com's master database, so many known openings will not be labelled Book. Add lines there if you want broader book coverage.

### Accuracy formulae

The win-probability curve and the per-move accuracy curve are the published Lichess formulae:

- Win% = `50 + 50 × (2 / (1 + e^(−0.00368208 × cp)) − 1)`
- Move accuracy = `103.1668 × e^(−0.04354 × ΔWin%) − 3.1669 + 1` (the configured uncertainty bonus), clamped to 0–100

Accuracy is an approximation of Chess.com's Game Review concept, not Chess.com's model. Classification names and colours are inspired by the idea of a game review; the thresholds and Brilliant/Miss heuristics are independent.

### Estimated Game Rating and Advanced Stats

The report's **Game Rating** is a display estimate, not an Elo rating and not Chess.com's Game Rating. It uses only the player's aggregated accuracy:

```
clamp(round((accuracy − 45) × 40), 100, 2900)
```

The estimate needs at least **3 scored moves** per player; shorter games show `—` instead of a rating based on one move. It is deliberately labelled `estimate` in the report, and the UI says it is derived from accuracy. **Advanced Stats** are also derived from this run, not from Chess.com's paid stats: Opening is the number of Book moves, Tactics is the share of non-book moves that matched Stockfish's first choice, and Strategy is average centipawn loss on scored moves.

## Chess.com import: what is documented and what is not

The app uses only the documented Chess.com Published-Data API for its normal import path:

- `https://api.chess.com/pub/player/{username}/games/archives`
- `https://api.chess.com/pub/player/{username}/games/{YYYY}/{MM}`

Chess.com asks clients to make serial requests and not hammer the API. This client:

- serializes every request (a single queue, 350 ms minimum gap),
- caches month responses in memory,
- loads the latest 2 months by default and at most 12 months, adding two months at a time when **Load 2 older months** is used; the control remains available when the latest window contains no standard games,
- lists at most 30 games in the UI.

Imports are by username only. The app does not accept a game URL or a pasted PGN, and it never calls Chess.com's undocumented single-game resolver.

### Important browser limitation

This app is client-side, so Chess.com requests are made by the user's browser and are subject to Chess.com's CORS and Cloudflare rules. During development in a cloud environment (4 December 2026), both a direct request from the VM and a browser `fetch` from the preview were blocked:

- `api.chess.com` returned **HTTP 403** with `cf-mitigated: challenge` to the VM;
- the page's `fetch` failed with `TypeError: Failed to fetch`.

A normal residential browser may succeed, but this could not be verified here. The UI handles the failure explicitly: it explains that Chess.com blocked the request. The app does not use a proxy and does not try to bypass Cloudflare.

## Project structure

```
src/
  analysis/
    classificationConfig.ts   Every threshold and label colour
    classifier.ts             Classification rules, sacrifice heuristic
    accuracy.ts               Per-move and aggregate accuracy
    reviewGame.ts             Position-by-position analysis pipeline
    evalMath.ts               Mate handling, win%, formatting
    explanation.ts            Full engine notes for Engine detail
    coach.ts                  Coach copy, report note, rating estimate, stats
    openingBook.ts            Small bundled opening table
    pv.ts, types.ts
  engine/
    EngineClient.ts           UCI Web Worker wrapper (init, evaluate, cancel)
  pgn/
    parsePgn.ts               chess.js PGN parsing and validation
  chesscom/
    chesscomApi.ts            Serialized archive client (username imports)
  components/
    report/                   Game Report, players/accuracy/table, Advanced Stats
    review/                   Coach bubble, move strip, actions, engine detail,
                              analysis panel, move list
    board/                    Board with classification badges/arrows, eval bar
    graph/EvalGraph.tsx       Clickable SVG evaluation graph
    loader/                   Chess.com username import UI
    common/                   App bar, coach avatar, icons, classification badge
  theme/pieces/               Piece component that renders the PNG set
  hooks/useChessReview.ts     State, engine lifecycle, keyboard navigation
  styles/                     Design tokens and layout
public/engine/                Vendored Stockfish 19 lite single-threaded build
public/pieces/                Piece artwork (wp.png … bk.png)
public/coach.jpg              Original generated coach portrait
MOBILE_PLAN.md                Dedicated mobile web implementation plan
scripts/fetch-engine.mjs      Engine download helper
```

## Engine and licensing

- **Engine:** Stockfish 19 lite, single-threaded WebAssembly build from [nmrugg/stockfish.js](https://github.com/nmrugg/stockfish.js), release v19.0.1.
- **Files:** `public/engine/stockfish-19-lite-single.js` and `.wasm`.
- **Why single-threaded:** it does not require `SharedArrayBuffer`, so the app works without COOP/COEP headers on ordinary static hosting.
- **Licence:** Stockfish is **GPL-3.0**. The engine is distributed under that licence; see the upstream project for the corresponding source and licence text. If you distribute this app, comply with the GPL for the engine and its combined work. No licence has been chosen for the application code itself yet; add one before publishing.

Checksums of the vendored release files (SHA-256):

```
js    ccb130d7ff29408531c47d859a49f91d59d4f482d05a53eb1a3231a4f624c91a
wasm  ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de
```

## Artwork and affiliation

The board palette (`#ebecd0` light, `#739552` dark) and the twelve pieces are taken from the supplied reference set: the pieces are transparent PNGs in `public/pieces/`, one canvas and one baseline per colour, so the set stays visually even on every square. The coach portrait (`public/coach.jpg`) is an original AI-generated illustration created for this project; no Chess.com coach art is used. The app is not affiliated with or endorsed by Chess.com.

The board itself is an explicit 8×8 grid (`grid-template-columns` and `grid-template-rows` both `repeat(8, minmax(0, 1fr))`), so all 64 tiles are exactly the same size regardless of which squares hold pieces, badges or coordinate labels. Pieces are absolutely positioned inside their square and cannot resize a row.

## Verification performed

- `npm run build` (TypeScript + Vite) passes.
- The review board renders as eight equal rows: at 1440 × 900 the 600 px board gives 64 squares of **75 × 75 px**; at 1440 × 790 the stage is capped at 595 px, giving **74.38 × 74.38 px** squares with the move strip ending at **788 px** in a 790 px viewport. The 390 × 844 phone fallback gives a 364 px board with 45.5 px squares, and the 320 × 800 fallback gives a 284 px board, with no horizontal overflow. Before the board fix, the implicit grid produced eight uneven rows: 63.94, 63.94, 23.05, 23.05, 23.06, 23.06, 63.95 and 63.95 px.
- In the Cloud browser, the Evergreen Game — the test game used throughout this section, before the in-app sample was removed — loaded and analysed at **47 plies at depth 16**, with 47 move records. Across runs, White's accuracy was **88.2–89.3%** and Black's **74.1–77.2%**. The first active-tab run took 42 s; a later run on a throttled/background tab took 1 m 44 s.
- The Evergreen Game produces a natural **Brilliant** at `22. Bf5+` (a mating sacrifice), while `24. Bxe7#` remains **Great**, not Miss; a delivered checkmate is not treated as a missed mate.
- The new Game Report was exercised at **1440 × 1000**: coach summary, evaluation graph, player/accuracy table, six primary classification rows plus **Show all labels** (all ten), estimated Game Rating, Advanced Stats and Start review. Both player names are on one line, the black player column is a full grid column (a collapsed-column bug was found and fixed), and the report is a two-column desktop layout with a sticky side column. At 1440 × 700, scrolling the side column internally leaves the Start card at the top (88 px). The report and review each expose exactly one `h1`; the app-bar title is a non-heading label, and the board is announced as a labelled image with the side to move and last move. On wide desktop the review stage is up to 600 px; at shorter window heights it is height-capped (about 595 px at a 790 px viewport and 505 px at 700 px) so the whole board, rank 1 and move strip stay visible. Above 1040 px, the coach moves to the top of the right rail and Flip/Best/Next sit below it; at tablet widths the coach stays above the board and the controls span below the board above the move list. The 1440 × 790 viewport capture has the board at 595 px, a single visible coach heading, and the move strip ending at 788 px.
- The warm editorial restyle was exercised at 1440 × 900, 1440 × 790, 390 × 844 and 320 × 800. The self-hosted fonts loaded, there was no horizontal overflow, and the evaluation graph measured its container so tick labels rendered at the same size in the 790 px report, the 356 px rail and the phone layouts. On phones the loader follows the intro and precedes the feature list, keeping the primary form action in the first screen. Below 1041 px the report header carries Start review; above that width the sticky side card carries it at 88 px.
- The move review was exercised with the same game: eval strip, white coach bubble, board highlight/badge, played-move arrow, move strip, Next, move list, graph and Engine detail. At `7. Be2` it shows a red **Blunder** badge and arrow, `M-1`, and “Stockfish preferred Qe2…”. With **Best move** on, the played arrow is replaced by a green best-move arrow, so the board is not covered by two competing arrows.
- The report's coach copy now says a mate swing “allowed a forced mate” instead of converting the mate score into a fictitious **92.6 pawns**.
- A full Evergreen run at depth 16 (47 plies, **88.7% / 74.1%**) produced “A brilliant move to remember.” in the report and the `22. Bf5+` coach bubble with a teal `!!` board badge and arrow in the review. The report showed 1 Brilliant, 6 Great and 6 Best for White in that run.
- A 390 × 844 and 320 × 800 responsive pass found no horizontal overflow and verified the phone stack for the report and review. Starting review from a scrolled report now resets `window.scrollY` to 0 and focuses the review `main`; clicking **Next** and pressing `End` scroll only the move-list pane (`window.scrollY` stays 0). The **estimate** tag remains visible at this width. Keyboard arrows also advance the review (the active move strip chip became `2. Nf3` after two presses). This is the current fallback; the dedicated mobile layout is still a plan.
- Move-list selection, graph click/drag, keyboard navigation, board flip, depth selection, cancel and re-analysis were exercised in the browser. A graph point was clicked and then `←` was pressed: the counter, active move, tooltip and `aria-valuenow` all stayed on the same ply. The graph tooltip is now shown only while hovering.
- Unsupported variant headers are rejected: `Variant "Atomic"`, `"Horde"` and `"Chess960"` throw, while no header, `Standard`, `Chess` and `From Position` parse normally.
- A 5-ply all-book game shows **Book only** in the report's accuracy notes, **—** instead of a misleading 0.0% accuracy, a **—** Game Rating, and the coach note “Book moves, all the way.” The CTA and engine panel both say **5 plies** reviewed/analysed.
- At depth 12 the Evergreen Game produced a near-best **Best** move (`O-O`, engine pick `Qb3`); its note says it is within 10 centipawns of the top choice and names `Qb3`, instead of falsely claiming it matches the first choice.
- A separate short game produced a natural **Miss**: `4. Qh4` missed `Qxf7#`, with the note and engine pick both showing the missed mate. The evaluation chip says “mate swing” rather than displaying a fictitious hundred-pawn loss.
- A one-move game displays singular copy throughout (`1 move (1 ply)`, `1 ply analysed`, `1 move`), shows **No moves** for the side that never moved, shows **—** for a Game Rating derived from too few moves, and has the coach note **Only one move to review.**
- Cancelling a 20-ply game after 7 analysed plies shows the partial classification counts (4 White records, 3 Black), **Partial analysis** on both accuracy boxes, **not rated** for Game Rating, **Analysis stopped early.** from the coach and **7 plies of 20 plies analysed** in Engine Review. **Review analysed moves** still opens the partial review. A second partial run cancelled after 5 plies shows **Opening 3 / 2**, matching the **Book 3 / 2** table row, and the accuracy accessible names include “Partial analysis”.
- A mocked Chess.com archive response verified the username flow end-to-end: with zero standard games in the latest two months, **Load 2 older months** appeared; loading months 3–4 found a game and produced a completed review. The mocked requests were serial and hit the documented archive endpoints. The **live** Chess.com network path remains blocked in this cloud environment (see above), so it was not verified live. Test it from a normal browser; if Chess.com allows the request, the archive list should populate.
- The username-only loader was confirmed on the deployed site rather than only locally: commit `aee2b81` published to https://viperwraith47.github.io/ChessANA/ serves `assets/index-CTo40-_b.js`, and on the live page the import panel holds exactly one input (placeholder `e.g. Hikaru`) and one button (**Find recent games**), with no `role="tablist"` and no `<textarea>` anywhere in the document. The live page text contains no “PGN”, “game URL” or “sample game”, and the deployed bundle contains none of “Paste PGN”, “By game URL” or “Use a sample game”. The live Chess.com search itself was not run from this environment (see the browser limitation above).
- The session cookie was verified in the browser on the deployed site (commit `1804a71`): typing a username and leaving the field sets `chesscom_username` with `Path=/; SameSite=Lax` and no `Max-Age`, a reload prefills the field and enables **Find recent games**, and deleting the name from the field removes the cookie so the next reload shows it empty.
- Screenshots from this iteration are in `verification/`: `editorial-landing-fold-1440x900.png`, `editorial-landing-1440x900.png`, `editorial-landing-390x844.png`, `editorial-report-viewport-1440x900.png`, `editorial-report-full-1440x900.png`, `editorial-start-card.png`, `editorial-review-1440x900.png`, `editorial-review-1440x790.png`, `editorial-report-390x844.png`, `editorial-review-390x844.png`, `editorial-report-320x800.png` and `editorial-review-320x800.png`. These show the warm editorial system. The older `review-board-*`, `review-final-*`, `review2-*` and `review-board-pieces-*` captures show earlier iterations of the board and flow.

## Known limitations

- Classifications are an independent approximation, not Chess.com's labels or its proprietary algorithm.
- Brilliant uses a static sacrifice heuristic; it can produce false positives and false negatives. It does not resolve pins or full exchange sequences. A sound sacrifice that forces mate is eligible when the engine score is mate.
- Only the small bundled opening table produces **Book**; most theory will be evaluated normally.
- Accuracy excludes Book moves and is aggregated from per-move win-probability loss with a volatility-weighted/harmonic blend; it is not raw centipawn loss. The separate ACPL display caps a single loss so one mate swing does not dominate it.
- **Game Rating** is a rough display estimate from accuracy, not an official Elo, FIDE rating, Chess.com Game Rating or performance rating. **Advanced Stats** are derived from this engine run, not Chess.com's paid metrics.
- The coach copy is generated from engine values and a small opening book; it is not human commentary and does not use Chess.com's coach lines. Player avatars are generic piece tiles, not Chess.com avatars.
- Depth 16 is a compromise. Deep (20) is noticeably slower; the engine is single-threaded and runs on the user's device.
- One standard-chess game at a time, imported from the Chess.com archive and limited to 400 plies. No persistence: reloading the tab loses the game and analysis. Threefold repetition is not detected from the archive PGN; terminal positions cover checkmate, stalemate, insufficient material and the 50-move rule.
- The Chess.com import depends on Chess.com's public archive being reachable from the user's browser. If the archive is blocked, rate-limits the browser or the username has no public standard games in the loaded months, the app has no other way in: there is no game-URL field, no PGN paste and no proxy, so the import cannot be completed until Chess.com answers.
- The eval graph clamps to ±8 pawns, so forced mates appear at the top or bottom edge. The text evaluation always shows the exact mate distance or centipawn value.
- Stockfish's MultiPV output can vary slightly with hash state even at a fixed depth. Re-analysing a game can therefore shift a few classifications or move accuracy by a small amount.
- The current phone layout is a responsive fallback, not the dedicated mobile experience. `MOBILE_PLAN.md` covers the fixed action bars, sheets, gestures and safe-area work.
- The board is a single labelled image for screen readers (side to move, last move and classification). Square-by-square navigation and a piece-by-piece board explorer are not implemented; the move list and coach copy carry the move information.
