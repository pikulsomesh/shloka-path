/** Syllables in a quarter verse. A printed line holds one quarter or two. */
export const METRES: Record<string, number> = {
  anushtubh: 8,
  trishtubh: 11,
  indravajra: 11,
  upajati: 11,
  shalini: 11,
  jagati: 12,
  vamshastha: 12,
  manjubhashini: 13,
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
