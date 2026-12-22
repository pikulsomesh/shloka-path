import { t } from '../lib/labels'

/** Where the reader stopped in each book: "<division>/<chapter>/<verse block>". Kept on this device. */
const KEY = 'shloka-path-book-places'

function all(): Record<string, string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return saved && typeof saved === 'object' ? (saved as Record<string, string>) : {}
  } catch {
    return {}
  }
}

/** The last place in a book, or in one part of it. */
export const placeIn = (book: string, division?: string): string | undefined => {
  const place = all()[division ? `${book}/${division}` : book]
  return typeof place === 'string' ? place : undefined
}

export function keepPlaceIn(book: string, place: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...all(), [book]: place, [`${book}/${place.split('/')[0]}`]: place }))
  } catch {
    // Storage is blocked, so the place lasts only as long as the address.
  }
}

/** "Bāla Kāṇḍa 5", but "Book 10, chapter 5" where the part is itself only a number. */
export const chapterName = (part: string, chapter: string): string => (/\d$/.test(part) ? t`${part}, chapter ${chapter}` : `${part} ${chapter}`)
