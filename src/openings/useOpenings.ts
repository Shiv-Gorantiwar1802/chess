import { useEffect, useMemo, useState } from 'react'
import {
  loadNamedOpenings,
  loadOpeningMoves,
  type NamedOpening,
  type OpeningMove,
} from './openingsData.ts'
import { getPositionKey } from './positionKey.ts'

type LoadedMoves = {
  fen: string
  moves: OpeningMove[]
  hasFailed: boolean
}

export function useOpeningMoves(fen: string) {
  const [loaded, setLoaded] = useState<LoadedMoves | null>(null)

  useEffect(() => {
    // If the position changes before this is done, ignore the old answer.
    let isOutdated = false
    const save = (moves: OpeningMove[], hasFailed: boolean) => {
      if (!isOutdated) setLoaded({ fen, moves, hasFailed })
    }

    loadOpeningMoves(fen).then(
      (moves) => save(moves, false),
      () => save([], true),
    )
    return () => {
      isOutdated = true
    }
  }, [fen])

  const isLoading = loaded?.fen !== fen
  return {
    moves: isLoading ? [] : loaded.moves,
    hasFailed: !isLoading && loaded.hasFailed,
    isLoading,
  }
}

export function useNamedOpenings() {
  const [openings, setOpenings] = useState<NamedOpening[]>([])

  useEffect(() => {
    // Without the names the moves still work, so a failure can be ignored.
    loadNamedOpenings().then(setOpenings, () => {})
  }, [])

  const openingByPosition = useMemo(
    () => new Map(openings.map((opening) => [opening.positionKey, opening])),
    [openings],
  )

  return {
    openings,
    // Goes backwards from the current position until one of them has a name.
    findCurrentOpening: (fensSoFar: string[]) =>
      fensSoFar
        .map((fen) => openingByPosition.get(getPositionKey(fen)))
        .findLast((opening) => opening !== undefined),
  }
}
