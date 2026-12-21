// Lines up the sounds that were expected with the sounds that were heard.
import { isVowel } from '../lib/sanskrit.ts'
import { echoOf } from './sounds.ts'

const PLACES = ['kṅ', 'cñ', 'ṭṇ', 'tn', 'pm']
const place = (s: string) => PLACES.findIndex((row) => row.includes(s[0]!.replace('g', 'k').replace('j', 'c').replace('ḍ', 'ṭ').replace('d', 't').replace('b', 'p')))
const isNasal = (s: string) => 'ṅñṇnmṃ'.includes(s)
const isHiss = (s: string) => 'śṣsḥ'.includes(s)
const SHORT: Record<string, string> = { ā: 'a', ī: 'i', ū: 'u', ṝ: 'ṛ', ai: 'e', au: 'o' }
const shorten = (s: string) => SHORT[s] ?? s

export const sameButLength = (a: string, b: string): boolean => isVowel(a) && isVowel(b) && shorten(a) === shorten(b)

/** How different two sounds are, from 0 to about 1. A vowel is never lined up with a consonant. */
function distance(a: string, b: string): number {
  if (a === b) return 0
  if (isVowel(a) !== isVowel(b)) return 9
  if (isVowel(a)) return sameButLength(a, b) ? 0.3 : 0.7
  if (isNasal(a) && isNasal(b)) return 0.4
  if (isHiss(a) && isHiss(b)) return 0.4
  if (isNasal(a) || isNasal(b) || isHiss(a) || isHiss(b)) return 1
  if ('bv'.includes(a) && 'bv'.includes(b)) return 0.3
  if (place(a) >= 0 && place(a) === place(b)) return 0.4
  if (place(a) >= 0 && place(b) >= 0) return 0.6
  return 1
}
const GAP = 0.8

/** ṛ is said "ri" or "ru", and a final ḥ is said with a faint echo of its vowel. Neither is a mistake. */
function alike(two: string[], one: string, before: string | undefined): boolean {
  const [first, second] = two
  if (one === 'ṛ' || one === 'ḷ') return first === (one === 'ṛ' ? 'r' : 'l') && (second === 'i' || second === 'u')
  return one === 'ḥ' && first === 'h' && before !== undefined && second === echoOf(before)
}

export interface Alignment {
  /** For each expected sound, what was heard in its place. Empty if it was missing. */
  heard: string[][]
  right: boolean[]
  /** Sounds heard with no expected partner. `after` is the expected sound before them, or -1. */
  added: { after: number; sounds: string[] }[]
}

export function align(expected: string[], heard: string[]): Alignment {
  const rows = expected.length + 1
  const cols = heard.length + 1
  const cost = new Float64Array(rows * cols).fill(Infinity)
  const from = new Uint8Array(rows * cols) // expected sounds used * 4 + heard sounds used
  cost[0] = 0
  const step = (i: number, j: number, di: number, dj: number, extra: number) => {
    const at = (i + di) * cols + j + dj
    const total = cost[i * cols + j]! + extra
    if (i + di < rows && j + dj < cols && total < cost[at]! - 1e-9) {
      cost[at] = total
      from[at] = di * 4 + dj
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      if (i < rows - 1 && j < cols - 1) step(i, j, 1, 1, distance(expected[i]!, heard[j]!))
      if (i < rows - 1 && j < cols - 2 && alike(heard.slice(j, j + 2), expected[i]!, expected[i - 1])) step(i, j, 1, 2, 0)
      if (i < rows - 2 && j < cols - 1 && alike(expected.slice(i, i + 2), heard[j]!, heard[j - 1])) step(i, j, 2, 1, 0)
      step(i, j, 1, 0, GAP)
      step(i, j, 0, 1, GAP)
    }
  }
  const result: Alignment = { heard: expected.map(() => []), right: expected.map(() => false), added: [] }
  for (let i = rows - 1, j = cols - 1; i > 0 || j > 0; ) {
    const di = from[i * cols + j]! >> 2
    const dj = from[i * cols + j]! & 3
    const same = cost[i * cols + j] === cost[(i - di) * cols + j - dj]
    i -= di
    j -= dj
    const sounds = heard.slice(j, j + dj)
    if (di === 0) {
      const last = result.added.at(-1)
      if (last?.after === i - 1) last.sounds.unshift(...sounds)
      else result.added.push({ after: i - 1, sounds })
      continue
    }
    result.heard[i] = sounds
    for (let n = i; n < i + di; n++) result.right[n] = same
  }
  result.added.reverse()
  return result
}
