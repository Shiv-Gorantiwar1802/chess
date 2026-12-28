import { useState } from 'react'
import { loadMonthGames, loadMonthUrls, type ChesscomGame } from './chesscomGames.ts'

const USERNAME_STORAGE_KEY = 'chesscomUsername'
// Some months only have a game or two, so keep going until there's a full list.
const MIN_GAMES_PER_LOAD = 20

type LoadedGames = {
  username: string
  games: ChesscomGame[]
  // The older months that haven't been loaded yet, with the newest one first.
  remainingMonthUrls: string[]
}

export function useChesscomGames() {
  const [loaded, setLoaded] = useState<LoadedGames | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [savedUsername] = useState(readSavedUsername)

  async function searchPlayer(username: string) {
    await runLoad(async () => {
      setLoaded(null)
      const monthUrls = await loadMonthUrls(username)
      setLoaded(await loadMoreMonths({ username, games: [], remainingMonthUrls: monthUrls }))
      saveUsername(username)
    })
  }

  async function loadOlderGames() {
    if (!loaded) return
    await runLoad(async () => setLoaded(await loadMoreMonths(loaded)))
  }

  async function runLoad(load: () => Promise<void>) {
    setIsLoading(true)
    setErrorMessage('')
    try {
      await load()
    } catch (error) {
      setErrorMessage((error as Error).message)
    }
    setIsLoading(false)
  }

  return {
    savedUsername,
    loadedUsername: loaded?.username,
    games: loaded?.games ?? [],
    hasOlderGames: loaded !== null && loaded.remainingMonthUrls.length > 0,
    isLoading,
    errorMessage,
    searchPlayer,
    loadOlderGames,
  }
}

// One month at a time, because chess.com can block requests made in parallel.
async function loadMoreMonths(loaded: LoadedGames): Promise<LoadedGames> {
  const { username, remainingMonthUrls } = loaded
  const newGames: ChesscomGame[] = []
  let monthCount = 0

  while (newGames.length < MIN_GAMES_PER_LOAD && monthCount < remainingMonthUrls.length) {
    newGames.push(...(await loadMonthGames(remainingMonthUrls[monthCount], username)))
    monthCount++
  }

  return {
    username,
    games: [...loaded.games, ...newGames],
    remainingMonthUrls: remainingMonthUrls.slice(monthCount),
  }
}

// Reading or writing localStorage throws an error if the browser blocks it. The
// site works without it, you just have to type the name again.
function readSavedUsername(): string {
  try {
    return localStorage.getItem(USERNAME_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

function saveUsername(username: string) {
  try {
    localStorage.setItem(USERNAME_STORAGE_KEY, username)
  } catch {
    // Nothing to do.
  }
}
