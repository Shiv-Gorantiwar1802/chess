import { Chess, type Color, type Move } from 'chess.js'
import type { MoveNode } from '../chess/moveTree.ts'
import type { StockfishEngine } from '../engine/StockfishEngine.ts'
import type { EngineLine, Score } from '../engine/uci.ts'
import { getWhiteWinChance } from '../engine/winChance.ts'
import { loadNamedOpenings, loadOpeningMoves } from '../openings/openingsData.ts'
import { getPositionKey } from '../openings/positionKey.ts'
import { estimateRating, getAverageAccuracy, getMoveAccuracy } from './accuracy.ts'
import { describeBestMove, explainMove, readMove } from './explainMove.ts'
import { getLoss, gradeMove, type MoveFacts } from './gradeMove.ts'
import type { Grade } from './grades.ts'
import { getPhase, PHASES, type Phase } from './phases.ts'

// Deep enough to catch what matters, and still quick for a whole game. The
// accuracy formula was also fitted at this depth.
const REVIEW_DEPTH = 12
// The second line is there to see if the best move was the only good one.
const REVIEW_LINE_COUNT = 2

export type ReviewedMove = {
  nodeId: number
  move: Move
  grade: Grade
  explanation: string
  // Always from White's side.
  scoreAfter: Score
  bestMove: Move
  // What the best move does.
  bestMoveText: string
  // The best move, and the second best if it's about as good.
  goodMoves: Move[]
  // How much more winning chance the best move has than the second best, from 0
  // to 1. A big lead means it was the only good move.
  bestMoveLead: number
  accuracy: number
  phase: Phase
}

export type PlayerReview = {
  accuracy?: number
  // Undefined if the PGN doesn't have the player's rating.
  estimatedRating?: number
  gradeCounts: Partial<Record<Grade, number>>
  phaseAccuracy: Partial<Record<Phase, number>>
}

export type GameReview = {
  moves: ReviewedMove[]
  players: Record<Color, PlayerReview>
}

type Position = { lines: EngineLine[]; score: Score }

// Goes through every position with the engine and then grades the moves. The
// path is the main line of the game, from the starting position to the end.
export async function reviewGame(
  path: MoveNode[],
  headers: Record<string, string>,
  engine: StockfishEngine,
  onProgress: (checkedCount: number) => void,
): Promise<GameReview> {
  const bookMovesPromise = findBookMoves(path)

  const positions: Position[] = []
  for (const node of path) {
    positions.push(await checkPosition(node.fen, engine))
    onProgress(positions.length)
  }

  const moves = gradeMoves(path, positions, await bookMovesPromise)
  return {
    moves,
    players: {
      w: summarizePlayer(moves, 'w', headers.WhiteElo),
      b: summarizePlayer(moves, 'b', headers.BlackElo),
    },
  }
}

async function checkPosition(fen: string, engine: StockfishEngine): Promise<Position> {
  const game = new Chess(fen)
  if (game.isCheckmate()) {
    // The side to move is the one that lost.
    return { lines: [], score: { type: 'mate', value: game.turn() === 'w' ? -1 : 1 } }
  }
  if (game.isGameOver()) return { lines: [], score: { type: 'centipawns', value: 0 } }

  const lines: EngineLine[] = []
  await new Promise<void>((resolve) => {
    engine.analyze({
      fen,
      depth: REVIEW_DEPTH,
      lineCount: REVIEW_LINE_COUNT,
      // Deeper lines replace the ones that came before them.
      onLine: (line) => (lines[line.rank - 1] = line),
      onDone: resolve,
    })
  })
  return { lines, score: lines[0].score }
}

function gradeMoves(
  path: MoveNode[],
  positions: Position[],
  bookMoves: BookMoves,
): ReviewedMove[] {
  const reviewedMoves: ReviewedMove[] = []
  let opponentLoss = 0

  for (let index = 1; index < path.length; index++) {
    const move = path[index].move!
    const previousMove = path[index - 1].move ?? undefined
    const before = positions[index - 1]
    const after = positions[index]
    const getChance = (score: Score) =>
      move.color === 'w' ? getWhiteWinChance(score) : 1 - getWhiteWinChance(score)

    const lineMoves = before.lines.map((line) => readMove(move.before, line.uciMoves[0]))
    const lineChances = before.lines.map((line) => getChance(line.score))

    const facts: MoveFacts = {
      move,
      previousMove,
      isBook: index <= bookMoves.count,
      isBestMove: lineMoves[0].san === move.san,
      legalMoveCount: new Chess(move.before).moves().length,
      chanceBefore: lineChances[0],
      chanceAfter: getChance(after.score),
      secondBestChance: lineChances[1],
      opponentLoss,
    }
    const loss = getLoss(facts)
    const grade = gradeMove(facts)

    reviewedMoves.push({
      nodeId: path[index].id,
      move,
      grade,
      explanation: explainMove({
        ...facts,
        grade,
        openingName: bookMoves.names[index - 1],
        linesBefore: before.lines,
        lineAfter: after.lines[0],
      }),
      scoreAfter: after.score,
      bestMove: lineMoves[0],
      bestMoveText: describeBestMove(move.before, before.lines[0], previousMove),
      goodMoves: lineMoves.filter((_, line) => lineChances[0] - lineChances[line] <= 0.02),
      bestMoveLead: lineChances[0] - (lineChances[1] ?? 0),
      accuracy: getMoveAccuracy(loss, facts.isBestMove),
      phase: getPhase(move.before),
    })
    opponentLoss = loss
  }
  return reviewedMoves
}

function summarizePlayer(
  allMoves: ReviewedMove[],
  color: Color,
  ratingText?: string,
): PlayerReview {
  const moves = allMoves.filter(({ move }) => move.color === color)
  const accuracy = getAverageAccuracy(moves.map((move) => move.accuracy))
  const realRating = Number(ratingText)

  const gradeCounts: PlayerReview['gradeCounts'] = {}
  for (const { grade } of moves) gradeCounts[grade] = (gradeCounts[grade] ?? 0) + 1

  const phaseAccuracy: PlayerReview['phaseAccuracy'] = {}
  for (const phase of PHASES) {
    const phaseMoves = moves.filter((move) => move.phase === phase)
    phaseAccuracy[phase] = getAverageAccuracy(phaseMoves.map((move) => move.accuracy))
  }

  return {
    accuracy,
    estimatedRating:
      accuracy !== undefined && realRating > 0
        ? estimateRating(accuracy, realRating)
        : undefined,
    gradeCounts,
    phaseAccuracy,
  }
}

type BookMoves = {
  // How many moves from the start of the game are known opening moves.
  count: number
  // The name of the opening after each of them.
  names: (string | undefined)[]
}

// A move is a book move if it's in the openings database.
async function findBookMoves(path: MoveNode[]): Promise<BookMoves> {
  const names: BookMoves['names'] = []
  try {
    const openings = await loadNamedOpenings()
    const nameByPosition = new Map(
      openings.map(({ positionKey, name }) => [positionKey, name]),
    )
    for (const { move } of path.slice(1)) {
      const knownMoves = await loadOpeningMoves(move!.before)
      // The database leaves out the + for check.
      const san = move!.san.replace(/[+#]$/, '')
      if (!knownMoves.some((knownMove) => knownMove.san === san)) break
      // Not every position has its own name, so keep the last one.
      names.push(nameByPosition.get(getPositionKey(move!.after)) ?? names.at(-1))
    }
  } catch {
    // The review still works without the openings.
  }
  return { count: names.length, names }
}
