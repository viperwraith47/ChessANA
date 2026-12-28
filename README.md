# ♟️ ChessANA — a local Stockfish review of every game you play

<p align="center">
  <img src="public/favicon.svg" width="88" height="88" alt="ChessANA icon: a cream pawn on a muted green tile">
</p>

<p align="center">
  <a href="https://viperwraith47.github.io/ChessANA/"><img alt="Live app" src="https://img.shields.io/badge/live-app-6d8b4d"></a>
  <a href="https://github.com/viperwraith47/ChessANA/actions/workflows/deploy-pages.yml"><img alt="Deploy to GitHub Pages" src="https://github.com/viperwraith47/ChessANA/actions/workflows/deploy-pages.yml/badge.svg"></a>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-3f4246">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3f4246">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-3f4246">
  <img alt="Stockfish 19 lite WASM" src="https://img.shields.io/badge/Stockfish-19%20lite%20WASM-739552">
</p>

ChessANA is a browser-only chess game review. Type a **Chess.com username** into the single pill on the landing page, a recent-games sheet slides up, and Stockfish 19 grades every position **inside your tab**. You get a Game Report with a 2×2 summary bento, big accuracy numbers and a full-width evaluation graph, then a move-by-move review with the board, a slim evaluation strip, a floating coach pill and a permanent review panel.

There is no backend, no account and no upload: the engine is WebAssembly in a Web Worker, and game data never leaves the browser. The only network requests are to Chess.com's public archive when you import a game.

---

## 📸 A look at the app

![Game Report: coach summary, evaluation graph, player accuracy and classification counts](verification/editorial-report-1440x900.png)

| Move-by-move review | Landing on a phone |
| --- | --- |
| ![Move review with coach note, board badge and eval strip](verification/editorial-review-1440x900.png) | ![Landing page at 390×844](verification/editorial-landing-390x844.png) |

---

## ✨ Features

- **🧑‍💻 Import by Chess.com username:** one pill-shaped field on the landing page. Press **Review games** and a bottom sheet slides up with recent standard games — both players, ratings, result, time class and date — skipping Chess960 and other variants. No login required.
- **📊 A calm game report:** big accuracy numbers for both players, a full-width evaluation graph, and a 2×2 bento summary (best moves, errors, estimated game rating, advanced stats). **Show breakdown** reveals all ten classification rows and the detailed advanced stats in place.
- **🏷️ Ten move labels, one precedence order:** Book, Brilliant, Great, Best, Excellent, Good, Inaccuracy, Mistake, Miss and Blunder are assigned by fixed rules, not by sampling — the order is explained below.
- **💬 A coach that stays out of the way:** the move review keeps a floating coach pill under the board; the permanent right-hand panel carries the full coach note, the move list, the engine's best line and search depth.
- **♟️ Read the board, not a table:** the played move gets an arrow and a classification badge; the panel's target button replaces it with the engine's green suggestion so two arrows never fight for the same board.
- **🧭 Many ways to move:** start from the report, then step with the arrows beside the board, the move list, the evaluation graph (click or drag), or `←`/`→`, `Home`/`End`, with `Escape` back to the report. Flip the board from the panel header.
- **🎚️ Three depth presets:** Fast (12), Balanced (16, default) and Deep (20) live inside the review panel. Re-analysis keeps the loaded game, and cancelling stops the run while keeping the moves already graded.
- **📱 Phone-aware by default:** below 1120 px the review panel drops under the board, tap targets are at least 44 px, form fields are 16 px, and analysis starts at depth 12 on coarse pointers.
- **🔒 Local and quiet:** analysis runs on your device, the game lives in memory, and the only cookie is a session cookie holding the username so the form can prefill.
- **🖋️ Warm, editorial design, fewer borders:** paper background, off-black ink, Instrument Serif headlines over Geist, self-hosted fonts, and surfaces separated by whitespace instead of rules.
- **🚀 Deploys as static files:** one relative-base build works on a project page, a user page or a custom domain, with no headers, no COOP/COEP and no server.

---

## 🛠️ How it works

```
Chess.com username
        │
        ▼
┌─────────────────────────────────────────────┐
│ chesscomApi.ts — serialized archive client  │
│ /games/archives → /games/YYYY/MM (2 months, │
│ 350 ms between requests, cached in memory)  │
└─────────────────────────────────────────────┘
        │  game PGN (standard games only, ≤ 400 plies)
        ▼
┌─────────────────────────────────────────────┐
│ parsePgn.ts — chess.js                      │
│ FEN before and after every ply              │
└─────────────────────────────────────────────┘
        │  one position at a time
        ▼
┌─────────────────────────────────────────────┐
│ EngineClient.ts — Web Worker, Stockfish 19  │
│ lite single-threaded, MultiPV=2, Hash 32 MB │
└─────────────────────────────────────────────┘
        │  eval + best line per position
        ▼
┌─────────────────────────────────────────────┐
│ classifier.ts  accuracy.ts  coach.ts        │
│ labels · win% loss · rating · coach copy    │
└─────────────────────────────────────────────┘
        │
        ├──► Game Report (graph, counts, stats)
        └──► Review (coach bubble, badges, arrows)
```

### Under the hood

1. **Parsing.** `src/pgn/parsePgn.ts` parses the archive PGN with chess.js and stores the FEN before and after every ply.
2. **Evaluating positions, not moves.** `src/analysis/reviewGame.ts` asks the engine for one evaluation per **position** with `MultiPV=2`. Because both the position before and after a move are evaluated, each move's loss is computed from the mover's point of view, and the second-best line tells Great and Brilliant apart from an ordinary best move.
3. **Classifying.** `src/analysis/classifier.ts` applies a fixed precedence:

   **Book → Miss → Brilliant → Great → Best → Excellent → Good → Inaccuracy → Mistake → Blunder**

4. **Scoring.** `src/analysis/accuracy.ts` turns the win-probability drop into per-move accuracy, then aggregates with a volatility-weighted mean blended with a harmonic mean. Book moves are excluded from accuracy and ACPL.
5. **Explaining.** `src/analysis/explanation.ts` builds the **Engine detail** note, including the engine's preferred move and line whenever the played move was not best. `src/analysis/coach.ts` derives the shorter bubble copy, the report message, the Advanced Stats values and the display-only Game Rating.
6. **Staying responsive.** Analysis is deliberately sequential on a single worker so the progress bar, the cancel button and the UI keep responding on a single-threaded WASM engine.

---

## 🧮 Accuracy, rating and stats

The win-probability curve and per-move accuracy curve are the published Lichess formulae:

```
Win%        = 50 + 50 × (2 / (1 + e^(−0.00368208 × cp)) − 1)
Move acc.   = 103.1668 × e^(−0.04354 × ΔWin%) − 3.1669 + 1
```

Move accuracy is clamped to 0–100, the `+1` is the configured uncertainty bonus, and Book moves are excluded.

The report's **Game Rating** is a display estimate derived only from aggregated accuracy:

```
clamp(round((accuracy − 45) × 40), 100, 2900)
```

It needs at least **3 scored moves** per player; shorter games show `—` rather than a rating built from one move. It is labelled `estimate` in the UI and is **not** an Elo, FIDE, performance or Chess.com Game Rating.

**Advanced Stats** come from the same engine run, not from Chess.com's paid metrics: **Opening** is the number of Book moves, **Tactics** is the share of non-book moves matching Stockfish's first choice, and **Strategy** is average centipawn loss on scored moves.

Accuracy is an approximation of Chess.com's Game Review concept, not Chess.com's model. Classification names and colours are inspired by that idea; the thresholds and the Brilliant/Miss heuristics are independent.

---

## 🎚️ Tuning

Every threshold lives in one object — `src/analysis/classificationConfig.ts` → `MOVE_CLASSIFICATION_CONFIG`.

| Group | What it controls |
| --- | --- |
| `thresholds` | Maximum centipawn loss for Best / Excellent / Good / Inaccuracy / Mistake; above the last value is Blunder. |
| `great.onlyMoveGapCp` | How much worse the second-best line must be before an exact engine move is called Great (default 150 cp). |
| `brilliant` | Requires the engine's first choice, a material offer, and an evaluation that stays playable. |
| `miss` | A winning advantage (default +300 cp) that drops to +50 cp or less, or a forced mate that is not kept. |
| `book.maxPly` | Longest opening prefix that can be labelled Book (default 24 plies). |
| `accuracy` | Lichess-style win-probability and accuracy constants, ACPL cap, book exclusion. |
| `gameRating` | Base accuracy, points per percentage point, clamp and minimum scored moves for the estimate. |
| `engine` | Default depth, depth options, MultiPV and hash size. |
| `labels` | Names, symbols, colours and one-line descriptions used by the UI. |

Opening names come from a deliberately small bundled table (`src/analysis/openingBook.ts`). It is not Chess.com's master database, so many known openings will not be labelled Book — add lines there for broader coverage.

---

## 🚀 Build and run

**Requirements:** Node.js 20.19+ or 22.12+ (Vite 8's own engines field; the deploy workflow uses Node 22) and a modern browser with WebAssembly and Web Workers.

```bash
npm install
npm run dev      # Vite dev server on http://localhost:3000
```

For a production build:

```bash
npm run build    # tsc --noEmit && vite build → dist/
npm run preview  # serve the built output on port 3000
```

The Stockfish files are already vendored in `public/engine/`. If they are missing after a clean checkout:

```bash
npm run fetch:engine
```

That downloads `stockfish-19-lite-single.js` and `.wasm` from the `stockfish.js` **v19.0.1** release. The app needs the `.wasm` served as `application/wasm`; Vite handles that in dev, preview and build output.

**Try it:** enter a username (for example `Hikaru`) and pick a game from the list. Loading it starts the analysis.

---

## 📦 Hosting on GitHub Pages

The app is a static build with no backend, so it deploys from `dist/` as-is. It runs live at **https://viperwraith47.github.io/ChessANA/**.

1. Push the repository to GitHub.
2. Open **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Push to `main`, or run the **Deploy to GitHub Pages** workflow manually from the Actions tab.

`.github/workflows/deploy-pages.yml` installs dependencies with `npm ci`, runs `npm run build` and publishes `dist/`. `vite.config.ts` uses a relative base (`./`), so the same build works at `https://<user>.github.io/<repo>/`, at a user site and behind a custom domain without configuring the repository name. Engine and font files are copied from `public/` to the build root and are requested relative to the page, so they follow the deployed path.

Because the engine is the single-threaded build, Pages needs no COOP/COEP headers, and no `.nojekyll` file is required — GitHub Actions artifact deployments skip Jekyll.

---

## 🔐 Privacy

- **Nothing is uploaded.** Games, evaluations and the report are held in memory in the tab; there is no backend and no analytics.
- **The engine is local.** Stockfish runs as WebAssembly in a Web Worker inside the page.
- **The one network request** is to Chess.com's public archive when you import a game: `https://api.chess.com/pub/player/{username}/games/archives` and `.../games/{YYYY}/{MM}`.
- **One cookie.** The Chess.com username is stored in a **session** cookie (`chesscom_username`, `Path=/; SameSite=Lax`, no `Max-Age`), so it prefills the form and disappears when the browser closes. Clearing the field deletes it.
- **No persistence.** Reloading the tab loses the game and its analysis.

Chess.com asks clients to make serial requests and not hammer the API. This client serializes every request with a 350 ms minimum gap, caches month responses in memory, loads the latest 2 months by default and at most 12 (adding two at a time via **Load 2 older months**), and lists at most 30 games.

### Browser limitation worth knowing

Requests are made by **your browser**, so they are subject to Chess.com's CORS and Cloudflare rules. In a cloud development environment (4 December 2026) both a direct request from the VM and a browser `fetch` from the preview were blocked: `api.chess.com` returned **HTTP 403** with `cf-mitigated: challenge`, and the page's `fetch` failed with `TypeError: Failed to fetch`. A normal residential browser may well succeed, but that could not be verified here. The UI explains the failure instead of hanging, and the app uses no proxy and does not try to bypass Cloudflare.

---

## ⚙️ Engine and licensing

- **Engine:** Stockfish 19 lite, single-threaded WebAssembly build from [nmrugg/stockfish.js](https://github.com/nmrugg/stockfish.js), release **v19.0.1**.
- **Files:** `public/engine/stockfish-19-lite-single.js` and `.wasm`.
- **Why single-threaded:** it needs no `SharedArrayBuffer`, so the app runs on ordinary static hosting without COOP/COEP headers.
- **Licence:** Stockfish is **GPL-3.0**. The engine is distributed under that licence; see the upstream project for source and licence text. If you distribute this app, comply with the GPL for the engine and the combined work. **No licence has been chosen for the application code itself yet** — add one before publishing.

Checksums of the vendored release files (SHA-256):

```
js    ccb130d7ff29408531c47d859a49f91d59d4f482d05a53eb1a3231a4f624c91a
wasm  ee4f115bdb2d32cadf96cada104a05b5ec257d7ad6f57582190b49bc71f096de
```

---

## 🎨 Artwork and affiliation

Board and pieces follow the supplied reference set: the palette is `#ebecd0` light and `#739552` dark, and the twelve pieces are transparent PNGs in `public/pieces/`, one canvas and one baseline per colour so the set stays visually even on every square. The coach portrait (`public/coach.jpg`) is an original AI-generated illustration made for this project; no Chess.com coach or piece art is used. The app is **not affiliated with or endorsed by Chess.com**.

The board is an explicit 8×8 grid (`grid-template-columns` and `grid-template-rows` both `repeat(8, minmax(0, 1fr))`), so all 64 tiles are exactly the same size whatever sits on them; pieces are absolutely positioned inside their square and cannot resize a row.

---

## 🧱 Project structure

```
src/
  analysis/
    classificationConfig.ts   Every threshold, label colour and engine default
    classifier.ts             Classification rules and sacrifice heuristic
    accuracy.ts               Per-move and aggregate accuracy
    reviewGame.ts             Position-by-position analysis pipeline
    evalMath.ts               Mate handling, win%, formatting
    explanation.ts            Full engine notes for Engine detail
    coach.ts                  Coach copy, report note, rating estimate, stats
    openingBook.ts            Small bundled opening table
    pv.ts, types.ts
  engine/EngineClient.ts      UCI Web Worker wrapper (init, evaluate, cancel)
  pgn/parsePgn.ts             chess.js PGN parsing and validation
  chesscom/chesscomApi.ts     Serialized archive client (username imports)
  components/
    report/                   Game Report: accuracy hero, bento summary,
                              Show-breakdown table, advanced stats
    review/                   ReviewScreen, permanent review panel, move list,
                              engine detail
    board/                    Board with badges and arrows, vertical eval strip
    graph/EvalGraph.tsx       Clickable SVG evaluation graph
    loader/                   Landing pill form + recent-games bottom sheet
    common/                   Header, coach avatar, icons, classification badge
  theme/pieces/               Piece component that renders the PNG set
  hooks/useChessReview.ts     State, engine lifecycle, keyboard navigation
  styles/                     Design tokens, legacy layout, redesign.css
public/engine/                Vendored Stockfish 19 lite single-threaded build
public/pieces/                Piece artwork (wp.png … bk.png)
public/coach.jpg              Original generated coach portrait
public/fonts/                 Self-hosted Instrument Serif and Geist
MOBILE_PLAN.md                Dedicated mobile web implementation plan
scripts/fetch-engine.mjs      Engine download helper
verification/                 Screenshots from each verified pass
```

---

## 🧪 Verification performed

`npm run build` (TypeScript + Vite) passes, and these behaviours were checked in a real browser rather than assumed.

- **Redesign pass (28 December 2026):** the three core views were rebuilt and smoke-tested end to end in headless Chromium against a mocked Chess.com archive with the real Stockfish worker: landing → pill form → recent-games sheet → game load → completed 47-ply analysis → Game Report → Show breakdown (10 rows) → Move Review, stepping with the arrow keys. Zero console errors; no horizontal overflow at 1440×900 or 390×844; the report bento renders as two columns at 1440.
- **Live deploy:** the app serves from `https://viperwraith47.github.io/ChessANA/`; the deployed page returns 200 and loads its hashed JS and CSS with correct content types.
- **Username-only loader:** the import pill holds one input (placeholder `Chess.com username`) and one button (**Review games**), with no tablist and no textarea anywhere in the document.
- **Session cookie:** typing a username and leaving the field sets `chesscom_username` with `Path=/; SameSite=Lax` and no `Max-Age`; a reload prefills the field; clearing the name removes the cookie.
- **A real game, start to finish:** the Evergreen Game analysed 47 plies at depth 16 with 47 move records.
- **A mocked Chess.com archive** verified the import path end-to-end, including **Load 2 older months** and a retry state when no standard games are found.

<details>
<summary><strong>Earlier verification log</strong> (board geometry, copy, edge cases)</summary>

- **Board geometry:** at 1440 × 900 the 600 px board gives 64 squares of **75 × 75 px**; at 390 × 844 a 364 px board gives 45.5 px squares; 320 × 800 gives a 284 px board, with no horizontal overflow.
- **Analysis consistency:** across runs, White's accuracy was **88.2–89.3%** and Black's **74.1–77.2%**. A run on a throttled background tab took 1 m 44 s.
- **Labels behave:** the Evergreen Game produces a natural **Brilliant** at `22. Bf5+`, while `24. Bxe7#` stays **Great**, not Miss.
- **Copy honesty:** the coach says a mate swing "allowed a forced mate" instead of turning the mate score into fictitious pawns; the evaluation chip says "mate swing".
- **Phone pass at 390 × 844 and 320 × 800:** no horizontal overflow; keyboard navigation, move-list scrolling and the estimate tag all behave.
- **Variant rejection:** `Variant "Atomic"`, `"Horde"` and `"Chess960"` throw, while `Standard` and `Chess` parse normally.
- **Partial runs:** cancelling mid-run shows partial counts, **Partial analysis** on both accuracy boxes, **not rated** for Game Rating and "Analysis stopped early."

</details>

---

## ⚠️ Known limitations

- Classifications are an independent approximation, not Chess.com's labels or its proprietary algorithm.
- Brilliant uses a static sacrifice heuristic and can return false positives and false negatives; it does not resolve pins or full exchange sequences. A sound sacrifice that forces mate is eligible when the engine score is mate.
- Only the small bundled opening table produces **Book**; most theory is evaluated normally.
- Accuracy excludes Book moves and is aggregated from per-move win-probability loss with a volatility-weighted/harmonic blend, not raw centipawn loss. The separate ACPL display caps a single loss so one mate swing cannot dominate it.
- **Game Rating** is a rough display estimate, not an official Elo, FIDE rating, Chess.com Game Rating or performance rating. **Advanced Stats** come from this engine run, not Chess.com's paid metrics.
- Coach copy is generated from engine values and a small opening book: it is not human commentary and does not use Chess.com's coach lines. Player avatars are generic piece tiles.
- Depth 16 is a compromise. Deep (20) is noticeably slower; the engine is single-threaded and runs on your device.
- One standard game at a time, imported from the archive and limited to 400 plies. Nothing persists across a reload. Threefold repetition is not detected from the archive PGN; terminal positions cover checkmate, stalemate, insufficient material and the 50-move rule.
- The import depends on Chess.com's public archive being reachable from your browser. There is no game-URL field, no PGN paste and no proxy, so a blocked or rate-limited archive cannot be worked around inside the app.
- The eval graph clamps to ±8 pawns, so forced mates appear at the top or bottom edge; the text evaluation always shows the exact mate distance or centipawn value.
- Stockfish's MultiPV output can shift slightly with hash state at a fixed depth, so re-analysis may move a few classifications or accuracies.
- The phone layout is a responsive fallback: below 1120 px the review panel moves under the board instead of floating beside it.
- The board is a single labelled image for screen readers (side to move, last move, classification). Square-by-square navigation and a piece-by-piece explorer are not implemented; the move list and coach copy carry the move information.

---

## 🤝 Credits

- **Engine:** [Stockfish](https://stockfishchess.org/), via the WebAssembly build in [nmrugg/stockfish.js](https://github.com/nmrugg/stockfish.js) v19.0.1 (GPL-3.0).
- **Move rules:** [chess.js](https://github.com/jhlywa/chess.js) for parsing, legality and FEN history.
- **App stack:** React 19, TypeScript and Vite 8.
- **Accuracy formulae:** the published Lichess win-probability and accuracy curves. Classification concepts are inspired by Chess.com's Game Review; the implementation is independent.
- **Type:** Instrument Serif and Geist, self-hosted from `public/fonts/`.
- **Artwork:** the board palette and twelve piece PNGs come from the supplied reference set; `public/coach.jpg` is an original generated illustration.
- **Chess.com:** game data via the public published-data API. This project is not affiliated with or endorsed by Chess.com.
