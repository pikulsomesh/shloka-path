import type { Verse } from '../../content/types'

let file: Promise<Record<string, string>> | undefined

/** The meaning in words for a ten-year-old. Only the 107 verses of names have one so far. */
export async function simpleMeaningOf(verse: Verse): Promise<string | undefined> {
  file ??= import('../../content/simple/vsn.json').then((loaded) => loaded.default.verses)
  try {
    return (await file)[verse.id]
  } catch (error) {
    file = undefined // So that the next try fetches it again.
    throw error
  }
}
