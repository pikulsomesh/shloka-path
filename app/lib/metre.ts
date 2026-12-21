/** Syllables in a quarter verse. A printed line holds one quarter or two. */
export const METRES: Record<string, number> = {
  anushtubh: 8,
  trishtubh: 11,
  indravajra: 11,
  upajati: 11,
  shalini: 11,
  rathoddhata: 11,
  svagata: 11,
  jagati: 12,
  vamshastha: 12,
  indravamsha: 12,
  bhujangaprayata: 12,
  totaka: 12,
  drutavilambita: 12,
  sragvini: 12,
  praharshini: 13,
  vasantatilaka: 14,
  malini: 15,
  panchachamara: 16,
  mandakranta: 17,
  shikharini: 17,
  prithvi: 17,
  harini: 17,
  shardulavikridita: 19,
  sragdhara: 21,
}

/** Metres that fix the length of a line in time, not in syllables. tools/newtext/metre.ts measures them. */
export const TIMED_METRES = new Set(['arya', 'giti', 'upagiti', 'udgiti'])

export function fitsMetre(syllables: number, metre: string): boolean {
  if (metre === 'prose' || TIMED_METRES.has(metre)) return true
  const quarter = METRES[metre]
  if (!quarter) throw new Error(`Unknown metre "${metre}". Add it to app/lib/metre.ts`)
  return syllables === quarter || syllables === quarter * 2
}
