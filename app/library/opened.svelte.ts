import type { Verse } from '../../content/types'
import { findVerse } from '../lib/text'
import { findBook, type Book } from './catalog'

export const KEY = 'shloka-path-texts'

/** A text was kept by its bare id before the long books came. */
const idOf = (kept: string) => (kept.includes('/') ? kept : `text/${kept}`)

function read(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string').map(idOf) : []
  } catch {
    return [] // Storage is blocked or damaged.
  }
}

let ids = $state.raw(read())
// Another tab opened a book, or everything was deleted.
globalThis.addEventListener?.('storage', ({ key }) => {
  if (key === KEY || key === null) ids = read()
})

/** Remembers on this device that a book was opened, to read, to hear or to practise. */
export function noteBook(id: string): void {
  const before = read()
  if (before[0] === id) return
  ids = [id, ...before.filter((other) => other !== id)]
  try {
    localStorage.setItem(KEY, JSON.stringify(ids))
  } catch {
    // Storage is blocked, so it lasts until the app closes.
  }
}

export const noteText = (id: string): void => noteBook(`text/${id}`)

export function noteVerse(verse: Verse | undefined): void {
  const text = verse && findVerse(verse.id)?.text
  if (text) noteText(text.id)
}

/** Every book opened on this device, the last one first. */
export const openedBooks = (): Book[] => ids.flatMap((id) => findBook(id) ?? [])
