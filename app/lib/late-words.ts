import { createSubscriber } from 'svelte/reactivity'
import type { LateWords, Line, Verse, Word } from '../../content/types'

// The divided words and the meanings of some texts are left out of what the app opens with. They are fetched as soon as the first page is
// drawn, or earlier when a page asks for them. Until then a line has no words and a verse no meaning, and the page fills in when they arrive.

let found: LateWords | undefined
let asked: Promise<void> | undefined
const told = new Set<() => void>()
const listen = createSubscriber((update) => {
  told.add(update)
  return () => told.delete(update)
})

/** Resolves when every text has its words. For work that would be wrong without them, such as making a file. */
export function loadWords(): Promise<void> {
  asked ??= import('virtual:late-words').then(
    (module) => {
      found = module.default
      for (const update of told) update()
    },
    (error: unknown) => {
      asked = undefined // So that the next page tries again.
      throw error
    },
  )
  return asked
}

/** Whether every text has its words. A page that asks is drawn again when they arrive. */
export function wordsHere(): boolean {
  listen()
  if (!found) loadWords().catch(() => {}) // Offline, and not saved yet.
  return found !== undefined
}

const NONE: Word[] = []

/** Lets a verse find its words and its meaning, if they came without them. */
export function findWords(verse: Verse): Verse {
  let late = false
  const lines: Line[] = [...(verse.speaker ? [verse.speaker] : []), ...verse.lines]
  for (const [i, line] of lines.entries()) {
    if (line.words) continue
    const mine = () => (wordsHere() ? found![verse.id]?.lines[i] : undefined)
    Object.defineProperties(line, {
      words: { enumerable: true, get: () => mine()?.words ?? NONE },
      variants: { enumerable: true, get: () => mine()?.variants },
    })
    late = true
  }
  if (late)
    Object.defineProperties(verse, {
      meaning: { enumerable: true, get: () => (wordsHere() ? found![verse.id]?.meaning : undefined) },
      meaningSource: { enumerable: true, get: () => (wordsHere() ? found![verse.id]?.meaningSource : undefined) },
    })
  return verse
}

/** Fetches the words once the first page is drawn. */
export function loadWordsSoon(): void {
  const load = () => void loadWords().catch(() => {})
  if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 3000 })
  else setTimeout(load, 500)
}
