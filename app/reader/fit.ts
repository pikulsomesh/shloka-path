/**
 * How many of these heights fit into the room, counted from the start or from the end.
 * At least one, because a verse that is taller than the screen still needs a page.
 */
export function howManyFit(heights: number[], room: number, from: 'start' | 'end'): number {
  let used = 0
  let count = 0
  for (const height of from === 'start' ? heights : heights.toReversed()) {
    used += height
    if (used > room && count > 0) break
    count++
  }
  return count
}
