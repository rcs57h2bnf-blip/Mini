# Mini-game-

A dependency-free daily game collection built with HTML, CSS, and JavaScript modules.

## Games

- **Word Rush:** a five-letter word guessing game with six attempts, duplicate-letter-aware scoring, an on-screen keyboard, and shareable results.
- **Mini Crossword:** a 4×4 grid with 8 clues.
- **Midi Crossword:** a 5×5 grid with 10 clues.
- **Big Crossword:** a 10×10 grid with 34 clues.
- **Krillion Crossword:** a 14×14 grid with 72 clues.
- **Daily Holes:** a deterministic daily golf mini-game with angle and power controls, sand, water, walls, penalty strokes, and par scoring.

Progress is stored in browser `localStorage`. Word Rush and Daily Holes use the device’s local calendar date; crossword progress is saved per difficulty.

## Run locally

Requirements: Python 3 for the development server and Node.js 22 or newer for checks and builds. There are no packages to install.

```bash
npm run dev
```

Open `http://127.0.0.1:5173`. The development server binds to loopback only. Any ordinary static file server can also serve the repository root.

## Verify and build

```bash
npm test
npm run check
npm run build
```

The build command creates a static site in `dist/`. Deploy the contents of that directory to any static web host; no server-side runtime or environment variables are required.

## Controls

- **Word Rush:** type on a physical keyboard or use the on-screen keys. Enter submits a guess and Backspace deletes a letter.
- **Crosswords:** select a cell or clue, type letters, use arrow keys to move, and press Enter or select the same cell again to switch direction. Check puzzle highlights incorrect filled letters; Reveal letter fills the active cell.
- **Daily Holes:** adjust angle and power or select a point on the course to aim, then press Take shot. Restart hole resets the current round without deleting the saved best score.

## Project structure

```text
index.html                 App shell and navigation
styles.css                 Responsive visual design
src/main.js                Hash router and home dashboard
src/data/                  Word lists and crossword definitions
src/games/                 Game controllers and testable engines
src/lib/                   Daily seed and storage utilities
tests/                     Node test suite
scripts/build.mjs          Static production build
```
