import { noteChange } from '../lib/local'

/** Whose dates and times to show. */
export type Keeps = 'both' | 'smarta' | 'vaishnava'

export const KEEPS = 'shloka-path-ekadashi-keeps'

export function savedKeeps(): Keeps {
  try {
    const saved = localStorage.getItem(KEEPS)
    return saved === 'smarta' || saved === 'vaishnava' ? saved : 'both'
  } catch {
    return 'both' // Storage is blocked.
  }
}

export function saveKeeps(keeps: Keeps): void {
  try {
    if (savedKeeps() === keeps) return
    localStorage.setItem(KEEPS, keeps)
    noteChange()
  } catch {
    // Storage is blocked, so the choice lasts only until the page closes.
  }
}
