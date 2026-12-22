/** Sharing out one reading of a text. The links hold only which verses each person reads. */
import { divide, type VowVerse } from './vow'

export const MOST_PEOPLE = 50

/** Parts of about the same length, one for each person, in reading order. */
export function shareOut<V extends VowVerse>(verses: readonly V[], people: number): V[][] {
  const ends = divide(verses, people)
  return ends.map((end, index) => verses.slice((ends[index - 1] ?? -1) + 1, end + 1))
}

/** The address of one part: its first and its last verse. */
export const partAddress = (verses: readonly VowVerse[]): string =>
  `#/vow/part/${encodeURIComponent(verses[0]!.id)}/${encodeURIComponent(verses.at(-1)!.id)}`

/** The part an address names, or nothing if no text has it. */
export function findPart<V extends VowVerse, T>(
  texts: readonly (T & { verses: readonly V[] })[], first: string | undefined, last: string | undefined,
): { text: T; verses: V[] } | undefined {
  for (const text of texts) {
    const from = text.verses.findIndex(({ id }) => id === first)
    if (from < 0) continue
    const to = text.verses.findIndex(({ id }) => id === last)
    return to < from ? undefined : { text, verses: text.verses.slice(from, to + 1) }
  }
  return undefined
}

/** How many people an address asks for, or nothing if it is not a number that works. */
export function peopleIn(written: string | undefined, most: number): number | undefined {
  const people = /^\d{1,3}$/.test(written ?? '') ? Number(written) : 0
  return people >= 2 && people <= most ? people : undefined
}
