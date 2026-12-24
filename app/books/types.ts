import type { BookVerse } from '../../tools/books/format'
import type { BookInfo, Chapter, Division } from '../../content/books.types'

/** A chapter as the app loads it. */
export type PackedChapter = BookVerse[]

export interface IndexedChapter extends Chapter {
  /** The packed file that holds it. */
  file: string
  /** How many verses it has, without prose lines that have no number. */
  verses: number
  /** Set when every numbered verse has a meaning in English, in a book where some chapters have none. */
  meanings?: true
}

export interface BookIndex extends Omit<BookInfo, 'divisions'> {
  /** Set when every chapter has its meanings in English. */
  meanings?: true
  divisions: (Omit<Division, 'chapters'> & { chapters: IndexedChapter[]; bytes: number })[]
}
