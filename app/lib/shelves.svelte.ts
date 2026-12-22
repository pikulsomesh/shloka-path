import type { Kind, Verse } from '../../content/types'
import { findText, findVerse, texts, type Text } from './text'

/** The shelves, in the order they are shown. */
// labels
const kinds: Record<Kind, string> = {
  names: 'Thousand names',
  scripture: 'Gītā and Purāṇas',
  venkatesha: 'Veṅkaṭeśa, for the morning',
  hymns: 'Hymns',
  prayers: 'Daily prayers',
}

/** Titles are English labels, so look them up where they are shown. */
export const shelves: { kind: Kind; title: string; texts: Text[] }[] = Object.entries(kinds).map(([kind, title]) => ({
  kind: kind as Kind,
  title,
  texts: texts.filter((text) => text.kind === kind),
}))

export const KEY = 'shloka-path-texts'
/** One more than are shown, because the open text is left out. */
const KEPT = 4

function read(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return [] // Storage is blocked or damaged.
  }
}

let used = $state.raw(read())
// Another tab opened a text, or everything was deleted.
globalThis.addEventListener?.('storage', ({ key }) => {
  if (key === KEY || key === null) used = read()
})

/** Remembers on this device that a text was opened, to read or to practise. */
export function noteText(id: string): void {
  const before = read()
  if (before[0] === id) return
  used = [id, ...before.filter((other) => other !== id)].slice(0, KEPT)
  try {
    localStorage.setItem(KEY, JSON.stringify(used))
  } catch {
    // Storage is blocked, so it lasts until the app closes.
  }
}

export function noteVerse(verse: Verse | undefined): void {
  const text = verse && findVerse(verse.id)?.text
  if (text) noteText(text.id)
}

/** The texts opened last, newest first, without the one that is open now. */
export const usedLast = (open?: Text): Text[] => used.flatMap((id) => findText(id) ?? []).filter((text) => text !== open).slice(0, KEPT - 1)
