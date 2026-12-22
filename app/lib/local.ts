/** Said after something about the learner was saved in this browser, so that it can follow them to their other devices. */
export const CHANGED = 'shloka-path-changed'
/** Said after something from another device was saved in this browser. Its detail lists the keys. */
export const ARRIVED = 'shloka-path-arrived'

export function noteChange(): void {
  globalThis.dispatchEvent?.(new Event(CHANGED))
}

/** What arrived before a page could listen for it. */
const missed = new Set<string>()

export function noteArrival(keys: string[]): void {
  for (const key of keys) missed.add(key)
  dispatchEvent(new CustomEvent(ARRIVED, { detail: keys }))
}

/** Whether this key has arrived since the last time somebody asked. */
export const takeArrival = (key: string): boolean => missed.delete(key)

/** Calls back when one of these keys arrives from another device. Returns a way to stop. */
export function onArrival(keys: string[], callback: () => void): () => void {
  const listen = (event: Event) => {
    if ((event as CustomEvent<string[]>).detail.some((key) => keys.includes(key))) callback()
  }
  addEventListener(ARRIVED, listen)
  return () => removeEventListener(ARRIVED, listen)
}
