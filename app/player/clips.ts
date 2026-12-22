import { countSyllables } from '../lib/sanskrit.ts'

/** The clips of a text or long book by verse: the line counted from 0, its length in seconds, and the start of its checksum. */
export type ClipList = Record<string, [line: number, seconds: number, version: string][]>
/** By clip: the word that begins the second half (0 when there is none), then when each printed word starts, in seconds. */
export type ClipTimes = Record<string, number[]>
/** What is needed to save the clips on the device, by text or long book. */
export type ClipFiles = Record<string, [id: string, bytes: number, sha256: string][]>

/** The word that begins the second quarter of a line, if the line holds two and a word begins there. */
export function halfWord(printed: string, quarter: number | undefined): number | undefined {
  if (!quarter || countSyllables(printed) !== 2 * quarter) return undefined
  let syllables = 0
  const word = printed.split(' ').findIndex((each) => {
    if (syllables === quarter) return true
    syllables += countSyllables(each)
    return false
  })
  return word > 0 ? word : undefined
}
