// Copies the Stockfish files the site needs from node_modules into public.
// Runs on its own before "npm run dev" and "npm run build". The full engine is
// 95 MB, so this keeps it out of git.
import { copyFileSync, mkdirSync } from 'node:fs'

const PACKAGE_FOLDER = 'node_modules/stockfish'
const OUTPUT_FOLDER = 'public/stockfish'

const ENGINE_FILES = [
  'stockfish-19.js',
  'stockfish-19.wasm',
  'stockfish-19-lite-single.js',
  'stockfish-19-lite-single.wasm',
]

mkdirSync(OUTPUT_FOLDER, { recursive: true })
for (const fileName of ENGINE_FILES) {
  copyFileSync(`${PACKAGE_FOLDER}/bin/${fileName}`, `${OUTPUT_FOLDER}/${fileName}`)
}
// The GPL says the license has to come with the engine.
copyFileSync(`${PACKAGE_FOLDER}/Copying.txt`, `${OUTPUT_FOLDER}/LICENSE.txt`)
