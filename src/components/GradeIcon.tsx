import type { ReactNode } from 'react'
import { getGradeInfo, type Grade } from '../review/grades.ts'

const STROKE = {
  fill: 'none',
  stroke: '#fff',
  strokeWidth: 2.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const

// The marks like ?! and !! are the normal way to rate moves in chess books. The
// other grades get a small drawing.
const SYMBOLS: Record<Grade, ReactNode> = {
  brilliant: <SymbolText text="!!" />,
  great: <SymbolText text="!" />,
  tricky: <SymbolText text="!?" />,
  inaccuracy: <SymbolText text="?!" />,
  mistake: <SymbolText text="?" />,
  blunder: <SymbolText text="??" />,
  // A crown
  best: <path d="M6 16.5h12M6.5 13 5.5 7.5l3.8 2.6L12 6l2.7 4.1 3.8-2.6-1 5.5z" {...STROKE} strokeWidth={2} />,
  // Two check marks
  excellent: <path d="M5 12.5l3 3.2 5.5-7M12 15.2l.8.6 5.7-7.1" {...STROKE} strokeWidth={2.2} />,
  good: <path d="M6.5 12.5l3.8 4 7.2-8.5" {...STROKE} />,
  // An open book
  book: <path d="M12 8.5v9M12 8.5C10.5 7 8 6.7 5.5 7v8.8c2.5-.3 5 0 6.5 1.7 1.5-1.7 4-2 6.5-1.7V7C16 6.7 13.5 7 12 8.5z" {...STROKE} strokeWidth={1.8} />,
  // An arrow that goes past its target
  miss: <path d="M6 17.5 17 6.5M12.5 6.5H17V11M6.5 9.5l2-2M14.5 17.5l3-3" {...STROKE} strokeWidth={2.2} />,
}

export function GradeIcon({ grade }: { grade: Grade }) {
  const { label, color } = getGradeInfo(grade)
  return (
    <svg className="grade-icon" viewBox="0 0 24 24" role="img" aria-label={label}>
      <title>{label}</title>
      <rect x="1" y="1" width="22" height="22" rx="7" fill={color} stroke="#22252b" strokeWidth="1.2" />
      {SYMBOLS[grade]}
    </svg>
  )
}

function SymbolText({ text }: { text: string }) {
  return (
    <text
      x="12"
      y="17.5"
      textAnchor="middle"
      fontSize="15.5"
      fontWeight="800"
      fontFamily="system-ui, sans-serif"
      fill="#fff"
    >
      {text}
    </text>
  )
}
