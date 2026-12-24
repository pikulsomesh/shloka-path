import { settings } from '../lib/settings.svelte'

/** Made by tools/books/pack.ts: for each file of chapters, one with the meanings of those chapters in a language, by the verse's address. */
const urls = import.meta.glob<string>('./packed-in/*/*/*.json', { query: '?url', import: 'default', eager: true })

/** The files with the meanings of a book or of one part of it, in one language or in all of them. */
export const meaningFilesOf = (book: string, language = '\\w+', division = ''): string[] => {
  const wanted = new RegExp(`/${language}/${book}/${division && `${division}-`}[^/]+$`)
  return Object.entries(urls).flatMap(([path, url]) => (wanted.test(path) ? [url] : []))
}

type Meanings = Record<string, string>
let loaded = $state.raw<Record<string, Meanings>>({})
/** A few are enough to turn back and forth, and a phone should not hold a whole book. */
const KEEP = 6
const keyOf = (book: string, file: string) => `./packed-in/${settings.meanings}/${book}/${file}.json`

/** Fetches the meanings for a file of chapters in the chosen language. Without a connection they stay in English until the next try. */
export async function loadBookMeanings(book: string, file: string): Promise<void> {
  const key = keyOf(book, file)
  const url = urls[key]
  if (!url || loaded[key]) return
  try {
    const response = await fetch(url)
    if (!response.ok) return
    const meanings: Meanings = await response.json()
    loaded = Object.fromEntries([...Object.entries(loaded).slice(1 - KEEP), [key, meanings]])
  } catch {
    // The English is there.
  }
}

/** What has been loaded in the chosen language. It is another object once it has arrived. */
export const meaningsOf = (book: string, file: string): Meanings | undefined => loaded[keyOf(book, file)]

/** A verse's meaning in the chosen language, or in English when it is not translated or its English has changed since. */
export function bookMeaning(book: string, file: string, address: string, english: string): { text: string; lang: string } {
  const text = meaningsOf(book, file)?.[address]
  return text ? { text, lang: settings.meanings } : { text: english, lang: 'en' }
}
