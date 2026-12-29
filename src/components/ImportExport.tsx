import { useState, type SubmitEvent } from 'react'
import { Icon } from './Icon.tsx'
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
      <div>
        <textarea
          className="text-field"
          value={text}
          rows={1}
          placeholder="Paste a PGN or FEN"
          aria-label="PGN or FEN"
          spellCheck={false}
          onChange={(event) => {
            setText(event.target.value)
            setMessage('')
          }}
        />
        <button type="submit" className="button">
          Load
        </button>
      </div>
      <div>
        <button type="button" className="quiet-button" onClick={() => copy('PGN', getPgn())}>
          <Icon name="copy" size={16} />
          Copy PGN
        </button>
        <button type="button" className="quiet-button" onClick={() => copy('FEN', fen)}>
          <Icon name="copy" size={16} />
          Copy FEN
        </button>
        <p aria-live="polite">{message}</p>
      </div>
    </form>
  )
}
