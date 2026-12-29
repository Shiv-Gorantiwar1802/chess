import { useMemo, useState } from 'react'
import { Chess, DEFAULT_POSITION, type Move } from 'chess.js'
import { createPgn, parseGameText } from './gameText.ts'
import {
  addMove,
  createTree,
  deleteMove,
  getEndOfLine,
  getPath,
  isInSideVariation,
  promoteVariation,
  START_ID,
  type MoveNode,
  type MoveTree,
  type PlayedMove,
} from './moveTree.ts'

export type GameResult = '1-0' | '0-1' | '½-½'

const NEW_GAME = createTree(DEFAULT_POSITION)

// Keeps all the moves as the state, and replays them to get the position on the
// board. A Chess object changes in place, so React wouldn't notice if it was
// the state.
export function useChessGame() {
  const [tree, setTree] = useState<MoveTree>(NEW_GAME)
  // Goes up every time a different game gets loaded.
  const [gameId, setGameId] = useState(0)
  // The move that's on the board right now.
  const [currentId, setCurrentId] = useState(START_ID)

  const currentNode = tree.nodes[currentId]
  const path = useMemo(() => getPath(tree, currentId), [tree, currentId])
  const game = useMemo(() => replayPath(path), [path])
  const result = getResult(game)

  // chess.js still returns moves after some draws, so check for the end first.
  const legalMoves: Move[] = result ? [] : game.moves({ verbose: true })

  function playMoveFrom(nodeId: number, move: PlayedMove | string) {
    const added = addMove(tree, nodeId, move)
    setTree(added.tree)
    setCurrentId(added.nodeId)
  }

  function loadTree(newTree: MoveTree) {
    setGameId(gameId + 1)
    setTree(newTree)
    setCurrentId(getEndOfLine(newTree, START_ID))
  }

  // Adds a line to the game without losing the moves that are already there.
  function openLine(pgn: string) {
    const lineTree = parseGameText(pgn)
    if (lineTree.nodes[START_ID].fen !== tree.nodes[START_ID].fen) {
      loadTree(lineTree)
      return
    }

    let added = { tree, nodeId: START_ID }
    for (const { move } of getPath(lineTree, getEndOfLine(lineTree, START_ID))) {
      if (move) added = addMove(added.tree, added.nodeId, move.san)
    }
    setTree(added.tree)
    setCurrentId(added.nodeId)
  }

  function deleteCurrentMove() {
    setTree(deleteMove(tree, currentId))
    setCurrentId(currentNode.parentId ?? START_ID)
  }

  return {
    fen: game.fen(),
    // Every position from the start of the game to the one on the board.
    fensSoFar: path.map((node) => node.fen),
    gameId,
    tree,
    currentId,
    isAtStart: currentId === START_ID,
    isAtEnd: currentNode.childIds.length === 0,
    isInSideVariation: isInSideVariation(tree, currentId),
    legalMoves,
    lastMove: currentNode.move ?? undefined,
    checkedKingSquare: game.inCheck()
      ? game.findPiece({ type: 'k', color: game.turn() })[0]
      : undefined,
    result,
    sideToMove: game.turn(),
    statusText: getStatusText(game),
    playMove: (move: PlayedMove | string) => playMoveFrom(currentId, move),
    playMoveFrom,
    // The moves of the game itself, without the side variations.
    getMainLine: () => getPath(tree, getEndOfLine(tree, START_ID)),
    goToMove: setCurrentId,
    goToStart: () => setCurrentId(START_ID),
    goBack: () => setCurrentId(currentNode.parentId ?? START_ID),
    goForward: () => setCurrentId(currentNode.childIds[0] ?? currentId),
    goToEnd: () => setCurrentId(getEndOfLine(tree, currentId)),
    promoteCurrentVariation: () => setTree(promoteVariation(tree, currentId)),
    deleteCurrentMove,
    startNewGame: () => loadTree(NEW_GAME),
    // Throws an error with a readable message if the text isn't a PGN or FEN.
    loadText: (text: string) => loadTree(parseGameText(text)),
    openLine,
    getPgn: () => createPgn(tree),
  }
}

// Replaying every move, and not just loading the last position, is what makes
// the draw by repetition work.
function replayPath(path: MoveNode[]): Chess {
  const [start, ...laterNodes] = path
  const game = new Chess(start.fen)
  laterNodes.forEach(({ move }) => game.move(move!.san))
  return game
}

function getResult(game: Chess): GameResult | undefined {
  if (!game.isGameOver()) return undefined
  if (!game.isCheckmate()) return '½-½'
  // The side to move is the one that got checkmated.
  return game.turn() === 'w' ? '0-1' : '1-0'
}

function getStatusText(game: Chess): string {
  const sideToMove = game.turn() === 'w' ? 'White' : 'Black'
  const otherSide = game.turn() === 'w' ? 'Black' : 'White'

  if (game.isCheckmate()) return `Checkmate, ${otherSide} wins`
  if (game.isStalemate()) return 'Draw by stalemate'
  if (game.isThreefoldRepetition()) return 'Draw by repetition'
  if (game.isInsufficientMaterial()) return 'Draw, not enough pieces to checkmate'
  if (game.isDrawByFiftyMoves()) return 'Draw by the 50-move rule'
  if (game.inCheck()) return `${sideToMove} to move, in check`
  return `${sideToMove} to move`
}
