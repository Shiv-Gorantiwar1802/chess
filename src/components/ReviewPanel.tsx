import { useState } from 'react'
import type { Color } from 'chess.js'
import { START_ID, type MoveTree } from '../chess/moveTree.ts'
import { isKeyGrade } from '../review/grades.ts'
import type { GameReview, ReviewedMove } from '../review/reviewGame.ts'
import type { ReviewState } from '../review/useGameReview.ts'
import { EvaluationGraph } from './EvaluationGraph.tsx'
import { Icon } from './Icon.tsx'
import { MoveComment } from './MoveComment.tsx'
import { ReviewReport } from './ReviewReport.tsx'
import './ReviewPanel.css'

// When you're trying to find a better move than the one in the game.
export type Retry = {
  move: ReviewedMove
  // The last wrong answer, like "Nf3".
  wrongMove?: string
}

type ReviewPanelProps = {
  state: ReviewState
  tree: MoveTree
  currentId: number
  retry: Retry | null
  onStart: () => void
  onCancel: () => void
  onSelect: (nodeId: number) => void
  onShowBest: (move: ReviewedMove) => void
  onRetry: (move: ReviewedMove) => void
}

export function ReviewPanel(props: ReviewPanelProps) {
  const { state, tree, onStart, onCancel } = props
  const hasMoves = tree.nodes[START_ID].childIds.length > 0

  if (state.status === 'done') return <FinishedReview {...props} review={state.review} />

  if (state.status === 'running') {
    const { checkedCount, totalCount } = state
    return (
      <section className="review-panel review-intro" aria-label="Game review">
        <p>
          {checkedCount === 0
            ? 'Starting the engine...'
            : `Checking position ${checkedCount} of ${totalCount}`}
        </p>
        <progress value={checkedCount} max={totalCount} aria-label="Review progress" />
        <div className="review-actions">
          <button type="button" className="button" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="review-panel review-intro" aria-label="Game review">
      <Icon name="review" size={44} />
      <p>
        {hasMoves
          ? 'Grades every move, scores both players, and shows where the game was decided.'
          : 'Play or load a game first, and then you can review it here.'}
      </p>
      {state.status === 'failed' && <p>Something went wrong. Try it again.</p>}
      <div className="review-actions">
        <button type="button" className="button primary" disabled={!hasMoves} onClick={onStart}>
          Review this game
        </button>
      </div>
    </section>
  )
}

type FinishedReviewProps = ReviewPanelProps & { review: GameReview }

function FinishedReview({
  review,
  tree,
  currentId,
  retry,
  onSelect,
  onShowBest,
  onRetry,
}: FinishedReviewProps) {
  const [keyMovesFor, setKeyMovesFor] = useState<Color | 'both'>('both')

  const currentIndex = findReviewedIndex(review, tree, currentId)
  const currentMove = review.moves[currentIndex]
  const isOnReviewedMove = currentMove?.nodeId === currentId

  const lastBookMove = review.moves.findLast((move) => move.grade === 'book')
  const keyMoves = review.moves.filter(
    (move) =>
      move === lastBookMove ||
      (isKeyGrade(move.grade) && (keyMovesFor === 'both' || move.move.color === keyMovesFor)),
  )
  const nextKeyMove = keyMoves.find((move) => review.moves.indexOf(move) > currentIndex)
  const previousKeyMove = keyMoves.findLast((move) => review.moves.indexOf(move) < currentIndex)

  function renderContent() {
    if (retry) {
      const player = retry.move.move.color === 'w' ? 'White' : 'Black'
      return (
        <div className="move-comment">
          <h3>Find a better move for {player}</h3>
          <p aria-live="polite">
            {retry.wrongMove
              ? `${retry.wrongMove} isn't it. Try something else.`
              : `The game went ${retry.move.move.san}. Play your move on the board.`}
          </p>
          <div className="review-actions">
            <button type="button" className="button" onClick={() => onShowBest(retry.move)}>
              Show the answer
            </button>
            <button type="button" className="button" onClick={() => onSelect(retry.move.nodeId)}>
              Back to the game
            </button>
          </div>
        </div>
      )
    }

    if (currentId === START_ID) return <ReviewReport review={review} headers={tree.headers} />

    if (isOnReviewedMove) {
      return (
        <MoveComment
          move={currentMove}
          onShowBest={() => onShowBest(currentMove)}
          onRetry={() => onRetry(currentMove)}
        />
      )
    }
    return (
      <div className="move-comment">
        <h3>{getSideLineTitle(tree, currentId, review)}</h3>
        <p>{getSideLineText(tree, currentId, review)}</p>
        <div className="review-actions">
          <button type="button" className="button" onClick={() => onSelect(currentMove?.nodeId ?? START_ID)}>
            Back to the game
          </button>
        </div>
      </div>
    )
  }

  return (
    <section className="review-panel" aria-label="Game review">
      <EvaluationGraph moves={review.moves} currentIndex={currentIndex} onSelect={onSelect} />

      {renderContent()}

      <div className="review-actions">
        {currentId !== START_ID && (
          <button type="button" className="button" onClick={() => onSelect(START_ID)}>
            Report
          </button>
        )}
        <button
          type="button"
          className="button"
          disabled={!previousKeyMove}
          onClick={() => onSelect(previousKeyMove!.nodeId)}
        >
          Previous
        </button>
        <button
          type="button"
          className="button primary"
          disabled={!nextKeyMove}
          onClick={() => onSelect(nextKeyMove!.nodeId)}
        >
          {currentId === START_ID ? 'Go through key moves' : 'Next key move'}
        </button>
      </div>
      <label className="key-moves-for">
        Key moves for
        <select
          value={keyMovesFor}
          onChange={(event) => setKeyMovesFor(event.target.value as Color | 'both')}
        >
          <option value="both">both players</option>
          <option value="w">White</option>
          <option value="b">Black</option>
        </select>
      </label>
    </section>
  )
}

// In a side line this is the move of the game that it replaces. It's -1 before
// the first move.
function findReviewedIndex(review: GameReview, tree: MoveTree, currentId: number): number {
  const getIndex = (nodeId: number) => review.moves.findIndex((move) => move.nodeId === nodeId)

  let node = tree.nodes[currentId]
  while (node.parentId !== null) {
    const index = getIndex(node.id)
    if (index !== -1) return index

    const parentIndex = getIndex(node.parentId)
    const isSideLineStart = parentIndex !== -1 || node.parentId === START_ID
    if (isSideLineStart) return Math.min(parentIndex + 1, review.moves.length - 1)
    node = tree.nodes[node.parentId]
  }
  return -1
}

// The move from the game that was played in the same position, if there is one.
function findReplacedMove(tree: MoveTree, nodeId: number, review: GameReview) {
  const { parentId } = tree.nodes[nodeId]
  return review.moves.find((move) => tree.nodes[move.nodeId].parentId === parentId)
}

function getSideLineTitle(tree: MoveTree, nodeId: number, review: GameReview): string {
  const replacedMove = findReplacedMove(tree, nodeId, review)
  const san = tree.nodes[nodeId].move!.san
  if (replacedMove?.bestMove.san === san) return `${san} is the best move here`
  if (replacedMove?.goodMoves.some((move) => move.san === san)) {
    return `${san} is just as good as ${replacedMove.bestMove.san}`
  }
  return 'Not in the game'
}

function getSideLineText(tree: MoveTree, nodeId: number, review: GameReview): string {
  const replacedMove = findReplacedMove(tree, nodeId, review)
  const san = tree.nodes[nodeId].move!.san
  if (replacedMove?.bestMove.san === san) return replacedMove.bestMoveText
  return 'The live engine above shows what it thinks of this position.'
}
