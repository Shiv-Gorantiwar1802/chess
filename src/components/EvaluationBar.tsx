import type { GameResult } from '../chess/useChessGame.ts'
import { formatScore, type Score } from '../engine/uci.ts'
import './EvaluationBar.css'

type EvaluationBarProps = {
  score?: Score
  result?: GameResult
  isFlipped: boolean
}

const WHITE_SHARE_BY_RESULT: Record<GameResult, number> = {
  '1-0': 100,
  '0-1': 0,
  '½-½': 50,
}

export function EvaluationBar({ score, result, isFlipped }: EvaluationBarProps) {
  const whiteShare = result ? WHITE_SHARE_BY_RESULT[result] : getWhiteShare(score)
  const label = result ?? (score ? formatScore(score, 1) : '')

  return (
    <div
      className={`evaluation-bar ${isFlipped ? 'flipped' : ''}`}
      role="img"
      aria-label={label ? `Evaluation ${label}` : 'No evaluation yet'}
    >
      <div className="white-share" style={{ height: `${whiteShare}%` }} />
      {/* The number sits on the side that is winning. */}
      <span className={whiteShare >= 50 ? 'white-ahead' : 'black-ahead'}>
        {label.replace(/^[+-]/, '')}
      </span>
    </div>
  )
}

// How much of the bar is white, from 0 to 100. This is the curve Lichess uses
// to turn a score into winning chances. Going from 0 to +2 matters a lot more
// than going from +8 to +10, so the bar moves less as the score gets bigger.
function getWhiteShare(score?: Score): number {
  if (!score) return 50
  if (score.type === 'mate') return score.value > 0 ? 100 : 0
  return 100 / (1 + Math.exp(-0.00368208 * score.value))
}
