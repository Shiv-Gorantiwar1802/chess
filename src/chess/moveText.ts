import type { Move } from 'chess.js'
import { START_ID, type MoveTree } from './moveTree.ts'

export type MoveTextPart =
  | { type: 'move'; nodeId: number; numberText: string; san: string; depth: number }
  // The parentheses around a side variation.
  | { type: 'open'; depth: number }
  | { type: 'close'; depth: number }

// Puts a tree of moves in the order they're written in a PGN, where a variation
// goes in parentheses after the move it replaces: 1. e4 e5 (1... c5 2. Nf3) 2. Nf3
// The move list and the copied PGN both use this.
export function getMoveTextParts(tree: MoveTree): MoveTextPart[] {
  const parts: MoveTextPart[] = []

  // Depth is 0 for the main line, 1 for a variation, 2 for one inside that.
  function writeMove(nodeId: number, depth: number, isAfterBreak: boolean) {
    const { move } = tree.nodes[nodeId]
    const numberText = getNumberText(move!, isAfterBreak)
    parts.push({ type: 'move', nodeId, numberText, san: move!.san, depth })
  }

  function writeLine(startId: number, depth: number, isAfterBreak: boolean) {
    let node = tree.nodes[startId]

    while (node.childIds.length > 0) {
      const [mainId, ...variationIds] = node.childIds
      writeMove(mainId, depth, isAfterBreak)

      for (const variationId of variationIds) {
        parts.push({ type: 'open', depth: depth + 1 })
        writeMove(variationId, depth + 1, true)
        writeLine(variationId, depth + 1, false)
        parts.push({ type: 'close', depth: depth + 1 })
      }

      isAfterBreak = variationIds.length > 0
      node = tree.nodes[mainId]
    }
  }

  writeLine(START_ID, 0, true)
  return parts
}

// White's moves always have a number. Black's only need one at the start of a
// line or after a variation, where it isn't clear anymore which move it is.
function getNumberText(move: Move, isAfterBreak: boolean): string {
  const moveNumber = move.before.split(' ')[5]
  if (move.color === 'w') return `${moveNumber}.`
  return isAfterBreak ? `${moveNumber}...` : ''
}
