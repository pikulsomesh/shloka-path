import packed from './packed/list.json'

export interface BookEntry {
  id: string
  /** Set for a part of a book that is also offered by itself. */
  division?: string
  title: string
  about: string
  /** 'sa', 'or' or 'awa'. */
  language: string
  chapters: number
  /** The size of the whole text before it is compressed. */
  bytes: number
  href: string
}

/** The long books. Only this short list comes with the app: a book's text is loaded when it is opened. */
export const books: BookEntry[] = packed.map(({ order: _, ...book }: Omit<BookEntry, 'href'> & { order: number }) => ({ ...book, href: `#/book/${book.id}${book.division ? `/${book.division}` : ''}` }))
