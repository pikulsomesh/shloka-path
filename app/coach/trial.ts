// The stage 2 trial: 10 shlokas said well, and the same 10 with one deliberate mistake in each half verse.
import { align } from './align.ts'
import { readSounds, syllables } from './sounds.ts'
import type { LineResult, SyllableResult } from './types.ts'

/** What to say in place of what is printed. One entry for each half of name verses 1 to 10, in order. */
const MISTAKES: [printed: string, said: string][] = [
  ['kāro', 'karo'],
  ['bhāvanaḥ', 'bhāvana'],
  ['muktānāṃ', 'muktanāṃ'],
  ['puruṣaḥ', 'puruṣa'],
  ['netā', 'neta'],
  ['keśavaḥ', 'kevaśaḥ'],
  ['śarvaḥ', 'śarva'],
  ['bhāvano', 'bhavano'],
  ['mahā', 'ma'],
  ['vidhātā', 'vitādhā'],
  ['hṛṣīkeśaḥ', 'hṛṣikeśaḥ'],
  ['sthaviro', 'stharo'],
  ['agrāhyaḥ', 'agrahyaḥ'],
  ['pavitraṃ', 'vipatraṃ'],
  ['prāṇadaḥ', 'prāṇada'],
  ['bhūgarbho', 'bhugarbho'],
  ['medhāvī', 'medhavī'],
  ['durādharṣaḥ', 'dudharṣaḥ'],
  ['retāḥ', 'retaḥ'],
  ['vyālaḥ', 'vyalaḥ'],
]

export type TrialSet = 'good' | 'mistakes'

export interface Task {
  id: string
  set: TrialSet
  verse: number
  half: 1 | 2
  printed: string
  /** The line to chant, in easy pieces, cut around the changed part. */
  before: string
  change?: { printed: string; said: string }
  after: string
  /** Syllables that are meant to come out wrong, counted from 0. */
  slips: number[]
}

/** Which printed syllables are said wrongly when `said` is chanted instead. */
export function slipsIn(printed: string, said: string): number[] {
  const sounds = readSounds(printed)
  const { right, added } = align(sounds.map((s) => s.sound), readSounds(said).map((s) => s.sound))
  return syllables(sounds).flatMap(({ start, end }, n) =>
    right.slice(start, end).every(Boolean) && !added.some(({ after }) => after >= start && after < end) ? [] : [n],
  )
}

export function buildTasks(verses: { number?: number; lines: { printed: string; easy: string }[] }[]): Task[] {
  const lines = verses.slice(0, 10).flatMap((verse, v) => verse.lines.slice(0, 2).map((line, h) => ({ ...line, verse: verse.number ?? v + 1, half: (h + 1) as 1 | 2 })))
  const make = (set: TrialSet) =>
    lines.map(({ printed, easy, verse, half }, n): Task => {
      const base = { id: `${set}-${verse}-${half}`, set, verse, half, printed }
      if (set === 'good') return { ...base, before: easy, after: '', slips: [] }
      const [from, to] = MISTAKES[n]!
      const at = easy.indexOf(from)
      if (at < 0) throw new Error(`"${from}" is not in "${easy}"`)
      const [before, after] = [easy.slice(0, at), easy.slice(at + from.length)]
      return { ...base, before, change: { printed: from, said: to }, after, slips: slipsIn(printed, before + to + after) }
    })
  return [...make('good'), ...make('mistakes')]
}

/** One scored recording. Holds no sound. */
export interface TakeResult {
  result: LineResult
  /** Syllables the person says they got wrong, whether asked to or not. */
  slips: number[]
  seconds: number
  /** From the end of the recording to the score. */
  ms: number
  at: string
}

export const LIMITS = { wronglyMarked: 1 / 20, caught: 7 / 10, seconds: 5 }

export interface Summary {
  takes: number
  right: { total: number; practise: number; unclear: number }
  mistakes: { total: number; practise: number; unclear: number }
  /** The slowest score, in seconds. */
  slowest: number
}

/** Neighbouring wrong syllables, as in two that were swapped, are one mistake. */
function groups(slips: number[]): number[][] {
  const out: number[][] = []
  for (const n of [...slips].sort((a, b) => a - b)) {
    if (out.at(-1)?.at(-1) === n - 1) out.at(-1)!.push(n)
    else out.push([n])
  }
  return out
}

export function summarise(takes: TakeResult[]): Summary {
  const right = { total: 0, practise: 0, unclear: 0 }
  const mistakes = { total: 0, practise: 0, unclear: 0 }
  const count = (into: typeof right, list: SyllableResult[]) => {
    into.total++
    if (list.some((s) => s.verdict === 'practise')) into.practise++
    else if (list.some((s) => s.verdict === 'unclear')) into.unclear++
  }
  for (const { result, slips } of takes) {
    result.syllables.forEach((syllable, n) => slips.includes(n) || count(right, [syllable]))
    for (const group of groups(slips)) count(mistakes, group.map((n) => result.syllables[n]!))
  }
  return { takes: takes.length, right, mistakes, slowest: Math.max(0, ...takes.map((take) => take.ms)) / 1000 }
}
