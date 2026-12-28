import type { GameResult } from '../chess/useChessGame.ts'
import { formatScore, type Score } from '../engine/uci.ts'
import { getWhiteWinChance } from '../engine/winChance.ts'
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
  const winChance = score ? getWhiteWinChance(score) : 0.5
  // How much of the bar is white, from 0 to 100.
  const whiteShare = result ? WHITE_SHARE_BY_RESULT[result] : winChance * 100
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
