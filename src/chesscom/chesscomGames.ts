// Finished games from chess.com's public API. It needs no login or key.
// Docs: https://www.chess.com/news/view/published-data-api
const API_URL = 'https://api.chess.com/pub/player'

export type GameOutcome = 'won' | 'lost' | 'drew'

export type PlayerSummary = {
  username: string
  rating: number
}

// One game, from the point of view of the player that was searched for.
export type ChesscomGame = {
  url: string
  pgn: string
  playerColor: 'white' | 'black'
  player: PlayerSummary
  opponent: PlayerSummary
  outcome: GameOutcome
  // How it ended, like "by checkmate". Undefined if it's not one we have a name for.
  ending?: string
  // Like "blitz".
  timeClass: string
  // Like "3+2" or "10 min".
  timeControl: string
  endDate: Date
}

type ApiPlayer = {
  username: string
  rating: number
  // "win" for the winner. For the others it's how they lost or drew.
  result: string
}

type ApiGame = {
  url: string
  pgn?: string
  // "chess" for normal games, or the name of a variant like "chess960".
  rules: string
  time_class: string
  time_control: string
  // In seconds since 1970.
  end_time: number
  white: ApiPlayer
  black: ApiPlayer
}

const DRAW_ENDINGS: Record<string, string> = {
  agreed: 'by agreement',
  repetition: 'by repetition',
  stalemate: 'by stalemate',
  insufficient: 'not enough pieces to win',
  '50move': 'by the 50-move rule',
  timevsinsufficient: 'on time, not enough pieces to win',
}

const LOSS_ENDINGS: Record<string, string> = {
  checkmated: 'by checkmate',
  timeout: 'on time',
  resigned: 'by resignation',
  abandoned: 'by abandonment',
}

// The API splits a player's games by month. This gets the address of every month
// that has games, with the newest one first.
export async function loadMonthUrls(username: string): Promise<string[]> {
  const name = encodeURIComponent(username.toLowerCase())
  const { archives } = await fetchJson<{ archives: string[] }>(
    `${API_URL}/${name}/games/archives`,
  )
  return archives.reverse()
}

// The games of one month, with the newest one first. Variants are left out,
// because the board only knows the normal rules.
export async function loadMonthGames(
  monthUrl: string,
  username: string,
): Promise<ChesscomGame[]> {
  const { games } = await fetchJson<{ games: ApiGame[] }>(monthUrl)
  return games
    .filter((game) => game.rules === 'chess')
    .map((game) => readGame(game, username))
    .filter((game) => game !== undefined)
    .sort((a, b) => b.endDate.getTime() - a.endDate.getTime())
}

async function fetchJson<Data>(url: string): Promise<Data> {
  let response: Response
  try {
    response = await fetch(url)
  } catch {
    throw new Error("Couldn't reach chess.com. Check your connection.")
  }
  if (response.status === 404) throw new Error("chess.com doesn't have a player with that name.")
  if (response.status === 429) throw new Error('Too many requests. Try again in a minute.')
  if (!response.ok) throw new Error("chess.com isn't answering right now. Try again later.")
  return response.json()
}

function readGame(game: ApiGame, username: string): ChesscomGame | undefined {
  if (!game.pgn) return undefined

  const isWhite = game.white.username.toLowerCase() === username.toLowerCase()
  const player = isWhite ? game.white : game.black
  const opponent = isWhite ? game.black : game.white

  return {
    url: game.url,
    pgn: game.pgn,
    playerColor: isWhite ? 'white' : 'black',
    player: { username: player.username, rating: player.rating },
    opponent: { username: opponent.username, rating: opponent.rating },
    ...getOutcome(player.result, opponent.result),
    timeClass: game.time_class,
    timeControl: formatTimeControl(game.time_control),
    endDate: new Date(game.end_time * 1000),
  }
}

function getOutcome(
  playerResult: string,
  opponentResult: string,
): { outcome: GameOutcome; ending?: string } {
  // The loser's result is the one that says how the game ended.
  if (playerResult === 'win') return { outcome: 'won', ending: LOSS_ENDINGS[opponentResult] }
  if (playerResult in DRAW_ENDINGS) {
    return { outcome: 'drew', ending: DRAW_ENDINGS[playerResult] }
  }
  return { outcome: 'lost', ending: LOSS_ENDINGS[playerResult] }
}

// The API writes these as "180+2" (seconds, plus seconds added per move), "600",
// or "1/86400" (seconds per move, for daily games).
export function formatTimeControl(timeControl: string): string {
  if (timeControl.includes('/')) {
    const days = Number(timeControl.split('/')[1]) / 86400
    return days === 1 ? '1 day' : `${days} days`
  }

  const [startSeconds, addedSeconds] = timeControl.split('+').map(Number)
  if (startSeconds < 60) return addedSeconds ? `${startSeconds}s+${addedSeconds}` : `${startSeconds} sec`
  const minutes = startSeconds / 60
  return addedSeconds ? `${minutes}+${addedSeconds}` : `${minutes} min`
}
