import { parseInfoLine, type EngineLine } from './uci.ts'

// The full engine runs on several CPU cores, and browsers only allow that when
// the page is "cross-origin isolated" (see vite.config.ts). Inside an iframe on
// another site it usually isn't, so the small single-core engine is the backup.
const canUseFullEngine = globalThis.crossOriginIsolated
const ENGINE_FILE = canUseFullEngine ? 'stockfish-19.js' : 'stockfish-19-lite-single.js'

export const ENGINE_NAME = canUseFullEngine ? 'Stockfish 19' : 'Stockfish 19 Lite'

const MAX_THREAD_COUNT = 8

// Memory for positions the engine has already looked at, in MB.
const HASH_SIZE = canUseFullEngine ? 128 : 16

export type Search = {
  fen: string
  depth: number
  lineCount: number
  onLine: (line: EngineLine) => void
  // Runs when the search reaches its depth, but not if it gets stopped early.
  onDone?: () => void
}

// Runs Stockfish in a web worker, so the page doesn't freeze while it thinks.
export class StockfishEngine {
  private worker: Worker
  private currentSearch: Search | null = null
  private nextSearch: Search | null = null
  private isStopping = false

  private onReady: () => void

  constructor(onReady: () => void, onError: () => void) {
    this.onReady = onReady
    this.worker = new Worker(`${import.meta.env.BASE_URL}stockfish/${ENGINE_FILE}`)
    this.worker.onmessage = (event: MessageEvent<string>) =>
      this.handleMessage(event.data)
    this.worker.onerror = onError

    this.send('uci')
    if (canUseFullEngine) {
      // Leaves one core free so the page stays smooth.
      const threadCount = Math.min(navigator.hardwareConcurrency - 1, MAX_THREAD_COUNT)
      this.send(`setoption name Threads value ${Math.max(threadCount, 1)}`)
    }
    this.send(`setoption name Hash value ${HASH_SIZE}`)
    // It answers "readyok" once it's done loading.
    this.send('isready')
  }

  // Stockfish can only do one search at a time, and lines from the old one can
  // still arrive after we tell it to stop. So the new search waits until the
  // engine says "bestmove", which is always the last message of a search.
  analyze(search: Search) {
    this.nextSearch = search
    if (this.currentSearch) {
      this.stopCurrentSearch()
    } else {
      this.startNextSearch()
    }
  }

  stop() {
    this.nextSearch = null
    if (this.currentSearch) this.stopCurrentSearch()
  }

  close() {
    this.worker.terminate()
  }

  private stopCurrentSearch() {
    this.isStopping = true
    this.send('stop')
  }

  private startNextSearch() {
    this.currentSearch = this.nextSearch
    this.nextSearch = null
    if (!this.currentSearch) return

    const { fen, depth, lineCount } = this.currentSearch
    this.send(`setoption name MultiPV value ${lineCount}`)
    this.send(`position fen ${fen}`)
    this.send(`go depth ${depth}`)
  }

  private handleMessage(message: string) {
    if (message === 'readyok') {
      this.onReady()
      return
    }
    if (message.startsWith('bestmove')) {
      const onDone = this.isStopping ? undefined : this.currentSearch?.onDone
      this.isStopping = false
      this.startNextSearch()
      onDone?.()
      return
    }

    // Skip lines from a search that is about to be replaced or was stopped.
    if (!this.currentSearch || this.isStopping) return
    const isWhiteToMove = this.currentSearch.fen.split(' ')[1] === 'w'
    const line = parseInfoLine(message, isWhiteToMove)
    if (line) this.currentSearch.onLine(line)
  }

  private send(command: string) {
    this.worker.postMessage(command)
  }
}
