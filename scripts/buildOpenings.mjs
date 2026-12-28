// Builds the openings database in public/openings/positions from real tournament games.
// This only has to run again to add newer games.
//
// 1. Download the broadcast files from https://database.lichess.org/#broadcasts
// 2. zstd -dc lichess_db_broadcast_*.pgn.zst | node scripts/buildOpenings.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
import { Chess } from 'chess.js'
import { getOpeningsFileIndex, getPositionKey } from '../src/openings/positionKey.ts'

const MIN_RATING = 2000
const MAX_HALF_MOVES = 40
// A position needs this many games to be saved.
const MIN_GAMES = 5
const OUTPUT_FOLDER = 'public/openings/positions'

const MOVE_PATTERN = /^(O-O(-O)?|[KQRBN]?[a-h]?[1-8]?x?[a-h][1-8](=[QRBN])?)$/

const RESULT_INDEX = { '1-0': 0, '1/2-1/2': 1, '0-1': 2 }

const games = await readGames(process.stdin)
console.log(`${games.length} games between players rated ${MIN_RATING}+`)

const positions = countMoves(games)
savePositions(positions)

async function readGames(input) {
  const uniqueGames = new Map()
  let headers = {}

  for await (const line of createInterface({ input })) {
    const header = line.match(/^\[(\w+) "(.*)"\]$/)
    if (header) {
      headers[header[1]] = header[2]
    } else if (line) {
      if (isUsableGame(headers)) {
        const moves = readMoves(line)
        // Some games are in more than one broadcast, so only count them once.
        const id = [headers.White, headers.Black, ...moves].join(' ')
        uniqueGames.set(id, {
          moves,
          sortKey: moves.join(' '),
          resultIndex: RESULT_INDEX[headers.Result],
        })
      }
      headers = {}
    }
  }
  return [...uniqueGames.values()]
}

function isUsableGame(headers) {
  return (
    headers.Result in RESULT_INDEX &&
    Number(headers.WhiteElo) >= MIN_RATING &&
    Number(headers.BlackElo) >= MIN_RATING &&
    (headers.Variant ?? 'Standard') === 'Standard' &&
    !headers.FEN
  )
}

// Gets just the moves out of the PGN text, without the comments and numbers.
function readMoves(moveText) {
  const cutoff = moveText.indexOf(` ${MAX_HALF_MOVES / 2 + 1}. `)
  const words = (cutoff === -1 ? moveText : moveText.slice(0, cutoff))
    .replace(/\{[^}]*\}/g, ' ')
    .replace(/\d+\.+|[!?+#]|\$\d+/g, ' ')
    .trim()
    .split(/\s+/)

  // Stop at the first thing that isn't a move, which is usually the result.
  const endIndex = words.findIndex((word) => !MOVE_PATTERN.test(word))
  return words.slice(0, endIndex === -1 ? MAX_HALF_MOVES : Math.min(endIndex, MAX_HALF_MOVES))
}

// Counts how often each move was played in each position, and who won.
function countMoves(games) {
  // After sorting, games that start the same way are next to each other. So
  // every opening line is one range in the list, and splits into smaller ranges
  // with each move.
  games.sort((a, b) => (a.sortKey < b.sortKey ? -1 : 1))

  const positions = new Map()
  const board = new Chess()

  function visitRange(start, end, halfMoveCount) {
    if (end - start < 2 || halfMoveCount === MAX_HALF_MOVES) return

    // The same position can come from different move orders. Using the position
    // as the key adds them together.
    const key = getPositionKey(board.fen())
    if (!positions.has(key)) positions.set(key, new Map())
    const moveCounts = positions.get(key)

    let index = start
    while (index < end) {
      const move = games[index].moves[halfMoveCount]
      const counts = moveCounts.get(move) ?? [0, 0, 0]
      const rangeStart = index
      while (index < end && games[index].moves[halfMoveCount] === move) {
        counts[games[index].resultIndex]++
        index++
      }
      // Games that already ended here don't have a next move.
      if (!move) continue

      moveCounts.set(move, counts)
      if (index - rangeStart >= 2) {
        board.move(move)
        visitRange(rangeStart, index, halfMoveCount + 1)
        board.undo()
      }
    }
  }

  visitRange(0, games.length, 0)
  return positions
}

// Splits the positions over many small files, so the site only has to download
// the ones it needs.
function savePositions(positions) {
  const files = []
  let positionCount = 0

  for (const [key, moveCounts] of positions) {
    const moves = [...moveCounts]
      .map(([san, [whiteWins, draws, blackWins]]) => [san, whiteWins, draws, blackWins])
      .sort((a, b) => sumGames(b) - sumGames(a))
    const gameCount = moves.reduce((total, move) => total + sumGames(move), 0)
    if (gameCount < MIN_GAMES) continue

    const fileIndex = getOpeningsFileIndex(key)
    files[fileIndex] ??= {}
    files[fileIndex][key] = moves
    positionCount++
  }

  rmSync(OUTPUT_FOLDER, { recursive: true, force: true })
  mkdirSync(OUTPUT_FOLDER, { recursive: true })
  files.forEach((file, index) =>
    writeFileSync(`${OUTPUT_FOLDER}/${index}.json`, JSON.stringify(file)),
  )
  console.log(`Saved ${positionCount} positions in ${files.length} files`)
}

function sumGames([, whiteWins, draws, blackWins]) {
  return whiteWins + draws + blackWins
}
