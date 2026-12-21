// Recordings the learner chose to keep. They stay in this browser and are never sent anywhere.
import { fromInt16, SAMPLE_RATE, toInt16 } from './audio.ts'

const DATABASE = 'shloka-path-speech'
const STORE = 'takes'

const MESSAGES = {
  unavailable:
    'This browser will not keep recordings. Private browsing or blocked site data can cause this. Open the page in a normal window and try again.',
  full: 'There is no room left to keep this recording. Delete some old recordings and try again.',
  failed: 'The saved recordings could not be opened. Reload the page and try again.',
} as const

export type TakesCode = keyof typeof MESSAGES

/** `message` is written for the learner. `cause` holds the browser's own error. */
export class TakesError extends Error {
  readonly code: TakesCode

  constructor(code: TakesCode, cause?: unknown) {
    super(MESSAGES[code], { cause })
    this.name = 'TakesError'
    this.code = code
  }
}

export interface TakeInfo {
  id: string
  /** Milliseconds since 1970. */
  savedAt: number
  seconds: number
}

interface StoredTake extends TakeInfo {
  samples: Int16Array<ArrayBuffer>
}

/** Keeps a 16 kHz recording. A take with the same id is replaced. */
export async function saveTake(id: string, pcm: Float32Array): Promise<void> {
  const take: StoredTake = { id, savedAt: Date.now(), seconds: pcm.length / SAMPLE_RATE, samples: toInt16(pcm) }
  await run('readwrite', (store) => store.put(take))
}

/** Returns the 16 kHz recording, or undefined if there is none with this id. */
export async function readTake(id: string): Promise<Float32Array<ArrayBuffer> | undefined> {
  const take: StoredTake | undefined = await run('readonly', (store) => store.get(id))
  return take && fromInt16(take.samples)
}

/** Lists what is kept, newest first, without the sound itself. */
export async function listTakes(): Promise<TakeInfo[]> {
  const takes: StoredTake[] = await run('readonly', (store) => store.getAll())
  return takes
    .map(({ id, savedAt, seconds }) => ({ id, savedAt, seconds }))
    .sort((a, b) => b.savedAt - a.savedAt)
}

export async function deleteTake(id: string): Promise<void> {
  await run('readwrite', (store) => store.delete(id))
}

export async function deleteAllTakes(): Promise<void> {
  await run('readwrite', (store) => store.clear())
}

/** Does one thing in the store, and waits until the browser has really written it. */
async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const database = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(STORE, mode)
      const request = work(transaction.objectStore(STORE))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error ?? request.error)
    })
  } catch (error) {
    const full = error instanceof Error && error.name === 'QuotaExceededError'
    throw new TakesError(full ? 'full' : 'failed', error)
  } finally {
    database.close()
  }
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const refuse = (error: unknown) => {
      const full = error instanceof Error && error.name === 'QuotaExceededError'
      reject(new TakesError(full ? 'full' : 'unavailable', error))
    }
    try {
      // Missing altogether in some private windows; opening can also throw or fail there.
      const request = indexedDB.open(DATABASE, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => refuse(request.error)
    } catch (error) {
      refuse(error)
    }
  })
}
