interface Point {
  clientX: number
  clientY: number
}

/** Phones use a swipe that starts at the very edge for Back. */
const EDGE = 32

/** What a finger's path means: only a clear sideways movement counts, so that scrolling never changes the verse. */
export function direction(start: Point, end: Point, width: number): 'next' | 'previous' | null {
  if (start.clientX < EDGE || start.clientX > width - EDGE) return null
  const across = end.clientX - start.clientX
  const down = Math.abs(end.clientY - start.clientY)
  if (Math.abs(across) < 70 || Math.abs(across) < down * 2) return null
  return across < 0 ? 'next' : 'previous'
}
