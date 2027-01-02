# Chess

A chess website built with React and TypeScript. Right now you can play both sides of a full game on it, by clicking or dragging the pieces, while Stockfish shows the evaluation and its best lines. You can change how deep it looks and how many lines it shows.

- **Arrow keys:** left and right step through the moves, up and down go to the start and the end.
- **F:** flips the board.
- **Right click:** highlights a square, and dragging draws an arrow. Hold shift for green or alt for blue. A left click clears them.
- **Openings:** shows what strong players played in each position and how it turned out, up to move 20. You can also search 3,800 openings by name.
- **Side variations:** playing a different move keeps the old line and adds a variation. They're also in the copied PGN.
- **Games:** type a chess.com username to list that player's finished games, and click one to go through it.
- **Review:** goes through a whole game with the engine, grades every move, says why it was good or bad, and gives both players an accuracy and an estimated rating. You can step through the key moves and try to find the better one yourself.
- **Puzzles:** goes through a player's newest chess.com games and turns their mistakes into puzzles. The ones you miss come back the next day, and the ones you solve come back after a longer and longer time. They're saved in your browser.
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
- `src/review` is the game review:
  - `reviewGame.ts` runs the engine on every position and puts the results together.
  - `gradeMove.ts` picks the grade from how much winning chance the move lost.
  - `explainMove.ts` and `tactics.ts` write the reasons, using the engine's lines and checks on the board. No AI service is involved.
  - `accuracy.ts` has the accuracy and rating formulas.
- `src/puzzles` has the puzzles:
  - `puzzles.ts` picks the mistakes that make a good puzzle and checks your answer.
  - `schedule.ts` decides when a puzzle comes back.
  - `usePuzzles.ts` searches the games and keeps track of the current puzzle.
- `src/components/Chessboard.tsx` draws the board and handles clicking and dragging.
- `src/components/useBoardMarks.ts` and `src/components/BoardArrows.tsx` handle the right-click highlights and arrows.
- `src/components/PromotionPicker.tsx` is the menu for picking a piece when a pawn promotes.
- `src/components/EvaluationBar.tsx` and `src/components/EnginePanel.tsx` show the results.
- `src/index.css` has the colors and the button styles that everything shares.
- `src/components/PieceIcon.tsx` has the SVG drawing for each piece.

## How close the review is to chess.com

chess.com publishes the cutoffs for most of its move grades, and the review uses the same ones. It doesn't publish how it decides on brilliant, great, tricky and miss moves, or the accuracy formula, so those are my own versions. I fitted the accuracy to 130 games that chess.com had already scored. In games left out of the fit it's about 3 points off on average.

The estimated rating is a rough guess. One game says very little about a rating, so it starts from the rating in the PGN and goes up or down with how well the player did.

## How puzzles are picked

A mistake only becomes a puzzle if the best move was at least 15 percentage points of winning chance better than every other move, so a good answer doesn't get marked as wrong. I checked this on 60 games: all 41 puzzles had the same answer when the engine searched deeper, and no other move came close.

## License

GPL v3, see [LICENSE](LICENSE). The engine is [Stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js/tree/v19.0.2), which is also GPL v3 and is used unmodified. The font is [Archivo](https://github.com/Omnibus-Type/Archivo), under the [Open Font License](src/fonts/OFL.txt). The openings data has its own license, see [public/openings](public/openings/README.md).
