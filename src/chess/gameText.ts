import { Chess, DEFAULT_POSITION, type Color } from 'chess.js'
import { getMoveTextParts } from './moveText.ts'
import { addMove, createTree, START_ID, type MoveTree } from './moveTree.ts'

// Reads a FEN (one position) or a PGN (a whole game) and figures out which one
// it is. A FEN always starts with 8 ranks separated by slashes.
export function parseGameText(text: string): MoveTree {
  const trimmedText = text.trim()
  if (!trimmedText) throw new Error('Paste a PGN or FEN first.')

  const isFen = /^([1-8pnbrqk]+\/){7}[1-8pnbrqk]+(\s|$)/i.test(trimmedText)
  return isFen ? parseFen(trimmedText) : parsePgn(trimmedText)
}

function parseFen(text: string): MoveTree {
  // People often copy just the first parts, so fill in the rest.
  const defaultFields = ['', 'w', '-', '-', '0', '1']
  const fields = text.split(/\s+/)
  const fen = defaultFields.map((field, index) => fields[index] ?? field).join(' ')

  let game: Chess
  try {
    game = new Chess(fen)
  } catch {
    throw new Error("That FEN isn't valid.")
  }
  if (!isPossiblePosition(game)) {
    throw new Error("That position can't happen in a real game.")
  }
  return createTree(game.fen())
}

function parsePgn(text: string): MoveTree {
  // chess.js reads the headers, but it skips the side variations. So the moves
  // are read separately.
  const game = new Chess()
  let tree: MoveTree
  try {
    game.loadPgn(text)
    const headers = game.getHeaders()
    const startTree = createTree(headers.FEN ?? DEFAULT_POSITION, headers)
    tree = addMoveText(startTree, text.replace(/^\s*\[.*\]\s*$/gm, ''))
  } catch {
    throw new Error("Couldn't read that as a PGN or FEN.")
  }

  if (tree.nodes.length === 1 && !tree.headers.FEN) {
    throw new Error("Couldn't find any moves in that PGN.")
  }
  return tree
}

function addMoveText(startTree: MoveTree, moveText: string): MoveTree {
  let tree = startTree
  let currentId = START_ID
  // Where to continue after each variation that is still open.
  const returnIds: number[] = []

  // Comments are in {braces} or go from a semicolon to the end of the line.
  const textWithoutComments = moveText.replace(/\{[^}]*\}|;.*$/gm, ' ')

  for (const word of textWithoutComments.match(/[()]|[^\s()]+/g) ?? []) {
    if (word === '(') {
      // A variation replaces the last move, so it starts one move back.
      returnIds.push(currentId)
      currentId = tree.nodes[currentId].parentId!
    } else if (word === ')') {
      currentId = returnIds.pop()!
    } else {
      // Takes off the move number in front and marks like "!?" at the end.
      const san = word.replace(/^\d+\.+/, '').replace(/[!?]+$/, '')
      const isMove = /^[a-hKQRBNO]/.test(san)
      if (isMove) ({ tree, nodeId: currentId } = addMove(tree, currentId, san))
    }
  }
  return tree
}

export function createPgn(tree: MoveTree): string {
  const game = new Chess(tree.nodes[START_ID].fen)
  // chess.js adds the headers that every PGN has to have.
  Object.entries(tree.headers).forEach(([name, value]) => game.setHeader(name, value))
  const headerText = Object.entries(game.getHeaders())
    .map(([name, value]) => `[${name} "${value}"]`)
    .join('\n')

  const moveText = getMoveTextParts(tree)
    .map((part) => {
      if (part.type === 'open') return '('
      if (part.type === 'close') return ')'
      return part.numberText ? `${part.numberText} ${part.san}` : part.san
    })
    .join(' ')
    .replaceAll('( ', '(')
    .replaceAll(' )', ')')

  // A PGN always ends with the result, and * means there isn't one.
  const result = tree.headers.Result ?? '*'
  return `${headerText}\n\n${moveText} ${result}`.trim()
}

// chess.js lets some impossible positions through, and those can crash the engine.
function isPossiblePosition(game: Chess): boolean {
  const pieces = game.board().flat()
  const countPieces = (color: Color) =>
    pieces.filter((piece) => piece?.color === color).length

  // If it's your turn, the other king can't already be in check.
  const waitingColor = game.turn() === 'w' ? 'b' : 'w'
  const [waitingKing] = game.findPiece({ type: 'k', color: waitingColor })

  return (
    countPieces('w') <= 16 &&
    countPieces('b') <= 16 &&
    !game.isAttacked(waitingKing, game.turn())
  )
}
