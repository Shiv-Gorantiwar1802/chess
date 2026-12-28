import type { MouseEvent } from 'react'
import { getWhiteWinChance } from '../engine/winChance.ts'
import { getGradeInfo, isKeyGrade } from '../review/grades.ts'
import type { ReviewedMove } from '../review/reviewGame.ts'
import './EvaluationGraph.css'

type EvaluationGraphProps = {
  moves: ReviewedMove[]
  // The place of the current move in the list, or -1 before the first move.
  currentIndex: number
  onSelect: (nodeId: number) => void
}

// Shows who was winning during the game. The light part is White's share.
export function EvaluationGraph({ moves, currentIndex, onSelect }: EvaluationGraphProps) {
  // Both go from 0 to 100, so they work as percentages.
  const getX = (index: number) => ((index + 1) / moves.length) * 100
  const getY = (move: ReviewedMove) => 100 - getWhiteWinChance(move.scoreAfter) * 100

  const linePoints = moves.map((move, index) => `${getX(index)},${getY(move)}`)

  function handleClick(event: MouseEvent) {
    const graph = event.currentTarget.getBoundingClientRect()
    const share = (event.clientX - graph.left) / graph.width
    const index = Math.round(share * moves.length) - 1
    onSelect(moves[Math.min(moves.length - 1, Math.max(0, index))].nodeId)
  }

  return (
    <div
      className="evaluation-graph"
      role="img"
      aria-label="Who was winning during the game"
      onClick={handleClick}
    >
      <svg viewBox="0 0 100 100" preserveAspectRatio="none">
        <polygon points={`0,100 0,50 ${linePoints.join(' ')} 100,100`} />
        <line x1="0" y1="50" x2="100" y2="50" />
      </svg>

      {/* The svg gets stretched, so the round dots can't be inside it. */}
      {moves.map((move, index) =>
        isKeyGrade(move.grade) ? (
          <span
            key={move.nodeId}
            className="grade-dot"
            style={{
              left: `${getX(index)}%`,
              top: `${getY(move)}%`,
              background: getGradeInfo(move.grade).color,
            }}
          />
        ) : null,
      )}
      {currentIndex >= 0 && (
        <span className="current-line" style={{ left: `${getX(currentIndex)}%` }} />
      )}
    </div>
  )
}
