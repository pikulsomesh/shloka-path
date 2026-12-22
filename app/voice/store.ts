// Recordings of people's voices. They stay in this browser: they are never sent anywhere and never synced.
import type { Stretch } from './shape'
import { t } from '../lib/labels'

export interface Voice {
  id: string
  name: string
}

/** What is known about one recorded verse, apart from its sound. */
export interface Take {
  /** Voice id and verse id, with a slash between them. */
  key: string
  voice: string
  verse: string
  lines: Stretch[]
}

/** The sound, at the player's sample rate. */
export type Sound = Int16Array<ArrayBuffer>

const DATABASE = 'shloka-path-voices'

export class VoiceError extends Error {}

export const keyOf = (voice: string, verse: string) => `${voice}/${verse}`

export const readAll = (): Promise<[Voice[], Take[]]> =>
  run('readonly', (store) => [store('voices').getAll(), store('takes').getAll()])

export async function readSound(voice: string, verse: string): Promise<Sound | undefined> {
  const [sound] = await run<[Sound | undefined]>('readonly', (store) => [store('sounds').get(keyOf(voice, verse))])
  return sound
}

export const putVoice = (voice: Voice) => run('readwrite', (store) => [store('voices').put(voice)])

/** Keeps several verses together or none of them. A verse recorded before is replaced. */
export const putTakes = (takes: { take: Take; sound: Sound }[]) =>
  run('readwrite', (store) => takes.flatMap(({ take, sound }) => [store('takes').put(take), store('sounds').put(sound, take.key)]))

export const removeTake = (key: string) =>
  run('readwrite', (store) => [store('takes').delete(key), store('sounds').delete(key)])

export const removeVoice = (id: string) => {
  const own = IDBKeyRange.bound(`${id}/`, `${id}/\uffff`)
  return run('readwrite', (store) => [store('voices').delete(id), store('takes').delete(own), store('sounds').delete(own)])
}

export const removeAll = () => run('readwrite', (store) => (['voices', 'takes', 'sounds'] as const).map((name) => store(name).clear()))

type Stores = (name: 'voices' | 'takes' | 'sounds') => IDBObjectStore

/** Does everything in one go, and waits until the browser has really written it. */
async function run<T extends unknown[]>(mode: IDBTransactionMode, work: (store: Stores) => IDBRequest[]): Promise<T> {
  const database = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(['voices', 'takes', 'sounds'], mode)
      const requests = work((name) => transaction.objectStore(name))
      transaction.oncomplete = () => resolve(requests.map(({ result }) => result) as T)
      transaction.onabort = () => reject(transaction.error)
    })
  } catch (error) {
    const full = error instanceof DOMException && error.name === 'QuotaExceededError'
    throw new VoiceError(
      full
        ? t('There is no room left on this device for the recording. Nothing was saved.')
        : t('The recordings on this device could not be opened. Reload the page and try again.'),
      { cause: error },
    )
  } finally {
    database.close()
  }
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const refuse = (cause: unknown) =>
      reject(new VoiceError(t('This browser will not keep recordings. A private window can cause this.'), { cause }))
    try {
      const request = indexedDB.open(DATABASE, 1)
      request.onupgradeneeded = () => {
        request.result.createObjectStore('voices', { keyPath: 'id' })
        request.result.createObjectStore('takes', { keyPath: 'key' })
        request.result.createObjectStore('sounds')
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => refuse(request.error)
    } catch (error) {
      refuse(error)
    }
  })
}
