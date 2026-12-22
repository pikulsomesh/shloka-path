import { fingerprint } from '../meanings/fingerprint'
import { settings } from '../lib/settings.svelte'

/** content/book-meanings/<language>/<book>.json: by the verse's address, a mark of the English it was made from, and the translation. */
export type BookMeanings = Record<string, [of: string, translation: string]>

const urls = import.meta.glob<string>('../../content/book-meanings/*/*.json', { query: '?url', import: 'default', eager: true })

/** The files with the meanings of a book, in one language or in all of them. */
export const meaningFilesOf = (book: string, language = '\\w+'): string[] => {
  const wanted = new RegExp(`/${language}/${book}\\.json$`)
  return Object.entries(urls).flatMap(([path, url]) => (wanted.test(path) ? [url] : []))
}

let loaded = $state.raw<Record<string, BookMeanings>>({})
const keyOf = (book: string) => `${settings.meanings}/${book}`

/** Fetches the meanings of a book in the chosen language. Without a connection they stay in English until the next try. */
export async function loadBookMeanings(book: string): Promise<void> {
  const key = keyOf(book)
  const [url] = meaningFilesOf(book, settings.meanings)
  if (!url || loaded[key]) return
  try {
    const response = await fetch(url)
    if (!response.ok) return
    const file: BookMeanings = await response.json()
    loaded = { ...loaded, [key]: file }
  } catch {
    // The English is there.
  }
}

/** What has been loaded in the chosen language. It is another object once it has arrived. */
export const meaningsOf = (book: string): BookMeanings | undefined => loaded[keyOf(book)]

/** The number of a verse, or its place in the chapter where it has none. */
export const nameOfBlock = ({ number }: { number?: string }, i: number): string => number ?? `x${i}`

/** A verse's meaning in the chosen language, or in English when it is not translated or its English has changed since. */
export function bookMeaning(book: string, address: string, english: string): { text: string; lang: string } {
  const [of, text] = meaningsOf(book)?.[address] ?? []
  return text && of === fingerprint(english) ? { text, lang: settings.meanings } : { text: english, lang: 'en' }
}
