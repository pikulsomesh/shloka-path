/** Hides the words of a verse a few at a time, until none are left to read. */

/** A printed word: which line it is on, and which word of the line, both counted from 0. */
export interface Place {
  line: number
  at: number
}

const FEWEST_ROUNDS = 3
const MOST_ROUNDS = 6

/** How many rounds it takes to hide this many words: about two words at a time, and never fewer than one. */
export const roundsFor = (words: number): number =>
  Math.min(words, Math.max(FEWEST_ROUNDS, Math.min(MOST_ROUNDS, Math.ceil(words / 2))))

/**
 * The words in the order they are hidden, given how many each line has. The lines take turns, each from its end, so
 * the start of a line, which brings back the rest, stays in sight longest.
 */
export function hidingOrder(wordsInLines: readonly number[]): Place[] {
  const left = [...wordsInLines]
  const order: Place[] = []
  while (left.some((count) => count > 0)) {
    for (const [line, count] of left.entries()) {
      if (count === 0) continue
      left[line] = count - 1
      order.push({ line, at: count - 1 })
    }
  }
  return order
}

/** The words hidden in a round. Round 0 hides nothing, and the last round hides them all. */
export function hiddenIn(wordsInLines: readonly number[], round: number): Place[] {
  const order = hidingOrder(wordsInLines)
  return order.slice(0, Math.ceil((order.length * round) / roundsFor(order.length)))
}
