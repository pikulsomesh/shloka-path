import type { Verse } from '../../content/types'

let file: Promise<Record<string, string>> | undefined

/** The meanings of the 107 verses of names in words for a ten-year-old, by verse. No other verse has one so far. */
export async function simpleMeanings(): Promise<Record<string, string>> {
  file ??= import('../../content/simple/vsn.json').then((loaded) => loaded.default.verses)
  try {
    return await file
  } catch (error) {
    file = undefined // So that the next try fetches it again.
    throw error
  }
}

export const simpleMeaningOf = async (verse: Verse): Promise<string | undefined> => (await simpleMeanings())[verse.id]
