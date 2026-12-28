import { getOpeningsFileIndex, getPositionKey } from './positionKey.ts'

const DATA_URL = `${import.meta.env.BASE_URL}openings`

export type OpeningMove = {
  // Like "Nf3", but without the + or # for check and checkmate.
  san: string
  whiteWins: number
  draws: number
  blackWins: number
  gameCount: number
}

export type NamedOpening = {
  // The ECO code, like "B90". It's how chess books number openings.
  code: string
  name: string
  moves: string
  positionKey: string
}

type OpeningsFile = Record<string, [string, number, number, number][]>

// Keeps every download, so going back to a position doesn't load it again.
const downloads = new Map<string, Promise<unknown>>()

function downloadJson<Data>(url: string): Promise<Data> {
  let download = downloads.get(url)
  if (!download) {
    download = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`Couldn't load ${url}`)
      return response.json()
    })
    // Forget a failed one, so it gets another try next time.
    download.catch(() => downloads.delete(url))
    downloads.set(url, download)
  }
  return download as Promise<Data>
}

// The moves played in this position, with the most popular one first.
export async function loadOpeningMoves(fen: string): Promise<OpeningMove[]> {
  const positionKey = getPositionKey(fen)
  const fileIndex = getOpeningsFileIndex(positionKey)
  const file = await downloadJson<OpeningsFile>(`${DATA_URL}/positions/${fileIndex}.json`)

  return (file[positionKey] ?? []).map(([san, whiteWins, draws, blackWins]) => ({
    san,
    whiteWins,
    draws,
    blackWins,
    gameCount: whiteWins + draws + blackWins,
  }))
}

export function loadNamedOpenings(): Promise<NamedOpening[]> {
  return downloadJson(`${DATA_URL}/names.json`)
}
