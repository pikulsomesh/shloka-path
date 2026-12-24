import { settings } from '../lib/settings.svelte'
import { meaningFilesOf } from './meanings.svelte'
import type { BookIndex, IndexedChapter, PackedChapter } from './types'

const urls = import.meta.glob<string>('./packed/*/*.json', { query: '?url', import: 'default', eager: true })
const urlOf = (book: string, file: string): string => {
  const url = urls[`./packed/${book}/${file}.json`]
  if (!url) throw new Error(`There is no ${file} in ${book}`)
  return url
}

const open = new Map<string, Promise<unknown>>()
/** The files last opened. A few are enough to turn back and forth, and a phone should not hold a whole book. */
const KEEP = 6

function load<T>(url: string): Promise<T> {
  let answer = open.get(url)
  if (answer) open.delete(url)
  else {
    answer = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`${response.status}`)
      return response.json()
    })
    answer.catch(() => open.delete(url)) // So that the next try asks again.
  }
  open.set(url, answer)
  for (const old of [...open.keys()].slice(0, -KEEP)) open.delete(old)
  return answer as Promise<T>
}

export const loadIndex = (book: string): Promise<BookIndex> => load(urlOf(book, 'index'))

export async function loadChapter(book: string, division: string, chapter: IndexedChapter): Promise<PackedChapter> {
  const file = await load<Record<string, PackedChapter>>(urlOf(book, chapter.file))
  return file[`${division}/${chapter.id}`]!
}

/** The service worker keeps every packed file that is opened. The name is in tools/sw-template.js too. */
const CACHE = 'shloka-path-fonts'

/** The files of a book, or of one part of it. The index belongs to both, because no chapter opens without it. */
const filesOf = (book: string, division?: string): string[] =>
  Object.entries(urls).flatMap(([path, url]) => {
    const start = `./packed/${book}/`
    return path.startsWith(division ? `${start}${division}-` : start) || path === `${start}index.json` ? [url] : []
  })

/** How much of a book is on this device, from 0 to 1. Undefined where nothing can be kept. */
export async function savedPart(book: string, division?: string): Promise<number | undefined> {
  if (!navigator.serviceWorker?.controller) return undefined
  try {
    const cache = await caches.open(CACHE)
    const kept = new Set((await cache.keys()).map(({ url }) => new URL(url).pathname))
    const files = [...filesOf(book, division), ...meaningFilesOf(book, settings.meanings, division)]
    return files.filter((url) => kept.has(new URL(url, location.href).pathname)).length / files.length
  } catch {
    return undefined
  }
}

/** Saves the whole book by opening each of its files once, because the service worker keeps what is opened. */
export async function saveBook(book: string, progress: (part: number) => void, division?: string): Promise<void> {
  const files = [...filesOf(book, division), ...meaningFilesOf(book, settings.meanings, division)]
  let next = 0
  let done = 0
  const worker = async () => {
    while (next < files.length) {
      const response = await fetch(files[next++]!)
      if (!response.ok) throw new Error(`${response.status}`)
      await response.arrayBuffer()
      progress(++done / files.length)
    }
  }
  await Promise.all([worker(), worker(), worker()])
}

export async function removeBook(book: string, division?: string): Promise<void> {
  const cache = await caches.open(CACHE)
  const files = new Set(filesOf(book, division).filter((url) => !division || url !== urlOf(book, 'index')).concat(meaningFilesOf(book, undefined, division)).map((url) => new URL(url, location.href).pathname))
  for (const request of await cache.keys()) if (files.has(new URL(request.url).pathname)) await cache.delete(request)
}
