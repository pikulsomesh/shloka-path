// The places where the wording we print differs from the open data. The list is content/sources/vsn-readings.json.

export interface Reading {
  verse: number
  line: number
  source: string
  printed: string
  kind: 'word' | 'division' | 'order' | 'spelling' | 'spacing' | 'names'
  note: string
  names?: { name: number; source: string; printed: string; meaning?: string }[]
}

/** Turns the source's lines of one verse into the lines we print. Throws if a reading is not there exactly once. */
export function applyReadings(verse: number, lines: string[], readings: Reading[]): string[] {
  const result = [...lines]
  for (const { line, source, printed } of readings.filter((reading) => reading.verse === verse)) {
    const text = result[line - 1] ?? ''
    if (text.split(source).length !== 2) throw new Error(`Verse ${verse}, line ${line}: "${source}" is not there exactly once`)
    result[line - 1] = text.replace(source, printed)
  }
  return result
}
