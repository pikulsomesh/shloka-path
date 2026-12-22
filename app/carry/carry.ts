import { CHANGED } from '../lib/local'
import type { ProgressStore } from '../progress/store'
import { readBrowser, writeBrowser } from './browser'
import { isSingle, LISTENING, reconcile, storedEntries, type Agreed } from './reconcile'

const KEY = 'shloka-path-carried'
const SOON = 1_000
/** Reading and listening move the place all the time, so it is sent only now and then. */
const NOW_AND_THEN = 10_000
const moving = (name: string) => name === 'readingPlace' || name === 'ekadashiPlace' || name.startsWith(LISTENING)

function readAgreed(): Record<string, Agreed> {
  try {
    return (JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, Agreed> | null) ?? {}
  } catch {
    return {}
  }
}

const saveAgreed = (agreed: Record<string, Agreed>) => localStorage.setItem(KEY, JSON.stringify(agreed))

/** Runs one comparison. All tabs share the browser's storage, so everything in it is read again each time. */
export async function carry(store: Pick<ProgressStore, 'read' | 'setSetting' | 'keep'>, everything: boolean): Promise<void> {
  const stored = storedEntries(await store.read())
  const plan = reconcile(readBrowser(), stored, readAgreed(), (name) => !everything && moving(name))
  if (plan.receive.size) {
    writeBrowser(plan.receive)
    // What was written can differ from what arrived, when that came from another version of the app.
    const now = readBrowser()
    for (const [name, value] of plan.receive) plan.agreed[name] = { stored: value, local: now.get(name) ?? null }
  }
  saveAgreed(plan.agreed)
  for (const [name, value] of plan.send) {
    if (isSingle(name)) await store.setSetting(name, value)
    else await store.keep(name, value, stored.get(name)?.at)
    saveAgreed({ ...readAgreed(), [name]: { stored: value, local: value } })
  }
}

let carryAll: () => Promise<void> = async () => {}
/** Adds every change so far to the saved progress, before it is synced. */
export const carryNow = (): Promise<void> => carryAll()

/**
 * Keeps favourites, playlists, reading places and Ekadashi choices in step with the saved progress, so that sync and
 * export carry them. The pages go on using their own copies in the browser's storage.
 */
export function startCarrying(store: ProgressStore): void {
  let running = Promise.resolve()
  let soon: ReturnType<typeof setTimeout> | undefined
  let later: ReturnType<typeof setTimeout> | undefined

  const run = (everything: boolean): Promise<void> => {
    clearTimeout(soon)
    if (everything) {
      clearTimeout(later)
      later = undefined
    }
    // If storage is blocked or full, the pages still work, and it is tried again after the next change.
    return (running = running.then(() => carry(store, everything)).catch(() => {}))
  }
  carryAll = () => run(true)

  addEventListener(CHANGED, () => {
    clearTimeout(soon)
    soon = setTimeout(() => void run(false), SOON)
    later ??= setTimeout(() => void run(true), NOW_AND_THEN)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void run(true)
  })
  store.subscribe(() => void run(false))
  // Read may already have saved the verse it opened on. Sent at once, it would replace a place reached on another
  // device before the learner was offered it. Where the last visit ended was sent when that page was hidden.
  void run(false)
  later = setTimeout(() => void run(true), NOW_AND_THEN)
}
