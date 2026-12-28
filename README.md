# Chess

A chess website built with React and TypeScript. Right now you can play both sides of a full game on it, by clicking or dragging the pieces, while Stockfish shows the evaluation and its best lines. You can change how deep it looks and how many lines it shows.

- **Arrow keys:** left and right step through the moves, up and down go to the start and the end.
- **F:** flips the board.
- **Right click:** highlights a square, and dragging draws an arrow. Hold shift for green or alt for blue. A left click clears them.
- **Openings:** shows what strong players played in each position and how it turned out, up to move 20. You can also search 3,800 openings by name.
- **Side variations:** playing a different move keeps the old line and adds a variation. They're also in the copied PGN.
- **Games:** type a chess.com username to list that player's finished games, and click one to go through it.
- **PGN and FEN:** paste either one to load it, or copy the current game or position.

The look is based on the 3D room on [my portfolio](https://shivgorantiwar.vercel.app). The pieces are original SVG drawings, not from an existing piece set.

## Running it

You need Node 20.19+ or 22.12+.

```
npm install
npm run dev
```

The install takes a bit longer than usual because the full Stockfish engine is about 95 MB. It isn't in the repo. `scripts/copyEngine.mjs` copies it from `node_modules` before the site starts.

## How it's organized

- `src/chess/position.ts` turns a FEN string (the standard text format for chess positions) into an 8x8 array of pieces.
- `src/chess/moveTree.ts` stores the moves as a tree, so a position can have more than one next move.
- `src/chess/useChessGame.ts` keeps the tree and works out the current position from it. The rules themselves come from [chess.js](https://github.com/jhlywa/chess.js).
- `src/chess/gameText.ts` reads pasted PGN and FEN text.
- `src/engine/StockfishEngine.ts` runs Stockfish in a web worker and makes sure only one search runs at a time.
- `src/engine/uci.ts` reads the engine's text output and writes its moves the normal way.
- `src/engine/useEngineAnalysis.ts` connects the engine to React.
- `src/openings` loads the openings database. `scripts/buildOpenings.mjs` is what built it, from Lichess tournament games.
- `src/chesscom` loads games from chess.com's [public API](https://www.chess.com/news/view/published-data-api). It doesn't need a key or a login, and it only has finished games.
- `src/components/Chessboard.tsx` draws the board and handles clicking and dragging.
- `src/components/useBoardMarks.ts` and `src/components/BoardArrows.tsx` handle the right-click highlights and arrows.
- `src/components/PromotionPicker.tsx` is the menu for picking a piece when a pawn promotes.
- `src/components/EvaluationBar.tsx` and `src/components/EnginePanel.tsx` show the results.
- `src/components/PieceIcon.tsx` has the SVG drawing for each piece.

## Next

- Finding the mistakes in a game
- Puzzles from those mistakes

## License

GPL v3, see [LICENSE](LICENSE). The engine is [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/v19.0.2), which is also GPL v3 and is used unmodified. The openings data has its own license, see [public/openings](public/openings/README.md).
