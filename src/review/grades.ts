export type Grade =
  | 'brilliant'
  | 'great'
  | 'tricky'
  | 'best'
  | 'excellent'
  | 'good'
  | 'book'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder'

// In the order the report lists them.
export const GRADES: { grade: Grade; label: string; color: string }[] = [
  { grade: 'brilliant', label: 'Brilliant', color: '#2fb5a8' },
  { grade: 'great', label: 'Great', color: '#6f95e8' },
  { grade: 'best', label: 'Best', color: '#7fb069' },
  { grade: 'excellent', label: 'Excellent', color: '#93b97f' },
  { grade: 'good', label: 'Good', color: '#8ea598' },
  { grade: 'book', label: 'Book', color: '#b3977a' },
  { grade: 'tricky', label: 'Tricky', color: '#b98bd9' },
  { grade: 'inaccuracy', label: 'Inaccuracy', color: '#e8c34f' },
  { grade: 'mistake', label: 'Mistake', color: '#e59a4c' },
  { grade: 'miss', label: 'Miss', color: '#e0828f' },
  { grade: 'blunder', label: 'Blunder', color: '#d8574b' },
]

export function getGradeInfo(grade: Grade) {
  return GRADES.find((info) => info.grade === grade)!
}

// The ones where there was something better to play.
const BAD_GRADES: Grade[] = ['inaccuracy', 'mistake', 'miss', 'blunder']

export function isBadGrade(grade: Grade): boolean {
  return BAD_GRADES.includes(grade)
}

// The ones worth stopping at when you go through a game.
export function isKeyGrade(grade: Grade): boolean {
  return isBadGrade(grade) || ['brilliant', 'great', 'tricky'].includes(grade)
}
