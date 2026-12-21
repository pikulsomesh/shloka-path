import type { Verse } from '../../content/types'
import { countSyllables } from './sanskrit'

/** Syllables in a quarter verse. A printed line holds one quarter or two. */
export const METRES: Record<string, number> = {
  anushtubh: 8,
  trishtubh: 11,
  indravajra: 11,
  upajati: 11,
  shalini: 11,
  jagati: 12,
  vamshastha: 12,
  vasantatilaka: 14,
  malini: 15,
  mandakranta: 17,
  shikharini: 17,
  shardulavikridita: 19,
  sragdhara: 21,
}

export function fitsMetre(syllables: number, metre: string): boolean {
  if (metre === 'prose') return true
  const quarter = METRES[metre]
  if (!quarter) throw new Error(`Unknown metre "${metre}". Add it to app/lib/metre.ts`)
  return syllables === quarter || syllables === quarter * 2
}

/** The mark printed after a line: one daṇḍa at each half verse, two at the end. A quarter on its own line has none. */
export function dandaAfter(verse: Pick<Verse, 'metre' | 'lines'>, line: number): '' | '।' | '॥' {
  if (verse.metre === 'prose') return line === verse.lines.length - 1 ? '।' : ''
  if (line === verse.lines.length - 1) return '॥'
  const quarters = verse.lines
    .slice(0, line + 1)
    .reduce((sum, { printed }) => sum + (countSyllables(printed) <= METRES[verse.metre]! + 2 ? 1 : 2), 0)
  return quarters % 2 === 0 ? '।' : ''
}
