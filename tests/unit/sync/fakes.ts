import { emptyProgress, importProgress, mergeProgress, type SavedEvent, type SavedProgress } from '../../../app/progress/format'
import type { Cloud, CloudAccount } from '../../../app/sync/cloud'
import { join, newMemory, sync, type Memory, type Store } from '../../../app/sync/engine'

export const DAY = 86_400_000
export const START = Date.UTC(2026, 9, 1)

export const event = (id: string, at = START): SavedEvent =>
  ({ id, at, day: new Date(at).toISOString().slice(0, 10), kind: 'reading', text: 'vsn' })

/** Copies on the way in and out, as a network would. */
export const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value))

export class FakeCloud implements Cloud {
  account: CloudAccount | undefined
  days = new Map<string, { events: SavedEvent[]; updatedAt: number }>()
  time = 1_000_000
  writes = 0
  /** Runs once, just before the next change to a day. */
  interrupt: (() => void) | undefined

  async join() { this.account ??= { schema: 1, clearedAt: 0, settings: {} } }
  async changeAccount(change: (account: CloudAccount) => CloudAccount) {
    if (this.account) this.account = copy(change(copy(this.account)))
    return this.account && copy(this.account)
  }
  async daysChangedSince(time: number) {
    return copy([...this.days].filter(([, { updatedAt }]) => updatedAt > time).map(([day, saved]) => ({ day, ...saved })))
  }
  put(day: string, events: SavedEvent[]) {
    if (events.length) this.days.set(day, { events: copy(events), updatedAt: (this.time += 120_000) })
    else this.days.delete(day)
  }
  async changeDay(day: string, change: (events: SavedEvent[]) => SavedEvent[]) {
    this.interrupt?.()
    this.interrupt = undefined
    const events = change(copy(this.days.get(day)?.events ?? []))
    this.writes++
    this.put(day, events)
    return copy(events)
  }
  async deleteEverything() { this.account = undefined; this.days.clear() }
  ids = () => [...this.days.values()].flatMap(({ events }) => events.map(({ id }) => id)).sort()
}

export class Device implements Store {
  saved: SavedProgress
  memory: Memory = newMemory()
  merges = 0
  constructor(...events: SavedEvent[]) { this.saved = { ...emptyProgress(), events } }
  read = async () => copy(this.saved)
  merge = async (other: SavedProgress) => { this.merges++; this.saved = mergeProgress(this.saved, copy(other)) }
  update = async (change: (saved: SavedProgress) => SavedProgress) => { this.saved = change(this.saved) }
  importFile = async (file: SavedProgress) => { this.saved = importProgress(this.saved, copy(file)) }
  add = (...events: SavedEvent[]) => { this.saved = mergeProgress(this.saved, { ...emptyProgress(), events }) }
  clear = (clearedAt: number) => { this.saved = mergeProgress(this.saved, { ...emptyProgress(), clearedAt }) }
  set = (key: string, value: string, at: number) => { this.saved.settings[key] = { value, at } }
  ids = () => this.saved.events.map(({ id }) => id).sort()
  join = async (cloud: Cloud, joined = false, clearToSend = 0) => { this.memory = await join(this, cloud, { joined, clearToSend }) }
  sync = async (cloud: Cloud) => { this.memory = await sync(this, cloud, this.memory) }
}
