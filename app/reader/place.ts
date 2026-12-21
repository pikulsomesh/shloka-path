/** Where the learner is: the verse at the top of the screen, and how far down the screen it starts. */
export interface Place {
  id: string
  top: number
}

/** The verse being read: the first one that starts in the top half of the screen, or else the one that fills it. */
export function currentPlace(barHeight: number): Place | null {
  let filling: Place | null = null
  for (const article of document.querySelectorAll<HTMLElement>('article[id]')) {
    const { top, bottom } = article.getBoundingClientRect()
    if (bottom <= barHeight) continue
    const place = { id: article.id, top }
    if (top >= barHeight) return top < window.innerHeight / 2 ? place : (filling ?? place)
    filling = place
  }
  return filling
}

export function returnTo(place: Place | null): void {
  const article = place && document.getElementById(place.id)
  if (article) window.scrollBy({ top: article.getBoundingClientRect().top - place.top, behavior: 'instant' })
}

const KEY = 'shloka-path-reading-place'

const isPlace = (value: unknown): value is Place =>
  typeof (value as Place | null)?.id === 'string' && typeof (value as Place).top === 'number'

/** Kept with the page's place in the browser history, so that Back returns to it, and on the device for next time. */
export function savePlace(place: Place | null): void {
  history.replaceState({ ...history.state, place }, '')
  try {
    localStorage.setItem(KEY, JSON.stringify(place))
  } catch {
    // Storage is blocked. Back still works.
  }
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
