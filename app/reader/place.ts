import { noteChange } from '../lib/local'
import { holdInView } from '../lib/scroll'

/** Where the learner is: the verse at the top of the screen, and how far down the screen it starts. */
export interface Place {
  id: string
  top: number
}

/** The place a verse was last put at. Safari scrolls by whole pixels, so the verse can stand up to a pixel away from it. */
let put: Place | null = null

/** The place asked for, while the verse still stands there. Measured afresh each time, it would creep down the screen. */
const exact = (place: Place): Place => (put?.id === place.id && Math.abs(put.top - place.top) <= 1 ? put : place)

/** The verse being read: the first one that starts in the top half of the screen, or else the one that fills it. */
export function currentPlace(barHeight: number): Place | null {
  let filling: Place | null = null
  for (const article of document.querySelectorAll<HTMLElement>('article[id]')) {
    const { top, bottom } = article.getBoundingClientRect()
    if (bottom <= barHeight) continue
    const place = { id: article.id, top }
    if (top >= barHeight) return exact(top < window.innerHeight / 2 ? place : (filling ?? place))
    filling = place
  }
  return filling && exact(filling)
}

export function returnTo(place: Place | null): void {
  const article = place && document.getElementById(place.id)
  if (!article) return
  put = place
  void holdInView(article, place.top)
}

/** Pixels. Room for the row of choices above the text. */
const BELOW_BAR = 80

export const KEY = 'shloka-path-reading-place'

const isPlace = (value: unknown): value is Place =>
  typeof (value as Place | null)?.id === 'string' && typeof (value as Place).top === 'number'

/** Kept with the page's place in the browser history, so that Back returns to it, and on the device for next time. */
export function savePlace(place: Place | null): void {
  history.replaceState({ ...history.state, place }, '')
  try {
    const before = lastPlace()?.id
    localStorage.setItem(KEY, JSON.stringify(place))
    if (place?.id !== before) noteChange()
  } catch {
    // Storage is blocked. Back still works.
  }
}

/** Keeps a verse reached on another device. How far down the screen it was there means nothing here. */
export function keepPlace(id: string | null): void {
  localStorage.setItem(KEY, JSON.stringify(id && { id, top: BELOW_BAR }))
}

export function placeInHistory(): Place | null {
  const place: unknown = history.state?.place
  return isPlace(place) ? place : null
}

export function lastPlace(): Place | null {
  try {
    const place: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return isPlace(place) ? place : null
  } catch {
    return null
  }
}

const IN_TEXTS = 'shloka-path-text-places'

function placesInTexts(): Record<string, unknown> {
  try {
    return (JSON.parse(localStorage.getItem(IN_TEXTS) ?? '{}') as Record<string, unknown> | null) ?? {}
  } catch {
    return {} // Storage is blocked or damaged.
  }
}

/** The verse where each text was left on this device, so that every book opens at its own page. */
export function placeIn(text: string): string | undefined {
  const id = placesInTexts()[text]
  return typeof id === 'string' ? id : undefined
}

export function keepPlaceIn(text: string, verse: string): void {
  if (placeIn(text) === verse) return
  try {
    localStorage.setItem(IN_TEXTS, JSON.stringify({ ...placesInTexts(), [text]: verse }))
  } catch {
    // Storage is blocked. The book then opens at its start next time.
  }
}

/** A place for a page that shows whole verses, which starts at the top of the screen. */
export const placeAt = (id: string): Place => ({ id, top: BELOW_BAR })
