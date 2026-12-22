import { progress } from '../progress/progress.svelte'
import { BEGINNING, LAST, readPace, readPlace, writePlace, type Pace, type Place } from './forms'

const PLACE = 'names-place'
const PACE = 'names-pace'
/** What a finished offering is called in the learner's progress. */
export const ITEM = 'vsn/names'

/** Somebody who taps quickly saves once for several names, because each save is also sent to their other devices. */
const SAVE_AFTER = 2000

/** The place in the thousand names. It is a setting in the learner's progress, so it follows them to other devices. */
class Offering {
  /** Ahead of what is saved, until it is saved. */
  #moved = $state.raw<Place | null>(null)
  #timer: ReturnType<typeof setTimeout> | undefined
  #finishing = false
  failed = $state(false)

  readonly place = $derived(this.#moved ?? readPlace(progress.saved.settings[PLACE]?.value))
  readonly pace = $derived(readPace(progress.saved.settings[PACE]?.value))
  /** How often all the names, or the names from where they began, were said to the end. */
  readonly finished = $derived(progress.saved.events.filter((event) => event.kind === 'japa' && event.item === ITEM).length)

  setPace(pace: Pace): void {
    void this.#save(PACE, pace)
  }

  /** Begins at a name. */
  start(n: number): void {
    this.#move({ from: n, now: n })
  }

  back(): void {
    const { from, now } = this.place
    if (now > 1) this.#move({ from: Math.min(from, now - 1), now: now - 1 })
  }

  /** Moves to the next name. After the last one it saves the offering, and says whether that was done. */
  async next(): Promise<boolean> {
    const { from, now } = this.place
    if (now < LAST) {
      this.#move({ from, now: now + 1 })
      return false
    }
    if (this.#finishing) return false
    this.#finishing = true
    try {
      await progress.record({ kind: 'japa', item: ITEM, beads: LAST - from + 1 })
      this.#move(BEGINNING)
      void this.flush()
      this.failed = false
      return true
    } catch {
      this.failed = true
      return false
    } finally {
      this.#finishing = false
    }
  }

  #move(place: Place): void {
    this.#moved = place
    clearTimeout(this.#timer)
    this.#timer = setTimeout(() => void this.flush(), SAVE_AFTER)
  }

  /** Saves the place now, for when the page is left. */
  async flush(): Promise<void> {
    clearTimeout(this.#timer)
    const place = this.#moved
    if (!place || !(await this.#save(PLACE, writePlace(place)))) return
    // From here on the saved place counts, so that another device can move it.
    if (this.#moved === place) this.#moved = null
  }

  async #save(key: string, value: string | number): Promise<boolean> {
    await progress.open()
    if (!progress.store) {
      // This browser saves nothing, so the choice lasts until the page closes.
      if (key === PACE) progress.saved = { ...progress.saved, settings: { ...progress.saved.settings, [key]: { value, at: Date.now() } } }
      return false
    }
    try {
      await progress.store.setSetting(key, value)
      progress.saved = await progress.store.read()
      return true
    } catch {
      return false // The place is still in hand, and the next name tries again.
    }
  }
}

export const offering = new Offering()
