import type { Line } from '../../content/types'
import { METRES } from '../lib/metre'
import { isConsonant, isVowel, toSounds } from '../lib/sanskrit'

/** A run of sounds that carry the same marks, in Roman. */
export interface Run {
  roman: string
  /** A hyphen that was added to make the word easier to say. */
  gap?: boolean
  /** Its vowel is held for two beats. */
  long?: boolean
  /** It sounds different here from the word on its own, because of the word next to it. */
  changed?: boolean
}

/** One printed word, or the part of it that falls in this quarter. */
export interface Piece {
  /** Which printed word of the line it belongs to, counted from 0. */
  at: number
  runs: Run[]
}

const LONG = new Set(['ā', 'ī', 'ū', 'ṝ', 'e', 'ai', 'o', 'au'])

/**
 * Finds the sounds of the printed line that differ from the separate words where those words meet. The answer holds
 * positions in the line's sounds, counted without spaces.
 */
export function changedSounds(line: Pick<Line, 'printed' | 'words'>): Set<number> {
  let changed = known.get(line)
  if (!changed) known.set(line, (changed = compare(line)))
  return changed
}

/** Lines never change while the app is open, and the comparison is slow on a phone. */
const known = new WeakMap<object, Set<number>>()

function compare({ printed, words }: Pick<Line, 'printed' | 'words'>): Set<number> {
  const said = toSounds(printed.replaceAll(' ', ''))
  const alone = words.flatMap(({ form }, word) => toSounds(form.replaceAll(' ', '')).map((sound) => ({ sound, word })))

  // cost[i][j] is the fewest differences between the sounds from i and from j to the end.
  const cost = Array.from({ length: alone.length + 1 }, () => new Array<number>(said.length + 1).fill(0))
  for (let i = alone.length; i >= 0; i--) {
    for (let j = said.length; j >= 0; j--) {
      if (i === alone.length) cost[i]![j] = said.length - j
      else if (j === said.length) cost[i]![j] = alone.length - i
      else {
        const same = alone[i]!.sound === said[j] ? 0 : 1
        cost[i]![j] = Math.min(same + cost[i + 1]![j + 1]!, 1 + cost[i + 1]![j]!, 1 + cost[i]![j + 1]!)
      }
    }
  }

  const changed = new Set<number>()
  // A difference counts only next to a join that the text explains.
  const atJoin = (i: number) => {
    const word = alone[Math.min(i, alone.length - 1)]!.word
    const start = alone.findIndex((sound) => sound.word === word)
    const next = alone.findIndex((sound) => sound.word === word + 1)
    return (i - start <= 1 && !!words[word]!.join) || (next > 0 && next - i <= 2 && !!words[word + 1]!.join)
  }
  for (let i = 0, j = 0; i < alone.length || j < said.length; ) {
    const here = cost[i]![j]!
    const same = i < alone.length && j < said.length && alone[i]!.sound === said[j]
    if (same && here === cost[i + 1]![j + 1]) {
      i++
      j++
    } else if (i < alone.length && j < said.length && here === 1 + cost[i + 1]![j + 1]!) {
      // A final m written as ṃ is so regular that marking it would hide the changes that matter.
      if (atJoin(i) && !(alone[i]!.sound === 'm' && said[j] === 'ṃ')) changed.add(j)
      i++
      j++
    } else if (i < alone.length && here === 1 + cost[i + 1]![j]!) {
      // A sound fell silent, so the mark goes on the sound before it.
      if (atJoin(i) && j > 0) changed.add(j - 1)
      i++
    } else {
      if (atJoin(i)) changed.add(j)
      j++
    }
  }
  return changed
}

/**
 * Splits a line into the quarters it is chanted in, then into printed words, then into runs of sounds with their marks.
 * The line stays whole when its quarter ends inside a piece. In Devanagari a mark covers the whole written syllable.
 */
export function markLine(line: Line, view: 'easy' | 'printed', metre: string, bySyllable: boolean): Piece[][] {
  const quarter = METRES[metre]
  const changed = changedSounds(line)
  const quarters: Piece[][] = [[]]
  let syllables = 0
  let position = 0

  for (const [at, word] of line[view].split(' ').entries()) {
    let piece: Piece = { at, runs: [] }
    const parts = word.split('-')
    for (const [p, part] of parts.entries()) {
      if (p > 0) piece.runs.push({ roman: '-', gap: true })
      if (syllables === quarter && quarters.length === 1) {
        if (piece.runs.length > 0) quarters[0]!.push(piece)
        quarters.push([])
        piece = { at, runs: [] }
      }
      let unit: Required<Omit<Run, 'gap'>> = { roman: '', long: false, changed: false }
      const flush = () => {
        const last = piece.runs.at(-1)
        const { roman, long, changed } = unit
        if (!roman) return
        if (last && !last.gap && !last.long && !last.changed && !long && !changed) last.roman += roman
        else piece.runs.push({ roman, ...(long && { long }), ...(changed && { changed }) })
        unit = { roman: '', long: false, changed: false }
      }
      let vowelSeen = false
      for (const sound of toSounds(part)) {
        if (!bySyllable || ((isConsonant(sound) || isVowel(sound)) && vowelSeen)) {
          flush()
          vowelSeen = false
        }
        unit.roman += sound
        if (isVowel(sound)) {
          vowelSeen = true
          syllables++
          if (LONG.has(sound)) unit.long = true
        }
        if (changed.has(position)) unit.changed = true
        position++
      }
      flush()
    }
    quarters.at(-1)!.push(piece)
  }
  return quarters
}

const escape = (text: string): string => text.replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`)

/**
 * The marks as plain HTML. A long page has thousands of them, and a component block for each is slow on a phone.
 * Everything from the text is escaped, so that a pasted verse cannot add tags of its own.
 */
export const runsToHtml = (runs: Run[], show: (roman: string) => string): string =>
  runs
    .map(({ roman, gap, long, changed }) => {
      if (gap) return '<span class="break">-</span><wbr>'
      const text = escape(show(roman))
      const marks = [long && 'long', changed && 'changed'].filter(Boolean).join(' ')
      return marks ? `<span class="${marks}">${text}</span>` : text
    })
    .join('')
