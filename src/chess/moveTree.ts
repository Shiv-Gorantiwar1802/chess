import { Chess, type Move, type PieceSymbol, type Square } from 'chess.js'

// Just enough of a move to play it.
export type PlayedMove = {
  from: Square
  to: Square
  promotion?: PieceSymbol
}

export type MoveNode = {
  // The node's place in the tree's list of nodes.
  id: number
  // The starting position is the only node without a parent and a move.
  parentId: number | null
  move: Move | null
  // The position after the move.
  fen: string
  // The moves played from here. The first one is the main line, and the others
  // are side variations.
  childIds: number[]
}

// A game with side variations is a tree: every position can have more than one
// next move. None of these functions change the tree they get. They return a
// new one, so React notices the difference.
export type MoveTree = {
  nodes: MoveNode[]
  // The info at the top of a PGN, like the player names and the date.
  headers: Record<string, string>
}

export const START_ID = 0

export function createTree(startFen: string, headers: Record<string, string> = {}): MoveTree {
  const start: MoveNode = {
    id: START_ID,
    parentId: null,
    move: null,
    fen: startFen,
    childIds: [],
  }
  return { nodes: [start], headers }
}

// Adds a move after the given node, and also returns the id of the new node. If
// that move is already there, it returns the existing one. The move can also be
// text, like "Nf3". Throws an error if the move isn't legal.
export function addMove(
  tree: MoveTree,
  parentId: number,
  playedMove: PlayedMove | string,
): { tree: MoveTree; nodeId: number } {
  const parent = tree.nodes[parentId]
  const move = new Chess(parent.fen).move(playedMove)

  const existingId = parent.childIds.find((id) => tree.nodes[id].fen === move.after)
  if (existingId !== undefined) return { tree, nodeId: existingId }

  const nodeId = tree.nodes.length
  const newNode: MoveNode = { id: nodeId, parentId, move, fen: move.after, childIds: [] }
  const treeWithNode = { ...tree, nodes: [...tree.nodes, newNode] }
  return {
    tree: setChildren(treeWithNode, parentId, [...parent.childIds, nodeId]),
    nodeId,
  }
}

// Every node from the starting position to the given one.
export function getPath(tree: MoveTree, nodeId: number): MoveNode[] {
  const path: MoveNode[] = []
  let node: MoveNode | null = tree.nodes[nodeId]
  while (node) {
    path.unshift(node)
    node = node.parentId === null ? null : tree.nodes[node.parentId]
  }
  return path
}

// The last node you get to by always following the first move.
export function getEndOfLine(tree: MoveTree, nodeId: number): number {
  let node = tree.nodes[nodeId]
  while (node.childIds.length > 0) node = tree.nodes[node.childIds[0]]
  return node.id
}

export function isInSideVariation(tree: MoveTree, nodeId: number): boolean {
  return findVariationStart(tree, nodeId) !== undefined
}

// Swaps the variation that the node is in with the line it branches off from.
export function promoteVariation(tree: MoveTree, nodeId: number): MoveTree {
  const variationStart = findVariationStart(tree, nodeId)
  if (!variationStart) return tree

  const { id, parentId } = variationStart
  const siblingIds = tree.nodes[parentId!].childIds.filter((childId) => childId !== id)
  return setChildren(tree, parentId!, [id, ...siblingIds])
}

// Removes a move and everything after it. The nodes stay in the list, because
// the ids depend on their place in it, but nothing leads to them anymore.
export function deleteMove(tree: MoveTree, nodeId: number): MoveTree {
  const { parentId } = tree.nodes[nodeId]
  if (parentId === null) return tree
  const siblingIds = tree.nodes[parentId].childIds.filter((id) => id !== nodeId)
  return setChildren(tree, parentId, siblingIds)
}

// The closest move, going backwards, that isn't the main move of its position.
function findVariationStart(tree: MoveTree, nodeId: number): MoveNode | undefined {
  return getPath(tree, nodeId).findLast(
    ({ id, parentId }) => parentId !== null && tree.nodes[parentId].childIds[0] !== id,
  )
}

function setChildren(tree: MoveTree, nodeId: number, childIds: number[]): MoveTree {
  const nodes = tree.nodes.map((node) => (node.id === nodeId ? { ...node, childIds } : node))
  return { ...tree, nodes }
}
