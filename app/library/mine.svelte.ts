import { saved } from '../saved/saved.svelte'
import { findBook, type Book } from './catalog'
import type { Mine } from './filter'
import { openedBooks } from './opened.svelte'

/** Whether something in the reader's favourites is a whole book, and not a verse or a name. */
export const isBookId = (id: string): boolean => /^(text|book)\//.test(id)

/** The books with a heart, the newest first. */
export const favouriteBooks = (): Book[] =>
  Object.entries(saved.all)
    .filter(([id, { favourite }]) => favourite && isBookId(id))
    .sort(([, a], [, b]) => b.at - a.at)
    .flatMap(([id]) => findBook(id) ?? [])

export const mine = (): Mine => ({
  favourites: new Set(favouriteBooks().map(({ id }) => id)),
  opened: new Set(openedBooks().map(({ id }) => id)),
})
