import type { Color } from 'chess.js'
import { GRADES } from '../review/grades.ts'
import { PHASES } from '../review/phases.ts'
import type { GameReview } from '../review/reviewGame.ts'
import { GradeIcon } from './GradeIcon.tsx'

type ReviewReportProps = {
  review: GameReview
  headers: Record<string, string>
}

// The summary of a reviewed game, with White on the left and Black on the right.
export function ReviewReport({ review: { players }, headers }: ReviewReportProps) {
  const getName = (color: Color) => {
    const name = color === 'w' ? headers.White : headers.Black
    if (name && name !== '?') return name
    return color === 'w' ? 'White' : 'Black'
  }

  return (
    <table className="review-report">
      <thead>
        <tr>
          <td />
          <th scope="col">{getName('w')}</th>
          <td />
          <th scope="col">{getName('b')}</th>
        </tr>
      </thead>
      <tbody>
        <tr className="accuracy">
          <th scope="row">Accuracy</th>
          <td>{formatAccuracy(players.w.accuracy)}</td>
          <td />
          <td>{formatAccuracy(players.b.accuracy)}</td>
        </tr>
        <tr title="How strong the play looks in this one game. It's a rough guess that starts from the player's real rating.">
          <th scope="row">Estimated rating</th>
          <td>{players.w.estimatedRating ?? '-'}</td>
          <td />
          <td>{players.b.estimatedRating ?? '-'}</td>
        </tr>
      </tbody>
      <tbody>
        {GRADES.map(({ grade, label }) => (
          <tr key={grade}>
            <th scope="row">{label}</th>
            <td>{players.w.gradeCounts[grade] ?? 0}</td>
            <td>
              <GradeIcon grade={grade} />
            </td>
            <td>{players.b.gradeCounts[grade] ?? 0}</td>
          </tr>
        ))}
      </tbody>
      <tbody>
        {PHASES.map((phase) => (
          <tr key={phase}>
            <th scope="row" className="phase">
              {phase}
            </th>
            <td>{formatAccuracy(players.w.phaseAccuracy[phase])}</td>
            <td />
            <td>{formatAccuracy(players.b.phaseAccuracy[phase])}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function formatAccuracy(accuracy?: number): string {
  return accuracy === undefined ? '-' : accuracy.toFixed(1)
}
