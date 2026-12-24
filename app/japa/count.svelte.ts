import { progress } from '../progress/progress.svelte'
import { findItem, suggestions } from './item'

/** The beads of a mala. */
export const BEADS = 108

const KEY = 'shloka-path-japa'

/** What this device keeps. Finished rounds are part of the learner's progress instead. */
export interface SavedJapa {
  /** What the learner is repeating. */
  item: string
  vibrate: boolean
  /** Counts that are not in a saved round yet, for each item. */
  open: Record<string, number>
}

const fresh = (): SavedJapa => ({ item: suggestions[0]!, vibrate: true, open: {} })

export function readJapa(text: string | null): SavedJapa {
  const result = fresh()
  try {
    const saved: unknown = JSON.parse(text ?? '{}')
    if (typeof saved !== 'object' || saved === null) return result
    const { item, vibrate, open } = saved as Record<string, unknown>
    if (typeof item === 'string') result.item = item
    if (typeof vibrate === 'boolean') result.vibrate = vibrate
    if (typeof open === 'object' && open !== null) {
      for (const [key, count] of Object.entries(open)) {
        if (Number.isInteger(count) && count > 0) result.open[key] = count
      }
    }
  } catch {
    // Damaged counts start again.
  }
  return result
}

class Japa {
  #saved = $state.raw(fresh())
  /** Once this browser has refused to save, counts last until the app closes. */
  #keeps = true
  #saving = false
  /** A finished round could not be saved. Its counts are kept, and the next count tries again. */
  failed = $state(false)

  item = $derived(findItem(this.#saved.item) ?? findItem(suggestions[0]!)!)
  /** Its key, which is known before the words of its text are here. */
  key = $derived(this.#saved.item)
  vibrate = $derived(this.#saved.vibrate)
  started = $derived(Object.keys(this.#saved.open))

  constructor() {
    this.refresh()
  }

  /** Takes up what another tab, or Delete my data, has changed. */
  refresh(): void {
    if (!this.#keeps) return
    try {
      this.#saved = readJapa(localStorage.getItem(KEY))
    } catch {
      this.#keeps = false
    }
  }

  #change(change: Partial<SavedJapa>): void {
    this.#saved = { ...this.#saved, ...change }
    if (!this.#keeps) return
    try {
      localStorage.setItem(KEY, JSON.stringify(this.#saved))
    } catch {
      this.#keeps = false
    }
  }

  #setOpen(key: string, count: number): void {
    const { [key]: _, ...others } = this.#saved.open
    this.#change({ open: count > 0 ? { ...others, [key]: count } : others })
  }

  /** How far the round has come, from 0 to 107. */
  beads(key: string): number {
    return (this.#saved.open[key] ?? 0) % BEADS
  }

  choose(key: string): void {
    this.refresh()
    if (key !== this.#saved.item && findItem(key)) this.#change({ item: key })
  }

  setVibrate(vibrate: boolean): void {
    this.refresh()
    this.#change({ vibrate })
  }

  /** Adds one, and says whether it finished a round. */
  add(key: string): boolean {
    this.refresh()
    this.#setOpen(key, (this.#saved.open[key] ?? 0) + 1)
    void this.settle(key)
    return this.beads(key) === 0
  }

  /** Takes counts off the round in hand. A finished round stays. */
  takeBack(key: string, count: number): void {
    this.refresh()
    this.#setOpen(key, (this.#saved.open[key] ?? 0) - Math.min(count, this.beads(key)))
  }

  /** Brings back counts that were taken off by mistake. */
  putBack(key: string, count: number): void {
    this.refresh()
    this.#setOpen(key, (this.#saved.open[key] ?? 0) + count)
    void this.settle(key)
  }

  /** Moves finished rounds into the learner's progress. The counts go only once the round is safely saved. */
  async settle(key: string): Promise<void> {
    if (this.#saving) return
    this.#saving = true
    try {
      while ((this.#saved.open[key] ?? 0) >= BEADS) {
        await progress.record({ kind: 'japa', item: key, beads: BEADS })
        this.refresh()
        this.#setOpen(key, (this.#saved.open[key] ?? 0) - BEADS)
      }
      this.failed = false
    } catch {
      this.failed = true
    } finally {
      this.#saving = false
    }
  }
}

export const japa = new Japa()

/** Finished rounds of one item. */
export function rounds(key: string): { today: number; all: number } {
  const events = progress.saved.events.filter((event) => event.kind === 'japa' && event.item === key)
  return { today: events.filter(({ day }) => day === progress.today).length, all: events.length }
}

/** Everything repeated before, most recent first. */
export function repeated(): string[] {
  const keys = progress.saved.events.flatMap((event) => (event.kind === 'japa' && typeof event.item === 'string' ? event.item : []))
  return [...new Set([...keys.toReversed(), ...japa.started])]
}
