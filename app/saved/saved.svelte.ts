import { noteChange } from '../lib/local'
import { requestPersistence } from '../progress/store'
import { addKept, change, KEY, readKept, type AllKept, type Kept } from './format'

/** Favourites and notes. Favourites are part of sync. Notes are private and stay in this browser. */
class Saved {
  all = $state.raw<AllKept>({})
  /** False when this browser refused to save, so that what is here lasts only until the page closes. */
  works = $state(true)

  constructor() {
    this.#read()
    // Another tab changed something, or deleted everything.
    addEventListener('storage', ({ key }) => {
      if (key === KEY || key === null) this.#read()
    })
  }

  setFavourite(id: string, favourite: boolean): void {
    this.#write(change(this.all, id, { favourite }, Date.now()))
  }

  setNote(id: string, note: string): void {
    this.#write(change(this.all, id, { note }, Date.now()))
  }

  /** Adds what a file holds, and says how many entries are new or changed. */
  add(file: AllKept): number {
    const before = this.all
    this.#write(addKept(before, file))
    const same = (a: Kept | undefined, b: Kept) => a && !!a.favourite === !!b.favourite && (a.note ?? '') === (b.note ?? '')
    return Object.entries(this.all).filter(([id, kept]) => !same(before[id], kept)).length
  }

  clear(): void {
    this.#write({})
  }

  #read(): void {
    try {
      this.all = readKept(localStorage.getItem(KEY))
    } catch {
      this.works = false // Storage is blocked.
    }
  }

  #write(all: AllKept): void {
    const first = Object.keys(this.all).length === 0
    this.all = all
    try {
      if (Object.keys(all).length) localStorage.setItem(KEY, JSON.stringify(all))
      else localStorage.removeItem(KEY)
      this.works = true
      noteChange()
      if (first) void requestPersistence()
    } catch {
      this.works = false
    }
  }
}

export const saved = new Saved()
