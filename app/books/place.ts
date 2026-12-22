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

export const placeIn = (book: string): string | undefined => {
  const place = all()[book]
  return typeof place === 'string' ? place : undefined
}

export function keepPlaceIn(book: string, place: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...all(), [book]: place }))
  } catch {
    // Storage is blocked, so the place lasts only as long as the address.
  }
}
