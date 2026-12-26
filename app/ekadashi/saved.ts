import { noteChange } from '../lib/local'
import type { VerseChoice } from '../reader/views'

export type ReadingView = VerseChoice
/** Whose days to show in the guide and put in a calendar. */
export type Keeps = 'both' | 'smarta' | 'vaishnava'

export const PLACE = 'shloka-path-ekadashi-place'
export const VIEW = 'shloka-path-ekadashi-view'
export const KEEPS = 'shloka-path-ekadashi-keeps'

function read(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null // Storage is blocked.
  }
}

function write(key: string, value: string | null): void {
  try {
    if (localStorage.getItem(key) === value) return
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
    noteChange()
  } catch {
    // Storage is blocked, so this lasts only until the page closes.
  }
}

/** Id of the verse the reader had reached, if they stopped part of the way through. */
export const savedPlace = (): string | null => read(PLACE)
export const savePlace = (verse: string | null): void => write(PLACE, verse)

/** This page opens as "easy to say" whatever view the main reader is in. */
export function savedView(): ReadingView {
  const saved = read(VIEW)
  return saved === 'printed' || saved === 'both' ? saved : 'easy'
}
export const saveView = (view: ReadingView): void => write(VIEW, view)

export function savedKeeps(): Keeps {
  const saved = read(KEEPS)
  return saved === 'smarta' || saved === 'vaishnava' ? saved : 'both'
}
export function saveKeeps(keeps: Keeps): void {
  if (savedKeeps() !== keeps) write(KEEPS, keeps)
}

/** The hymns that close the full reading, by the ids of their texts. */
export const CLOSING = ['pancayudha', 'dvadasanama-panjara', 'apaduddharaka-rama']
