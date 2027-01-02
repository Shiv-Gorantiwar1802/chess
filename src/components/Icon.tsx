import type { ReactNode } from 'react'

export type IconName =
  | 'first'
  | 'previous'
  | 'next'
  | 'last'
  | 'flip'
  | 'plus'
  | 'settings'
  | 'moves'
  | 'openings'
  | 'games'
  | 'review'
  | 'puzzles'
  | 'copy'
  | 'promote'
  | 'delete'

const ICON_SHAPES: Record<IconName, ReactNode> = {
  first: <path d="M6 5v14M18 5.5 9.5 12l8.5 6.5z" />,
  previous: <path d="M15.5 5 8 12l7.5 7" />,
  next: <path d="M8.5 5 16 12l-7.5 7" />,
  last: <path d="M18 5v14M6 5.5 14.5 12 6 18.5z" />,
  // Two arrows that trade places
  flip: <path d="M8 19V5M4.5 8.5 8 5l3.5 3.5M16 5v14M12.5 15.5 16 19l3.5-3.5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  settings: (
    <>
      <path d="M4 8h9M17 8h3M4 16h3M11 16h9" />
      <circle cx="15" cy="8" r="2" />
      <circle cx="9" cy="16" r="2" />
    </>
  ),
  moves: <path d="M4 6.5h2M10 6.5h10M4 12h2M10 12h10M4 17.5h2M10 17.5h10" />,
  // An open book
  openings: <path d="M12 7v12M12 7C10 5.3 7 4.8 3.5 5v12c3.5-.2 6.5.3 8.5 2 2-1.7 5-2.2 8.5-2V5C17 4.8 14 5.3 12 7z" />,
  // A pawn
  games: <path d="M8 20h8M9 20c0-3 1.5-4 1.5-8h3c0 4 1.5 5 1.5 8M9 12h6M12 12a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4z" />,
  // A graph
  review: <path d="M4 4v16h16M7.5 15l3.5-4.5 3 2.5 5-7" />,
  // A target
  puzzles: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="3.5" />
    </>
  ),
  copy: <path d="M9 9h11v11H9zM5.5 15H4V4h11v1.5" />,
  promote: <path d="M12 20V5M6 11l6-6 6 6" />,
  delete: <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />,
}

// Icons for buttons. The button itself needs the text or a label.
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {ICON_SHAPES[name]}
    </svg>
  )
}
