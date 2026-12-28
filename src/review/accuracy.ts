// chess.com doesn't publish its accuracy formula. This one was fitted to the
// scores it gave 130 real games from 2026, and it's off by about 3 points on
// average in games that were left out of the fit.

// How good one move was, from the winning chance it lost. The best move gets
// 100, and a really bad one goes below 0, so one blunder costs a lot.
export function getMoveAccuracy(loss: number, isBestMove: boolean): number {
  if (isBestMove) return 100
  return 265 * Math.exp(-3.6 * loss) - 159
}

export function getAverageAccuracy(moveAccuracies: number[]): number | undefined {
  if (moveAccuracies.length === 0) return undefined
  const total = moveAccuracies.reduce((sum, accuracy) => sum + accuracy, 0)
  return Math.min(100, Math.max(0, total / moveAccuracies.length))
}

// The accuracy a player with this rating usually gets. It barely goes up: from
// 32,000 Lichess games it's less than 1 point for every 100 rating points.
function getUsualAccuracy(rating: number): number {
  return 75.3 + 0.0079 * (rating - 1100)
}

const RATING_PER_ACCURACY_POINT = 16
const MAX_RATING = 3200
const MIN_RATING = 100

// What the player's rating looks like from this game alone. One game says very
// little about a rating, so it starts from the real one and moves up or down
// depending on how much better or worse than usual they played.
export function estimateRating(accuracy: number, realRating: number): number {
  const difference = accuracy - getUsualAccuracy(realRating)
  const estimate = realRating + RATING_PER_ACCURACY_POINT * difference
  const rounded = Math.round(estimate / 50) * 50
  return Math.min(MAX_RATING, Math.max(MIN_RATING, rounded))
}
