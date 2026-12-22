import type { Meanings } from '../../content/types'

// One file for each text, fetched the first time it is needed.
const files = import.meta.glob<Meanings>('../../content/meanings/en/*.json', { import: 'default' })
const loaded = new Map<string, Promise<Meanings>>()

/** The longer meanings of a text in English. Empty when there are none. app/meanings/Meaning.svelte shows them in the chosen language. */
export async function meaningsOf(textId: string): Promise<Meanings> {
  const path = `../../content/meanings/en/${textId}.json`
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
