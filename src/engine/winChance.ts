import type { Score } from './uci.ts'

// How likely White is to win, from 0 to 1. This is the curve Lichess uses to
// turn a score into winning chances. Going from 0 to +2 matters a lot more than
// going from +8 to +10, so it changes less as the score gets bigger.
export function getWhiteWinChance(score: Score): number {
  if (score.type === 'mate') return score.value > 0 ? 1 : 0
  return 1 / (1 + Math.exp(-0.00368208 * score.value))
}
