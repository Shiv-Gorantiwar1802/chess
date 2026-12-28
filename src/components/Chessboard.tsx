import type { BoardPosition } from '../chess/position.ts'
import { PieceIcon } from './PieceIcon.tsx'
import './Chessboard.css'

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const RANKS = [8, 7, 6, 5, 4, 3, 2, 1]

type ChessboardProps = {
  position: BoardPosition
}

export function Chessboard({ position }: ChessboardProps) {
  return (
    <div className="chessboard">
      {RANKS.map((rank, rowIndex) =>
        FILES.map((file, columnIndex) => {
          const squareName = `${file}${rank}`
          const piece = position[rowIndex][columnIndex]
          // The top left square (a8) is light, and the colors alternate from there.
          const isLightSquare = (rowIndex + columnIndex) % 2 === 0

          return (
            <div
              key={squareName}
              className={`square ${isLightSquare ? 'light' : 'dark'}`}
              data-square={squareName}
            >
              {/* Coordinates only go along the left and bottom edges. */}
              {columnIndex === 0 && <span className="rank-label">{rank}</span>}
              {rowIndex === 7 && <span className="file-label">{file}</span>}
              {piece && <PieceIcon piece={piece} />}
            </div>
          )
        }),
      )}
    </div>
  )
}
