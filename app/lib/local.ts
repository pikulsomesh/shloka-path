/** Said after something about the learner was saved in this browser, so that it can follow them to their other devices. */
export const CHANGED = 'shloka-path-changed'
/** Said after something from another device was saved in this browser. Its detail lists the keys. */
export const ARRIVED = 'shloka-path-arrived'

export function noteChange(): void {
  globalThis.dispatchEvent?.(new Event(CHANGED))
}

/** What this tab has not dealt with yet. It is kept through a reload, and forgotten when the tab is closed. */
const WAITING = 'shloka-path-waiting'

interface Waiting {
  /** Keys that arrived before a page could listen for them. */
  missed: string[]
  /** For each key, the verse that the learner is being offered. */
  offers: Record<string, string>
}

/** Used when storage is blocked. */
let inMemory: Waiting = { missed: [], offers: {} }

function waiting(): Waiting {
  try {
    const saved = JSON.parse(sessionStorage.getItem(WAITING) ?? 'null') as Partial<Waiting> | null
    return { missed: saved?.missed ?? [], offers: saved?.offers ?? {} }
  } catch {
    return inMemory
  }
}

function wait(next: Waiting): void {
  inMemory = next
  try {
    if (next.missed.length || Object.keys(next.offers).length) sessionStorage.setItem(WAITING, JSON.stringify(next))
    else sessionStorage.removeItem(WAITING)
  } catch {
    // Storage is blocked, so this lasts until the page is reloaded.
  }
}

export function noteArrival(keys: string[]): void {
  const { missed, offers } = waiting()
  wait({ missed: [...new Set([...missed, ...keys])], offers })
  dispatchEvent(new CustomEvent(ARRIVED, { detail: keys }))
}

/** Whether this key has arrived since the last time somebody asked. */
export function takeArrival(key: string): boolean {
  const { missed, offers } = waiting()
  if (!missed.includes(key)) return false
  wait({ missed: missed.filter((other) => other !== key), offers })
  return true
}

/** Keeps the verse that the learner is being offered until they answer. Without a verse, the offer is over. */
export function keepOffer(key: string, verse: string): void {
  const { missed, offers: { [key]: before = '', ...others } } = waiting()
  if (verse !== before) wait({ missed, offers: verse ? { ...others, [key]: verse } : others })
}

export const keptOffer = (key: string): string | undefined => waiting().offers[key]

/** For somebody who deletes everything kept about them. */
export const forgetArrivals = (): void => wait({ missed: [], offers: {} })

/** Calls back when one of these keys arrives from another device. Returns a way to stop. */
export function onArrival(keys: string[], callback: () => void): () => void {
  const listen = (event: Event) => {
    if ((event as CustomEvent<string[]>).detail.some((key) => keys.includes(key))) callback()
  }
  addEventListener(ARRIVED, listen)
  return () => removeEventListener(ARRIVED, listen)
}
