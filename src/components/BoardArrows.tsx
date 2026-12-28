import type { Square } from 'chess.js'
import type { BoardMark, MarkColor } from './useBoardMarks.ts'

const ARROW_COLORS: Record<MarkColor, string> = {
  default: '#f0a030',
  green: '#6fa84a',
  blue: '#3aa0c9',
}

const ARROW_HEAD_LENGTH = 0.4

type Point = { x: number; y: number }

type BoardArrowsProps = {
  arrows: BoardMark[]
  // Where the middle of a square is, counted in squares from the top left.
  getSquareCenter: (square: Square) => Point
}

export function BoardArrows({ arrows, getSquareCenter }: BoardArrowsProps) {
  return (
    <svg className="board-arrows" viewBox="0 0 8 8" aria-hidden="true">
      {arrows.map(({ from, to, color }) => {
        const points = getArrowPoints(getSquareCenter(from), getSquareCenter(to))
        const end = points[points.length - 1]
        const beforeEnd = points[points.length - 2]
        const angle = Math.atan2(end.y - beforeEnd.y, end.x - beforeEnd.x)

        // The line stops where the head starts, so the tip stays sharp.
        const lineEnd = {
          x: end.x - Math.cos(angle) * ARROW_HEAD_LENGTH,
          y: end.y - Math.sin(angle) * ARROW_HEAD_LENGTH,
        }
        const linePoints = [...points.slice(0, -1), lineEnd]

        return (
          <g key={`${from}${to}`} opacity={0.85}>
            <polyline
              points={linePoints.map(({ x, y }) => `${x},${y}`).join(' ')}
              fill="none"
              stroke={ARROW_COLORS[color]}
              strokeWidth={0.18}
            />
            <polygon
              points={`0,0 ${-ARROW_HEAD_LENGTH},0.26 ${-ARROW_HEAD_LENGTH},-0.26`}
              fill={ARROW_COLORS[color]}
              transform={`translate(${end.x} ${end.y}) rotate(${(angle * 180) / Math.PI})`}
            />
          </g>
        )
      })}
    </svg>
  )
}

// Arrows are straight, except for knight moves, which go around a corner.
function getArrowPoints(start: Point, end: Point): Point[] {
  const distanceX = Math.abs(end.x - start.x)
  const distanceY = Math.abs(end.y - start.y)

  if (distanceX === 1 && distanceY === 2) {
    return [start, { x: start.x, y: end.y }, end]
  }
  if (distanceX === 2 && distanceY === 1) {
    return [start, { x: end.x, y: start.y }, end]
  }
  return [start, end]
}
