import { dayOf } from './days'
import {
  emptyProgress,
  importProgress,
  mergeProgress,
  type JapaEvent,
  type JoinEvent,
  type KeepEvent,
  type LettersEvent,
  type PartEvent,
  type ProgressEvent,
  type ReadingEvent,
  type ReviewEvent,
  type SavedEvent,
  type SavedProgress,
  type Setting,
  type SettingValue,
  type SharedPartEvent,
  type StepEvent,
  type VowEndEvent,
  type VowEvent,
} from './format'
import { t } from '../lib/labels'

type Filled = 'id' | 'at' | 'day' | 'restored'

/** What the rest of the app records. The store fills in the id, the time and the day. */
export type NewEvent =
  | Omit<StepEvent, Filled>
  | Omit<JoinEvent, Filled>
  | Omit<ReviewEvent, Filled>
  | Omit<ReadingEvent, Filled>
  | Omit<JapaEvent, Filled>
  | Omit<LettersEvent, Filled>
  | Omit<VowEvent, Filled>
  | Omit<PartEvent, Filled>
  | Omit<SharedPartEvent, Filled>
  | Omit<VowEndEvent, Filled>

export interface ProgressStore {
  read(): Promise<SavedProgress>
  addEvent(event: NewEvent): Promise<ProgressEvent>
  setSetting(key: string, value: SettingValue): Promise<void>
  /** Records that something is kept, or with null that it no longer is. It counts as newer than anything at `after`. */
  keep(name: string, value: string | null, after?: number): Promise<void>
  /** Combines progress from another device with what is here. */
  merge(other: SavedProgress): Promise<void>
  /** Replaces what is saved, for sync when a learner signs in. Everything else should use the methods above. */
  update(change: (saved: SavedProgress) => SavedProgress): Promise<void>
  /** Adds a file the learner chose, and says how many new entries of practice it held. */
  importFile(file: SavedProgress): Promise<number>
  /** Deletes everything saved so far, on this device and on any that sync with it. */
  clear(): Promise<void>
  /** Calls back after every change, including those made in another tab. Returns a way to stop. */
  subscribe(callback: () => void): () => void
  close(): void
}

const VERSION = 1

const finished = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((done, fail) => {
    request.onsuccess = () => done(request.result)
    request.onerror = () => fail(request.error)
  })

function openDatabase(name: string): Promise<IDBDatabase> {
  const request = indexedDB.open(name, VERSION)
  request.onupgradeneeded = () => {
    request.result.createObjectStore('events', { keyPath: 'id' })
    request.result.createObjectStore('settings')
    request.result.createObjectStore('meta')
  }
  return finished(request)
}

/** IndexedDB refuses the reactive objects that Svelte components pass around, so it is given plain copies. */
const plain = <T>(value: T): T => JSON.parse(JSON.stringify(value))

/** Fills in what the store adds to an event. */
export function stamp(event: NewEvent, clearedAt: number): ProgressEvent {
  const now = Date.now()
  // A clock that runs behind must not put a new event among the deleted ones.
  return { ...event, id: crypto.randomUUID(), at: Math.max(now, clearedAt + 1), day: dayOf(now) }
}

async function readAll(transaction: IDBTransaction): Promise<SavedProgress> {
  const settings = transaction.objectStore('settings')
  const [clearedAt, events, keys, values] = await Promise.all([
    finished<number | undefined>(transaction.objectStore('meta').get('clearedAt')),
    finished<SavedEvent[]>(transaction.objectStore('events').getAll()),
    finished(settings.getAllKeys()),
    finished<Setting[]>(settings.getAll()),
  ])
  const saved: SavedProgress = {
    ...emptyProgress(),
    clearedAt: clearedAt ?? 0,
    events,
    settings: Object.fromEntries(keys.map((key, index) => [String(key), values[index]!])),
  }
  // Merging with nothing puts the events in order.
  return mergeProgress(saved, emptyProgress())
}

function writeChanges(transaction: IDBTransaction, before: SavedProgress, after: SavedProgress): void {
  const events = transaction.objectStore('events')
  const old = new Map(before.events.map((event) => [event.id, event]))
  for (const event of after.events) {
    const known = old.get(event.id)
    if (!known || known.restored !== event.restored || known.at !== event.at) events.put(plain(event))
    old.delete(event.id)
  }
  for (const id of old.keys()) events.delete(id)

  const settings = transaction.objectStore('settings')
  for (const [key, setting] of Object.entries(after.settings)) {
    const known = before.settings[key]
    if (known?.at !== setting.at || known.value !== setting.value) settings.put(plain(setting), key)
  }
  for (const key of Object.keys(before.settings)) if (!(key in after.settings)) settings.delete(key)

  if (after.clearedAt !== before.clearedAt) transaction.objectStore('meta').put(after.clearedAt, 'clearedAt')
}

/** Opens the learner's saved progress. Rejects if the browser does not allow saving. */
export async function openStore(name = 'shloka-path'): Promise<ProgressStore> {
  const callbacks = new Set<() => void>()
  const notify = () => callbacks.forEach((callback) => callback())
  const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(name)
  if (channel) channel.onmessage = notify

  let database: Promise<IDBDatabase> | undefined
  let closed = false

  /** Opens the database again if the browser or an update in another tab closed it. */
  function connect(): Promise<IDBDatabase> {
    if (closed) return Promise.reject(new Error(t('The progress store is closed.')))
    if (database) return database
    const opening = openDatabase(name).then((db) => {
      const forget = () => { if (database === opening) database = undefined }
      db.onclose = forget
      db.onversionchange = () => { db.close(); forget() }
      return db
    })
    opening.catch(() => { if (database === opening) database = undefined })
    return (database = opening)
  }

  /** Runs one transaction, and resolves only once everything in it is safely saved. */
  async function run<T>(mode: IDBTransactionMode, work: (transaction: IDBTransaction) => Promise<T>): Promise<T> {
    const transaction = (await connect()).transaction(['events', 'settings', 'meta'], mode)
    const saved = new Promise<void>((done, fail) => {
      transaction.oncomplete = () => done()
      transaction.onabort = () => fail(transaction.error ?? new Error('The change was not saved.'))
    })
    const result = work(transaction)
    result.catch(() => {
      try { transaction.abort() } catch { /* It has already ended. */ }
    })
    const [value] = await Promise.all([result, saved])
    return value
  }

  async function write<T>(work: (transaction: IDBTransaction) => Promise<T>): Promise<T> {
    const value = await run('readwrite', work)
    notify()
    channel?.postMessage('changed')
    return value
  }

  const change = (work: (before: SavedProgress) => SavedProgress) =>
    write(async (transaction) => {
      const before = await readAll(transaction)
      const after = work(before)
      writeChanges(transaction, before, after)
      return { before, after }
    })

  try {
    await connect()
  } catch (error) {
    channel?.close()
    throw error
  }

  return {
    read: () => run('readonly', readAll),

    addEvent: (event) =>
      write(async (transaction) => {
        const clearedAt = await finished<number | undefined>(transaction.objectStore('meta').get('clearedAt'))
        const saved = plain(stamp(event, clearedAt ?? 0))
        await finished(transaction.objectStore('events').add(saved))
        return saved
      }),

    setSetting: (key, value) =>
      write(async (transaction) => {
        const settings = transaction.objectStore('settings')
        const [clearedAt, before] = await Promise.all([
          finished<number | undefined>(transaction.objectStore('meta').get('clearedAt')),
          finished<Setting | undefined>(settings.get(key)),
        ])
        const at = Math.max(Date.now(), (clearedAt ?? 0) + 1, (before?.at ?? 0) + 1)
        await finished(settings.put({ value, at } satisfies Setting, key))
      }),

    keep: (name, value, after = 0) =>
      write(async (transaction) => {
        const clearedAt = await finished<number | undefined>(transaction.objectStore('meta').get('clearedAt'))
        const now = Date.now()
        const at = Math.max(now, (clearedAt ?? 0) + 1, after + 1)
        const event: KeepEvent = { kind: 'keep', name, value, id: crypto.randomUUID(), at, day: dayOf(now) }
        await finished(transaction.objectStore('events').add(event))
      }),

    merge: async (other) => {
      await change((before) => mergeProgress(before, other))
    },

    update: async (replace) => {
      await change(replace)
    },

    importFile: async (file) => {
      const { before, after } = await change((current) => importProgress(current, file))
      const known = new Set(before.events.map((event) => event.id))
      return after.events.filter((event) => event.kind !== 'keep' && !known.has(event.id)).length
    },

    clear: async () => {
      await change((before) => {
        let clearedAt = Math.max(Date.now(), before.clearedAt)
        for (const event of before.events) clearedAt = Math.max(clearedAt, event.at, event.restored ?? 0)
        for (const setting of Object.values(before.settings)) clearedAt = Math.max(clearedAt, setting.at)
        return { ...emptyProgress(), clearedAt }
      })
    },

    subscribe(callback) {
      callbacks.add(callback)
      return () => callbacks.delete(callback)
    },

    close() {
      closed = true
      callbacks.clear()
      channel?.close()
      database?.then((db) => db.close(), () => {})
    },
  }
}

/** Asks the browser not to clear saved progress when space runs low. */
export async function requestPersistence(): Promise<boolean | 'unknown'> {
  try {
    if (!navigator.storage?.persist) return 'unknown'
    return (await navigator.storage.persisted()) || (await navigator.storage.persist())
  } catch {
    return 'unknown'
  }
}
