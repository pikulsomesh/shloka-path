import type { Confidence, Line, Word } from '../content/types.ts'
import { comparable, join, joinAll } from './sandhi.ts'

/** One word of a draft: its parts, before it is placed in the line. */
export interface Division {
  parts: string[]
  confidence: Confidence
  /** The number of the name, and its usual spelling where that is known. Missing for small words. */
  name?: { n: number; roman?: string }
}

/** Reads "tri+kakubh+dhāma?". + joins parts and _ joins the separate words of one name. ? is medium and ?? low. */
export function readDivision(text: string): Pick<Division, 'parts' | 'confidence'> {
  const [, division, doubt] = /^(.+?)(\?*)$/.exec(text)!
  return { parts: division!.split(/[+_]/), confidence: (['high', 'medium', 'low'] as const)[doubt!.length]! }
}

/** Joins the words of a line, and refuses them if they do not give the printed line. */
export function buildLine(easy: string, divisions: Division[], where: string): Omit<Line, 'variants'> {
  const printed = easy.replaceAll('-', '')
  // Where each word starts in the line, counted without spaces.
  const starts: number[] = []
  let line = ''
  const words = divisions.map(({ parts, confidence, name }): Word => {
    const { text, changes } = joinAll(parts)
    const form = name?.roman && comparable(name.roman) === comparable(text) ? name.roman : text
    const joined = line ? join(line, text) : { text, change: null }
    line = joined.text
    starts.push(line.length - text.length)
    return {
      ...(name ? { name: name.n } : {}),
      form,
      parts,
      at: [],
      ...(changes.length ? { inside: changes } : {}),
      ...(joined.change ? { join: joined.change } : {}),
      confidence,
    }
  })
  if (comparable(line) !== comparable(printed)) throw new Error(`${where}: the words give "${line}", not "${printed}"`)

  let end = 0
  const ends = printed.split(' ').map((word) => (end += word.length))
  const printedWordAt = (letter: number) => ends.findIndex((limit) => letter < limit)
  words.forEach((word, k) => {
    const first = printedWordAt(starts[k]!)
    const last = printedWordAt((starts[k + 1] ?? end) - 1)
    for (let at = first; at <= last; at++) word.at.push(at)
  })
  return { printed, easy, words }
}
