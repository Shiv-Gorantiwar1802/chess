import { useEffect, useRef, useState } from 'react'
import { StockfishEngine } from './StockfishEngine.ts'
import type { EngineLine } from './uci.ts'

type EngineAnalysis = {
  fen: string
  lines: EngineLine[]
}

export type EngineStatus = 'loading' | 'ready' | 'failed'

export type EngineSettings = {
  depth: number
  lineCount: number
}

// Analyzes the position again every time it or the settings change. Pass
// isEnabled as false to stop the engine, like when the game is over.
export function useEngineAnalysis(
  fen: string,
  { depth, lineCount }: EngineSettings,
  isEnabled: boolean,
) {
  const engineRef = useRef<StockfishEngine | null>(null)
  const [analysis, setAnalysis] = useState<EngineAnalysis>({ fen, lines: [] })
  const [engineStatus, setEngineStatus] = useState<EngineStatus>('loading')

  // This effect has to stay above the next one, which needs the engine.
  useEffect(() => {
    const engine = new StockfishEngine(
      () => setEngineStatus('ready'),
      () => setEngineStatus('failed'),
    )
    engineRef.current = engine
    return () => engine.close()
  }, [])

  useEffect(() => {
    const engine = engineRef.current
    if (!engine || !isEnabled) return

    engine.analyze({
      fen,
      depth,
      lineCount,
      onLine: (newLine) =>
        setAnalysis((previous) => {
          // Start from an empty list if the old lines are for another position.
          const lines = previous.fen === fen ? [...previous.lines] : []
          lines[newLine.rank - 1] = newLine
          return { fen, lines }
        }),
    })
    return () => engine.stop()
  }, [fen, depth, lineCount, isEnabled])

  const isCurrent = analysis.fen === fen
  return {
    // The slice hides leftover lines right after lineCount is turned down.
    lines: isCurrent ? analysis.lines.slice(0, lineCount) : [],
    // Keeps the last score until the new one is in, so the bar doesn't jump
    // back to the middle after every move.
    latestScore: analysis.lines[0]?.score,
    engineStatus,
  }
}
