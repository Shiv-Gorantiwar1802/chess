import { useEffect } from 'react'

type ShortcutHandlers = Record<string, () => void>

// Runs the handler for a key, like { ArrowLeft: goBack }.
export function useKeyboardShortcuts(handlers: ShortcutHandlers) {
  // There's no dependency list, so this runs after every render and always
  // uses the newest handlers.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      // Leave things like Cmd+F and typing in a text box alone.
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if ((event.target as HTMLElement).matches('input, textarea')) return

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      const handler = handlers[key]
      if (!handler) return
      // Stops the up and down keys from also scrolling the page.
      event.preventDefault()
      handler()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  })
}
