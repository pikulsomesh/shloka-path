import type { BookVerse } from '../../tools/books/format'

/**
 * A name for each block of a chapter that stays the same when others are added: its printed number, "27-after" for a
 * verse without one, and "end" for the closing line. The clips of a long book are named after it, so it must not change.
 */
export function namesOf(blocks: Pick<BookVerse, 'number' | 'prose' | 'lines'>[]): (string | undefined)[] {
  const last = blocks.findLastIndex(({ prose }) => prose)
  let before = 'start'
  return blocks.map(({ number, prose, lines }, i) => {
    if (number) return (before = number)
    if (prose) return i === last ? 'end' : undefined
    return lines.length > 0 ? `${before}-after` : undefined
  })
}

/** The id that a verse's clips carry. The division is left out where a book has only one. */
export const clipVerse = (book: string, divisions: number, division: string, chapter: string, name: string): string =>
  [book, ...(divisions === 1 ? [] : [division]), chapter, name].join('-')
