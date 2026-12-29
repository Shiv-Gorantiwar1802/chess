import { Icon, type IconName } from './Icon.tsx'

type GameControlsProps = {
  isAtStart: boolean
  isAtEnd: boolean
  onStart: () => void
  onBack: () => void
  onForward: () => void
  onEnd: () => void
  onFlip: () => void
  onNewGame: () => void
}

// The buttons under the panel. The arrow keys and F do the same things.
export function GameControls(props: GameControlsProps) {
  const { isAtStart, isAtEnd } = props
  const moveButtons: {
    icon: IconName
    label: string
    keyName: string
    isDisabled: boolean
    onClick: () => void
  }[] = [
    { icon: 'first', label: 'First move', keyName: '↑', isDisabled: isAtStart, onClick: props.onStart },
    { icon: 'previous', label: 'Previous move', keyName: '←', isDisabled: isAtStart, onClick: props.onBack },
    { icon: 'next', label: 'Next move', keyName: '→', isDisabled: isAtEnd, onClick: props.onForward },
    { icon: 'last', label: 'Last move', keyName: '↓', isDisabled: isAtEnd, onClick: props.onEnd },
  ]

  return (
    <div className="game-controls">
      {moveButtons.map(({ icon, label, keyName, isDisabled, onClick }) => (
        <button
          key={icon}
          type="button"
          className="button"
          aria-label={label}
          title={`${label} (${keyName})`}
          disabled={isDisabled}
          onClick={onClick}
        >
          <Icon name={icon} />
        </button>
      ))}
      <button
        type="button"
        className="button flip-button"
        aria-label="Flip the board"
        title="Flip the board (F)"
        onClick={props.onFlip}
      >
        <Icon name="flip" />
      </button>
      <button
        type="button"
        className="button"
        aria-label="New game"
        title="New game"
        onClick={props.onNewGame}
      >
        <Icon name="plus" />
      </button>
    </div>
  )
}
