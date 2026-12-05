# Mobile Game Review — implementation plan

Status: **partly built**. The phone pass from phases 1–2 is in place: safe-area padding, a fixed Next/Flip/Best bar in the review, minimum 44px touch targets, an edge-to-edge portrait board, 16px form fields and a Fast (12) default depth on coarse pointers. The sheets, gestures and landscape rail below are still to build.

## 1. Goals

- Preserve the desktop Game Review flow: load → local Stockfish analysis → **Game Report** → **Start Review** → move-by-move coach.
- Make the phone layout feel like a native review: one-board focus, a fixed primary action, and secondary detail in sheets instead of a long page.
- Keep every existing feature reachable: eval graph, move list, depth/cancel/re-analyse, engine detail, flip and best-move arrows.
- No backend, no new runtime dependencies, no change to the analysis pipeline.

## 2. What already works

At 390 × 844 the current responsive fallback has no horizontal overflow and is usable:

- the report stacks coach → graph → players/accuracy/counts → engine panel → stats → CTA;
- the review stacks eval → coach → board → move strip → actions → move list → graph → engine detail;
- the board is edge-to-edge and the coach bubble keeps the white reference treatment.

The main weaknesses on mobile are: the Start Review CTA sits after a long scroll, the move list and graph make the review page very tall, the bottom action bar is not fixed, and the app bar has no real mobile menu. This plan fixes those.

## 3. Screen specification

### 3.1 Game Report (portrait)

```
┌─ app bar: close · Game Review · engine dot ─────────────┐
│  names / event · opening · result                        │
│  coach bubble                                            │
│  eval graph (height 150–170 px)                          │
│  Players + Accuracy + classification rows                │
│  Show all labels                                         │
│  Game Rating                                             │
│  Advanced Stats (collapsed by default)                   │
├─ fixed bottom bar: “Start Review” (safe-area padding) ───┤
```

- `Start Review` becomes a **fixed bottom bar**, not a card in the page flow. Disabled state shows progress: `Analysing 12 / 48`.
- Tapping the engine status opens a **settings sheet**: depth, re-analyse, cancel, retry engine, elapsed time.
- `New game` moves to an overflow menu (`⋯`) in the app bar.
- The classification table stays a 4-column grid: label, White count, icon, Black count. Keep 6 primary labels and the expand control. Use 48 px row height, which is still a comfortable target for reading but not for tapping.
- `Advanced Stats` starts collapsed. It is informational, not primary.
- Graph: keep the reference-style white-above/dark-below curve, hide the desktop cursor until touched, and allow tap/drag to jump directly into review at that ply.
- Long player names wrap to two lines; never ellipsize a username.
- The report's approximate nature stays explicit: `Game Rating` has an `estimate` tag and the disclaimer remains visible above the fixed bar.

### 3.2 Move review (portrait)

```
┌─ app bar: back · Game Review · ⋯ ───────────────────────┐
│  +0.62  [evaluation strip]                               │
│  coach avatar + white bubble (2–4 lines)                 │
│  board, edge-to-edge                                     │
│  move strip  ‹ 1. e4  e5  2. Nf3  Nc6 ›                  │
├─ fixed action bar: Flip · Best · [ Next ] ───────────────┤
│  (safe-area padding; sits above the Move list button)    │
└──────────────────────────────────────────────────────────┘
```

- **Board width:** `min(100vw, 560px)`, no side padding below 480 px. Use `aspect-ratio: 1` and a 2–4 px corner radius; keep coordinates readable at 10 px.
- **Coach bubble:** avatar 52 px, bubble full width minus 12 px margins. Collapse the engine's best-alternative line to one line with a `More` disclosure if it exceeds two lines. The bubble must not grow beyond 35vh.
- **Fixed action bar:** 56 px + `env(safe-area-inset-bottom)`; primary `Next` at least 48 px tall; `Flip` and `Best` are icon + label at 44 px targets. Hide labels only below 360 px.
- **Move strip:** 5 plies, current chip dark with a white bottom rule. Hide classification badges under 360 px to keep the strip scroll-free. Tap targets are the full chip, minimum 40 px tall.
- **Primary navigation:** `Next` advances one ply. Swipe left/right on the board also advances/rewinds; ignore swipes that begin on the move strip or bottom bar. Keyboard arrows still work with a hardware keyboard.
- **Sheets instead of a long page:**
  - `Move list` opens a **drag-to-dismiss bottom sheet**, 80vh max, with the current move scrolled into view and a classification legend.
  - `Evaluation` opens a sheet with the full graph, current eval and the same tap-to-jump behaviour. Selecting a ply closes the sheet and updates the board.
  - `Engine detail` is a section inside the move-list sheet header or a third sheet; collapsed by default.
  - `⋯` opens settings/new-game/help.
- Use `role="dialog"`, `aria-modal="true"`, a focus trap, restore focus to the trigger, and close on backdrop tap or `Escape`.
- Do not put the move list and graph in the same scroll column as the board. The board should stay at the top, with a maximum of one scrollable page section below the action bar.

### 3.3 Landscape

- Two columns: board ~48vw on the left; coach + eval + move strip + actions in a 52vw rail on the right.
- Hide the fixed bottom bar in landscape; dock `Next` to the rail.
- Sheets become 50vw side panels.
- If viewport height is under 500 px, reduce the coach to a one-line summary with a tap-to-expand bubble.

### 3.4 Tablet

At 641–1024 px, use the desktop structure with a single column at ≤760 px and two columns above:
- report: main content + 300 px sidebar;
- review: board 520 px + 320 px rail. The desktop layout already covers this; no new components.

## 4. Component map

| Existing component | Mobile change |
| --- | --- |
| `AppBar` | Add overflow menu; engine status becomes a settings trigger; use safe-area top padding. |
| `GameReport` | Extract the CTA into `MobileReviewBar`; move settings into a sheet. |
| `ReportTable` | Keep as-is; keep the `estimate` tag (stack it under the label when narrow); names wrap. |
| `CoachBubble` | Limit height, collapse the alternative line, keep `aria-live="polite"`. |
| `ChessBoard` | Add swipe handling on the wrapper, not the SVG; preserve arrow/badge overlays. |
| `MoveStrip` | Hide badges <360 px; increase chip height; keep full-chip buttons. |
| `ReviewActions` | Fixed-position variant; `Next` 48 px; safe-area padding. |
| `EvalGraph` | Add a `compact` / sheet mode, larger touch target, no hover tooltip on touch. |
| `MoveList` | Render inside a sheet; keep auto-scroll to the active ply. |
| `EngineDetail` | Collapsed inside the moves sheet or its own sheet. |
| `AnalysisPanel` | Move depth/re-analyse/cancel into the settings sheet; keep progress in the report CTA and a thin progress line. |

New UI state can live in `App.tsx`:

```ts
type MobileSheet = 'moves' | 'graph' | 'settings' | 'detail' | null
const [sheet, setSheet] = useState<MobileSheet>(null)
```

No analysis-engine changes are required. The phone depth default in section 6 needs a small hook/initialization change.

## 5. Styling and platform details

- Breakpoints: `≤640 px` phone, `641–1024 px` tablet, `>1024 px` desktop. Keep the existing 760/520 fallbacks until the dedicated phone layout replaces them.
- Use `100dvh` rather than `100vh` for full-height sheets.
- Use `env(safe-area-inset-top/bottom/left/right)` on the app bar and bottom action bar.
- Minimum touch target: 44 × 44 px; primary controls 48 px.
- Avoid horizontal scrolling at 320 px. Test at 200% text size and with long usernames.
- Respect `prefers-reduced-motion`; sheet animation becomes a fade.
- Do not rely on colour alone for classifications: every badge already carries a symbol (`!!`, `!`, `★`, `?!`, `?`, `??`, `✕`, book icon).
- Keep the coach bubble white (#f4f3ef) and the app dark (#262522) on mobile. The board remains the cream/green Neo theme.

## 6. Performance

- Default depth on coarse-pointer devices to **12** (Fast), with a remembered override. The analysis engine is single-threaded; depth 16 on a phone is a poor first-run default. This needs a small hook/initialization change, not an engine change.
- Start analysis only after the user picks a game, as today; show the CTA progress on the fixed bar.
- Keep one evaluation per position (`MultiPV=2`) — no extra engine calls for mobile.
- Do not virtualise the move list initially; a 400-ply game is still small. Revisit only if scrolling drops frames.
- Use `content-visibility: auto` on below-the-fold report cards if profiling shows paint cost.
- Keep the engine and WASM cached by the normal HTTP cache; no PWA service worker is required for the plan, but it is a natural follow-up.

## 7. Accessibility and QA

- Announce the coach note on every ply via `aria-live="polite"`; verify it does not re-announce the whole report.
- On sheet open, move focus to the sheet heading; on close, restore the trigger.
- Provide visible text equivalents for all icon-only controls (`aria-label` already exists; keep it).
- Test: 320/360/390/393/428 px widths, 667/844 px heights, landscape, iPad, Android Chrome, iOS Safari, 200% text, VoiceOver/TalkBack, hardware keyboard, reduced motion.
- Verify: screen changes reset window scroll and move focus to the new screen; no clipped names, no double scrollbars, fixed bars respect safe areas, the board never overlaps the coach bubble, the graph and move list remain reachable, Start Review is always one tap away.

## 8. Implementation phases

### Phase 1 — Report shell and fixed CTA

Files: `App.tsx`, `GameReport.tsx`, `ReportTable.tsx`, `styles/app.css`.

- Add the phone breakpoint and fixed Start Review bar with progress.
- Move `New game` and depth/re-analyse into the app-bar overflow/settings sheet.
- Collapse Advanced Stats by default on phones.
- Acceptance: report fits one-handed scroll; CTA visible at all times; no horizontal overflow at 320 px; entering review resets scroll and focus to the review screen.

### Phase 2 — Review shell and fixed action bar

Files: `App.tsx`, `MoveStrip.tsx`, `ReviewActions.tsx`, `styles/app.css`.

- Edge-to-edge board, fixed action bar with safe-area padding, 48 px Next button.
- Hide move-strip badges under 360 px; verify 5 chips fit without scrolling.
- Acceptance: board + coach + eval fit in the first viewport; Next and Flip are reachable without scrolling; stepping moves never scrolls the page.

### Phase 3 — Sheets

Files: new `components/mobile/BottomSheet.tsx`, `MoveList.tsx`, `EvalGraph.tsx`, `EngineDetail.tsx`.

- One reusable, accessible sheet with drag-to-dismiss.
- `Move list` and `Evaluation` triggers in the app bar or a small dock above the action bar.
- Selecting a graph ply closes the sheet and updates the board.
- Acceptance: full move list and graph reachable in two taps; focus restored on close; background does not scroll.

### Phase 4 — Gestures and polish

- Swipe left/right on the board to step; threshold ~40 px; ignore vertical gestures.
- Haptic feedback (`navigator.vibrate(8)`) is optional and behind a setting; never required.
- Landscape rail layout.
- Acceptance: gestures do not fire while scrolling the page; keyboard still works; reduced motion respected.

### Phase 5 — Optional installable/offline layer

- Web app manifest, icons, theme colour `#262522`, display `standalone`.
- Cache the shell and WASM after first load; show an explicit offline indicator.
- Acceptance: reload works offline after one visit; engine still initialises; no stale UI after deploy.

## 9. Out of scope

- Native iOS/Android wrappers, accounts, cloud sync, live play, Chess.com avatars, paid “Skills” content, social sharing.
- Server-side analysis or a proxy for Chess.com.
- Replacing the bundled opening book or the classification heuristics.
- Changing the desktop layout.

## 10. Definition of done for the mobile site

- A phone-width report and review match the reference hierarchy: coach, board, accuracy/classification table, green primary action.
- Start Review, Next, move list, graph and engine settings are all reachable without hunting through a long page.
- No horizontal overflow at 320 px; all touch targets ≥44 px; sheets are keyboard- and screen-reader-accessible.
- The fixed action bar respects the safe area and never covers the board's last rank.
- Desktop remains unchanged at >1024 px.
