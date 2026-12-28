# Chess

A chess website built with React and TypeScript. Right now you can play both sides of a full game on it, by clicking or dragging the pieces.

The look is based on the 3D room on [my portfolio](https://shivgorantiwar.vercel.app). The pieces are original SVG drawings, not from an existing piece set.

## Running it

You need Node 20.19+ or 22.12+.

```
npm install
npm run dev
```

## How it's organized

- `src/chess/position.ts` turns a FEN string (the standard text format for chess positions) into an 8x8 array of pieces.
- `src/chess/useChessGame.ts` keeps the list of moves played and works out the current position from it. The rules themselves come from [chess.js](https://github.com/jhlywa/chess.js).
- `src/components/Chessboard.tsx` draws the board and handles clicking and dragging.
- `src/components/PromotionPicker.tsx` is the menu for picking a piece when a pawn promotes.
- `src/components/PieceIcon.tsx` has the SVG drawing for each piece.

## Next

- Importing games from chess.com
- Finding mistakes with Stockfish
