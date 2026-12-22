import type { Meaning, Meanings, Name, Verse } from '../../content/types'
import { findVerse, names } from './text'

// One file for each language and text, fetched the first time it is needed.
const files = import.meta.glob<Meanings>('../../content/meanings/*/*.json', { import: 'default' })
const loaded = new Map<string, Promise<Meanings>>()

/** The longer meanings of a text in a language. Empty when there are none. */
export async function meaningsOf(textId: string, language = 'en'): Promise<Meanings> {
  const path = `../../content/meanings/${language}/${textId}.json`
  const load = files[path]
  if (!load) return { verses: {} }
  if (!loaded.has(path)) loaded.set(path, load())
  try {
    return await loaded.get(path)!
  } catch (error) {
    loaded.delete(path) // So that the next try fetches it again.
    throw error
  }
}

/** The longer meaning of one name. Only the Viṣṇu Sahasranāma explains its names one by one so far. */
export const meaningOfName = async (name: Name, language?: string): Promise<Meaning | undefined> =>
  names[name.n - 1] === name ? (await meaningsOf('vsn', language)).names?.[name.n] : undefined

/** The longer meaning of a verse. */
export async function meaningOfVerse(verse: Verse, language?: string): Promise<Meaning | undefined> {
  const text = findVerse(verse.id)?.text
  return text && (await meaningsOf(text.id, language)).verses[verse.id]
}
