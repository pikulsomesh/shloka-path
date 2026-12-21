import { emptyProgress, importProgress, mergeProgress, parseProgress, VERSION, type SavedEvent, type SavedProgress } from '../progress/format'
import type { ProgressStore } from '../progress/store'
import type { Cloud, CloudAccount } from './cloud'

/** What this device knows about the synced copy, so that it only fetches and sends what changed. */
export interface Memory {
  since: number
  clearedAt: number
  /** For each day, a summary of the events known to be in the synced copy. */
  days: Record<string, string>
}

export const newMemory = (): Memory => ({ since: 0, clearedAt: 0, days: {} })

export type Store = Pick<ProgressStore, 'read' | 'merge' | 'update'>

/** The account was deleted, here or on another device. */
export class AccountGone extends Error {}
/** The synced copy was written by a newer version of the app. */
export class NewerVersion extends Error {}

// Reads a little more than needed, because server times of two nearly simultaneous changes can cross.
const OVERLAP = 60_000
const AT_ONCE = 8

const withEvents = (events: SavedEvent[], clearedAt = 0): SavedProgress => ({ ...emptyProgress(), events, clearedAt })

export const sameProgress = (a: SavedProgress, b: SavedProgress) => summary(a) === summary(b)

/** An event never changes, except that it may be restored later. So its id and that time are enough. */
const summarise = (events: SavedEvent[]) =>
  events.map((event) => `${event.id}:${event.restored ?? 0}`).sort().join()

const summary = (progress: SavedProgress) =>
  JSON.stringify([
    progress.clearedAt,
    summarise(progress.events),
    Object.entries(progress.settings).map(([key, { value, at }]) => [key, value, at]).sort(),
  ])

/** A short, stable stand-in for a day's events (cyrb53). It only decides whether to compare with the synced copy. */
export function fingerprint(events: SavedEvent[]): string {
  let a = 0xdeadbeef
  let b = 0x41c6ce57
  for (const letter of summarise(events)) {
    const code = letter.codePointAt(0)!
    a = Math.imul(a ^ code, 2654435761)
    b = Math.imul(b ^ code, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return `${events.length}-${(4294967296 * (2097151 & b) + (a >>> 0)).toString(36)}`
}

/** Checks what came from the network before it reaches the learner's progress. */
function check(account: CloudAccount, events: SavedEvent[]): SavedProgress {
  if (account.schema > VERSION) throw new NewerVersion()
  return parseProgress({ ...emptyProgress(), clearedAt: account.clearedAt, settings: account.settings, events })
}

async function inTurns<T>(items: T[], work: (item: T) => Promise<void>): Promise<void> {
  const waiting = [...items]
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    for (let item = waiting.shift(); item !== undefined; item = waiting.shift()) await work(item)
  }))
}

/** What this device already had to do with the account that is signing in. */
export interface History {
  /** It has synced with this account before. */
  joined: boolean
  /** A deletion made while signed in that has not reached the account yet, or 0. */
  clearToSend: number
}

/**
 * The first sync after signing in. Deleting data while signed out is about this device only, so that
 * deletion never reaches the account. Practice that was never synced is kept, even if the account's
 * own data was deleted after it.
 */
export async function join(store: Store, cloud: Cloud, { joined, clearToSend }: History): Promise<Memory> {
  await cloud.join()
  await fixClock(store)
  const account = await cloud.changeAccount((current) => {
    check(current, [])
    return { ...current, clearedAt: Math.max(current.clearedAt, Math.min(clearToSend, Date.now())) }
  })
  if (!account) throw new AccountGone()
  await store.update((local) => {
    if (!joined) return importProgress({ ...emptyProgress(), clearedAt: account.clearedAt }, local)
    return { ...local, clearedAt: Math.min(local.clearedAt, account.clearedAt) }
  })
  return sync(store, cloud, newMemory())
}

const FIVE_MINUTES = 5 * 60_000

/** Data deleted while this device's clock was ahead would block syncing until that time came. */
async function fixClock(store: Store): Promise<void> {
  const now = Date.now()
  if ((await store.read()).clearedAt < now + FIVE_MINUTES) return
  await store.update((local) => ({ ...local, clearedAt: Math.min(local.clearedAt, now) }))
}

/** Combines this device with the synced copy, both ways. It is safe to repeat or to stop at any point. */
export async function sync(store: Store, cloud: Cloud, memory: Memory): Promise<Memory> {
  await fixClock(store)
  const local = await store.read()
  const account = await cloud.changeAccount((current) => {
    const { clearedAt, settings } = mergeProgress(check(current, []), { ...local, events: [] })
    return { schema: VERSION, clearedAt, settings }
  })
  if (!account) throw new AccountGone()

  // After a deletion anywhere, look at every day again and remove what was deleted.
  const known = account.clearedAt === memory.clearedAt ? memory : newMemory()
  const pulled = await cloud.daysChangedSince(Math.max(0, known.since - OVERLAP))
  const remote = check(account, pulled.flatMap((day) => day.events))
  if (!sameProgress(mergeProgress(local, remote), local)) await store.merge(remote)

  const next: Memory = {
    since: Math.max(known.since, ...pulled.map((day) => day.updatedAt)),
    clearedAt: account.clearedAt,
    days: { ...known.days },
  }
  for (const { day, events } of pulled) next.days[day] = fingerprint(events)

  const merged = await store.read()
  const byDay = new Map<string, SavedEvent[]>(pulled.map(({ day }) => [day, []]))
  for (const event of merged.events) byDay.set(event.day, [...(byDay.get(event.day) ?? []), event])

  const found: SavedEvent[] = []
  const changed = [...byDay].filter(([day, events]) => next.days[day] !== fingerprint(events))
  await inTurns(changed, async ([day, events]) => {
    const saved = await cloud.changeDay(day, (current) =>
      mergeProgress(check(account, current), withEvents(events, account.clearedAt)).events,
    )
    if (saved.length) next.days[day] = fingerprint(saved)
    else delete next.days[day]
    // Another device may have added to this day a moment ago.
    if (saved.length > events.length) found.push(...saved)
  })
  if (found.length) await store.merge(withEvents(found, account.clearedAt))
  return next
}
