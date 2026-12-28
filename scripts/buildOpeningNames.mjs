// Builds public/openings/names.json from the Lichess list of opening names.
// Run it with: node scripts/buildOpeningNames.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { Chess } from 'chess.js'
import { getPositionKey } from '../src/openings/positionKey.ts'

const SOURCE = 'https://raw.githubusercontent.com/lichess-org/chess-openings/master'

const openings = []
for (const volume of ['a', 'b', 'c', 'd', 'e']) {
  const response = await fetch(`${SOURCE}/${volume}.tsv`)
  if (!response.ok) throw new Error(`Couldn't download ${volume}.tsv`)
  const [, ...rows] = (await response.text()).trim().split('\n')

  for (const row of rows) {
    const [code, name, moves] = row.split('\t')
    const game = new Chess()
    game.loadPgn(moves)
    openings.push({ code, name, moves, positionKey: getPositionKey(game.fen()) })
  }
}

// Shortest names first, so searching "sicilian" shows the main opening first.
openings.sort((a, b) => a.name.length - b.name.length)

mkdirSync('public/openings', { recursive: true })
writeFileSync('public/openings/names.json', JSON.stringify(openings))
console.log(`Saved ${openings.length} openings`)
