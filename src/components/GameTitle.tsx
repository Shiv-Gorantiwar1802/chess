type GameTitleProps = {
  // The info at the top of the PGN.
  headers: Record<string, string>
}

// Who played the game, like "Carlsen (2850) vs Nakamura (2800), 1-0". Shows
// nothing if it isn't a game with names.
export function GameTitle({ headers }: GameTitleProps) {
  const white = getPlayerText(headers.White, headers.WhiteElo)
  const black = getPlayerText(headers.Black, headers.BlackElo)
  if (!white || !black) return null

  const hasResult = headers.Result && headers.Result !== '*'
  return (
    <h2 className="game-title">
      {white} vs {black}
      {hasResult && `, ${headers.Result}`}
    </h2>
  )
}

// PGNs use a question mark for anything that isn't known.
function getPlayerText(name?: string, rating?: string): string | undefined {
  if (!name || name === '?') return undefined
  return rating && rating !== '?' ? `${name} (${rating})` : name
}
