import { formatScore } from '../engine/uci.ts'
import { getGradeInfo, isBadGrade } from '../review/grades.ts'
import type { ReviewedMove } from '../review/reviewGame.ts'
import { GradeIcon } from './GradeIcon.tsx'

type MoveCommentProps = {
  move: ReviewedMove
  onShowBest: () => void
  onRetry: () => void
}

// The grade of the current move and why it got it.
export function MoveComment({ move, onShowBest, onRetry }: MoveCommentProps) {
  const isBad = isBadGrade(move.grade)
  return (
    <div className="move-comment">
      <h3>
        <GradeIcon grade={move.grade} />
        <span>
          {move.move.san}: {getGradeInfo(move.grade).label.toLowerCase()}
        </span>
        {!move.move.san.endsWith('#') && (
          <span className="score-after">{formatScore(move.scoreAfter)}</span>
        )}
      </h3>
      <p>{move.explanation}</p>
      {isBad && (
        <div className="review-actions">
          <button type="button" className="button" onClick={onShowBest}>
            Show {move.bestMove.san}
          </button>
          <button type="button" className="button" onClick={onRetry}>
            Try it yourself
          </button>
        </div>
      )}
    </div>
  )
}
