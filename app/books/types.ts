import type { BookInfo, Chapter, Division } from '../../content/books.types'

/** A chapter as the app loads it. */
export type PackedChapter = { number?: string; speaker?: string; prose?: true; lines: string[] }[]

export interface IndexedChapter extends Chapter {
  /** The packed file that holds it. */
  file: string
  /** How many verses it has, without prose lines. */
  verses: number
}

export interface BookIndex extends Omit<BookInfo, 'divisions'> {
  divisions: (Omit<Division, 'chapters'> & { chapters: IndexedChapter[] })[]
}
