import type { Scheme } from '../../tools/newtext/script'

/** A text the learner pasted, exactly as it was. The breaks are worked out again each time, so they improve with the app. */
export interface Saved {
  id: string
  text: string
  /** Set when the learner corrected the spelling system the app had guessed. */
  spelling?: Scheme
}

const KEY = 'shloka-path-own-verses'

/** Newest first. */
export function savedVerses(): Saved[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((one) => typeof one?.id === 'string' && typeof one.text === 'string') : []
  } catch {
    return [] // Storage is blocked or damaged.
  }
}

/** Says whether the browser kept them. */
export function saveVerses(verses: Saved[]): boolean {
  try {
    if (verses.length) localStorage.setItem(KEY, JSON.stringify(verses))
    else localStorage.removeItem(KEY)
    return true
  } catch {
    return false
  }
}
