# Chess

A chess website built with React and TypeScript. Right now it shows a board with the pieces in the starting position.

The look is based on the 3D room on [my portfolio](https://shivgorantiwar.vercel.app). The pieces are original SVG drawings, not from an existing piece set.

## Running it

You need Node 20.19+ or 22.12+.

```
npm install
npm run dev
```

## How it's organized

- `src/chess/position.ts` turns a FEN string (the standard text format for chess positions) into an 8x8 array of pieces.
- `src/components/Chessboard.tsx` draws the squares, the coordinates and the pieces.
- `src/components/PieceIcon.tsx` has the SVG drawing for each piece.

## Next

- Moving pieces
- Importing games from chess.com
- Finding mistakes with Stockfish
