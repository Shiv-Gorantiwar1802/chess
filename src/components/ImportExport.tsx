import { useState, type SubmitEvent } from 'react'
import './ImportExport.css'

type ImportExportProps = {
  fen: string
  getPgn: () => string
  // Throws an error with a readable message if the text can't be loaded.
  onLoad: (text: string) => void
}

export function ImportExport({ fen, getPgn, onLoad }: ImportExportProps) {
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')

  async function copy(name: string, value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setMessage(`${name} copied`)
    } catch {
      // Browsers can block this, like when the site is inside an iframe. Put it
      // in the box instead, so it can still be copied by hand.
      setText(value)
      setMessage(`Couldn't copy, so the ${name} is in the box`)
    }
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    try {
      onLoad(text)
      setText('')
      setMessage('Loaded')
    } catch (error) {
      setMessage((error as Error).message)
    }
  }

  return (
    <form className="import-export" onSubmit={handleSubmit}>
      <textarea
        value={text}
        rows={2}
        placeholder="Paste a PGN or FEN"
        aria-label="PGN or FEN"
        spellCheck={false}
        onChange={(event) => {
          setText(event.target.value)
          setMessage('')
        }}
      />
      <div>
        <button type="submit">Load</button>
        <button type="button" onClick={() => copy('PGN', getPgn())}>
          Copy PGN
        </button>
        <button type="button" onClick={() => copy('FEN', fen)}>
          Copy FEN
        </button>
      </div>
      <p aria-live="polite">{message}</p>
    </form>
  )
}
