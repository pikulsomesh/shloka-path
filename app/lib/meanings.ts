import type { Meanings } from '../../content/types'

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
