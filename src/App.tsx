import { parsePiecePlacement, STARTING_POSITION_FEN } from './chess/position.ts'
import { Chessboard } from './components/Chessboard.tsx'

const startingPosition = parsePiecePlacement(STARTING_POSITION_FEN)

export default function App() {
  return (
    <main>
      <Chessboard position={startingPosition} />
    </main>
  )
}
