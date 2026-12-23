// Turns the result for a line into what the page shows. No browser features, so Node can test it.
import type { LineResult, Verdict } from '../coach/types'
import { tipFor, type Tip } from './tips'

export interface Shown {
  text: string
  verdict: Verdict
  heard: string
  /** The printed word that the syllable starts in, counted from 0. */
  word: number
  /** Whether it is the first syllable that starts in this word. */
  begins: boolean
  tip: Tip
}

const letters = (text: string) => text.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}]/gu, '')

/** The syllables of a line, each with the printed word it belongs to. */
export function shownSyllables(printed: string, { syllables }: LineResult): Shown[] {
  // "oṃ aśoka" is chanted o-ma-śo-ka, but a syllable never starts with ṃ or ḥ in print.
  const texts = syllables.map(({ text }) => text)
  for (let i = 1; i < texts.length; i++) {
    const mark = /^[ṃḥ]+/u.exec(texts[i]!)?.[0]
    if (!mark) continue
    texts[i - 1] += mark
    texts[i] = texts[i]!.slice(mark.length)
  }
  const ends: number[] = []
  for (const word of printed.split(/\s+/).filter(Boolean)) ends.push((ends.at(-1) ?? 0) + letters(word).length)
  let at = 0
  let before = -1
  return syllables.map(({ verdict, heard }, i) => {
    const text = texts[i]!
    const word = Math.max(0, ends.findIndex((end) => at < end))
    at += letters(text).length
    const begins = word !== before
    before = word
    return { text, verdict, heard, word, begins, tip: tipFor(text, heard) }
  })
}
