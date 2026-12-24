import type { Verse } from '../../content/types.ts'
import { countSyllables } from './sanskrit.ts'

/** Syllables in a quarter verse. A printed line holds one quarter or two. */
export const METRES: Record<string, number> = {
  anushtubh: 8,
  trishtubh: 11,
  indravajra: 11,
  upajati: 11,
  shalini: 11,
  rathoddhata: 11,
  svagata: 11,
  dodhaka: 11,
  shuddhakamada: 11,
  jagati: 12,
  vamshastha: 12,
  indravamsha: 12,
  bhujangaprayata: 12,
  totaka: 12,
  // Its quarters have 12 and 13 syllables by turns, so this is the average. A line holds two of them.
  pushpitagra: 12.5,
  // Also mixed: quarters of 10 and 11 syllables, and of 11 and 12.
  viyogini: 10.5,
  malabharini: 11.5,
  // Its quarters have 11 and 12 syllables by turns.
  aparavaktra: 11.5,
  drutavilambita: 12,
  sragvini: 12,
  praharshini: 13,
  manjubhashini: 13,
  rucira: 13,
  vasantatilaka: 14,
  malini: 15,
  tunaka: 15,
  panchachamara: 16,
  mandakranta: 17,
  shikharini: 17,
  prithvi: 17,
  harini: 17,
  charchari: 18,
  shardulavikridita: 19,
  sragdhara: 21,
  // The beat of the Mahiṣāsura Mardinī Stotram, named here after its first word: four light syllables, then six times
  // a heavy one with two light ones, then a heavy one.
  ayigiri: 23,
}

/**
 * Metres that fix the length of a line in time, not in syllables. tools/newtext/metre.ts measures them, except song,
 * for the songs of the Gīta Govinda. Each keeps a beat of its own, which tests/unit/songs.test.ts counts.
 */
export const TIMED_METRES = new Set(['arya', 'giti', 'upagiti', 'udgiti', 'matrasamaka', 'song'])

export function fitsMetre(syllables: number, metre: string): boolean {
  if (metre === 'prose' || metre === 'names' || TIMED_METRES.has(metre)) return true
  const quarter = METRES[metre]
  if (!quarter) throw new Error(`Unknown metre "${metre}". Add it to app/lib/metre.ts`)
  return syllables === quarter || syllables === quarter * 2
}

/** The mark printed after a line: one daṇḍa at each half verse, two at the end. A quarter on its own line has none. */
export function dandaAfter(verse: Pick<Verse, 'metre' | 'lines'>, line: number): '' | '।' | '॥' {
  if (verse.metre === 'prose') return line === verse.lines.length - 1 ? '।' : ''
  if (line === verse.lines.length - 1) return '॥'
  // A list with one name on each line.
  if (verse.metre === 'names') return '।'
  const quarters = verse.lines
    .slice(0, line + 1)
    .reduce((sum, { printed }) => sum + (countSyllables(printed) <= METRES[verse.metre]! + 2 ? 1 : 2), 0)
  return quarters % 2 === 0 ? '।' : ''
}
