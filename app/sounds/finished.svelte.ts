import { noteChange } from '../lib/local'

/** Which lessons of the course are finished. `app/carry` takes it to the learner's other devices. */
const KEY = 'shloka-path-sounds'

export function readFinished(text: string | null): string[] {
  try {
    const saved: unknown = JSON.parse(text ?? '[]')
    return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return [] // Damaged, so the course starts again.
  }
}

class Finished {
  #ids = $state.raw<string[]>([])

  constructor() {
    this.refresh()
  }

  has(id: string): boolean {
    return this.#ids.includes(id)
  }

  /** Takes up what another tab, or Delete my data, has changed. */
  refresh(): void {
    try {
      this.#ids = readFinished(localStorage.getItem(KEY))
    } catch {
      // Storage is blocked, so the list lasts until the app closes.
    }
  }

  add(id: string): void {
    this.refresh()
    if (this.has(id)) return
    this.#ids = [...this.#ids, id]
    try {
      localStorage.setItem(KEY, JSON.stringify(this.#ids))
      noteChange()
    } catch {
      // As above.
    }
  }
}

export const finished = new Finished()
