// Scores one chanted line, syllable by syllable. No browser features, so Node can import this file directly.
import { isConsonant, isVowel } from '../lib/sanskrit.ts'
import { align, sameButLength, type Alignment } from './align.ts'
import { explain, readTokens, toProbabilities, type Tokens } from './likelihood.ts'
import { readSounds, syllables, written, type Sound } from './sounds.ts'
import type { LineResult, ModelOutput, Verdict } from './types.ts'

/** First guesses, which did well on the stage 1 clips. They stay as they are until stage 2 is measured. */
export const SETTINGS = {
  /** Three readings of the same sound. A positive number favours silence, a negative one favours sound. */
  readings: { cautious: 2, plain: 0, eager: -3 },
  /** The expected syllable must beat its closest rival by this much to be good. */
  goodMargin: 0.5,
  /** A rival must beat the expected syllable by this much for it to need practice. */
  practiseMargin: 1.5,
  /** Below this share of right sounds, the recording is not of this line. */
  leastMatch: 0.4,
}
export type Settings = typeof SETTINGS

/** The most likely tokens as text, after adding `silence` (in nats) to the score for silence. */
export function readOut(probabilities: Float32Array, classes: number, vocab: readonly string[], silence: number): string {
  const weight = Math.exp(silence)
  let text = ''
  let previous = 0
  for (let row = 0; row < probabilities.length; row += classes) {
    let best = 0
    let top = probabilities[row]! * weight
    for (let c = 1; c < classes; c++) {
      if (probabilities[row + c]! > top) {
        top = probabilities[row + c]!
        best = c
      }
    }
    if (best && best !== previous) text += vocab[best] ?? ''
    previous = best
  }
  return text.replaceAll('<unk>', '').replaceAll('▁', ' ').replace(/\s+/g, ' ').trim()
}

interface Reading {
  name: string
  text: string
  heard: string[][] // for each syllable
  right: boolean[] // for each syllable
  extras: { after: number; sounds: string[] }[]
  share: number
}

/** "bhavabhavya" can be "bhav" plus "abhav", or "bh" plus "avabh" plus "av". Slides added sounds to the edge of a syllable. */
function toEdge(run: Alignment['added'][number], heard: string[][], edges: Set<number>): Alignment['added'][number] {
  for (const way of [-1, 1]) {
    let { after, sounds } = run
    while (!edges.has(after)) {
      const beside = heard[way < 0 ? after : after + 1]
      if (beside?.length !== 1 || beside[0] !== (way < 0 ? sounds.at(-1) : sounds[0])) break
      sounds = way < 0 ? [beside[0], ...sounds.slice(0, -1)] : [...sounds.slice(1), beside[0]]
      after += way
    }
    if (edges.has(after)) return { after, sounds }
  }
  return run
}

function compare(name: string, text: string, sounds: Sound[], spans: { start: number; end: number }[]): Reading {
  const result: Alignment = align(sounds.map((s) => s.sound), readSounds(text).map((s) => s.sound))
  const edges = new Set([-1, ...spans.map((span) => span.end - 1)])
  const runs = result.added.map((run) => (run.sounds.some(isVowel) ? toEdge(run, result.heard, edges) : run))
  const heard = spans.map(() => [] as string[])
  const right = spans.map(({ start, end }) => result.right.slice(start, end).every(Boolean))
  const extras: Reading['extras'] = []
  for (const [n, { start, end }] of spans.entries()) {
    for (let i = start; i < end; i++) {
      heard[n]!.push(...result.heard[i]!)
      const added = runs.find((run) => run.after === i)
      if (!added) continue
      // A whole extra syllable between two others is reported by itself. Anything else spoils this one.
      if (i === end - 1 && added.sounds.some(isVowel)) extras.push({ after: n, sounds: added.sounds })
      else {
        heard[n]!.push(...added.sounds)
        right[n] = false
      }
    }
  }
  const first = runs.find((run) => run.after === -1)
  if (first?.sounds.some(isVowel)) extras.unshift({ after: -1, sounds: first.sounds })
  else if (first && heard.length) {
    heard[0]!.unshift(...first.sounds)
    right[0] = false
  }
  return { name, text, heard, right, extras, share: result.right.filter(Boolean).length / Math.max(1, sounds.length) }
}

const LENGTHS = [['a', 'ā'], ['i', 'ī'], ['u', 'ū'], ['e', 'ai'], ['o', 'au']] as const
const CONFUSED = [
  ...[...'kgcjṭḍtdpb'].map((s) => [s, s + 'h'] as const),
  ['ś', 'ṣ'], ['ṣ', 's'], ['ś', 's'], ['ṭ', 't'], ['ṭh', 'th'], ['ḍ', 'd'], ['ḍh', 'dh'], ['ṇ', 'n'], ['b', 'v'],
] as const

/** Likely mistakes in one syllable: wrong length, a missing ending, a confused consonant, or nothing at all. */
function mistakes(syllable: Sound[]): Sound[][] {
  const out: Sound[][] = [[]]
  const swap = (i: number, sound: string) => out.push(syllable.map((s, n) => (n === i ? { sound, written: sound } : s)))
  const vowel = syllable.findIndex((s) => isVowel(s.sound))
  for (const [i, { sound }] of syllable.entries()) {
    for (const pair of isVowel(sound) ? LENGTHS : CONFUSED) {
      if (pair[0] === sound) swap(i, pair[1])
      if (pair[1] === sound) swap(i, pair[0])
    }
    if (i > vowel || (i < vowel && vowel > 1 && isConsonant(sound))) out.push(syllable.filter((_, n) => n !== i))
  }
  return out
}

/** The syllables as printed. Where ḥ melts into the next sound (śivaḥ sthāṇuḥ), each letter stays with its own word. */
function labels(parts: Sound[][]): string[] {
  let carried = ''
  return parts.map((part) => {
    const text = carried + written(part)
    const [, own, next = ''] = /^(.*ḥ)([śṣs])$/u.exec(text) ?? [, text]
    carried = next
    return own!
  })
}

const asSounds = (list: string[]): Sound[] => list.map((sound) => ({ sound, written: sound }))
const spell = (sounds: { sound: string }[]) => sounds.map((s) => s.sound).join(' ')
let known: { vocab: readonly string[]; tokens: Tokens } | undefined

/**
 * Compares a recording with the line that was meant to be chanted.
 *
 * `expected` is the printed line, in Roman letters or Devanagari. `output` is the model's raw output for the
 * recording, with silence added at both ends (see padSilence). Every syllable gets one result, in order.
 */
export function scoreLine(expected: string, output: ModelOutput, vocab: readonly string[], settings: Settings = SETTINGS): LineResult {
  if (vocab.length !== output.classes) throw new Error('The vocabulary does not belong to this model output.')
  if (known?.vocab !== vocab) known = { vocab, tokens: readTokens(vocab) }
  const { tokens } = known
  const sounds = readSounds(expected)
  const spans = syllables(sounds)
  const parts = spans.map(({ start, end }) => sounds.slice(start, end))
  const probabilities = toProbabilities(output)
  const readings = Object.entries(settings.readings).map(([name, silence]) =>
    compare(name, readOut(probabilities, output.classes, vocab, silence), sounds, spans),
  )
  const plain = readings.find((r) => r.name === 'plain')!
  const matched = Math.max(...readings.map((r) => r.share)) >= settings.leastMatch

  // The rest of the line is taken as it was heard, so that one mistake does not count against its neighbours.
  const asHeard = parts.map((part, n) => (plain.right[n] ? part : asSounds(plain.heard[n]!)))
  const added = new Map(plain.extras.map((extra) => [extra.after, asSounds(extra.sounds)]))
  const likelihood = (n: number, part: Sound[]) =>
    explain(
      probabilities,
      output.classes,
      [...(added.get(-1) ?? []), ...asHeard.flatMap((other, i) => [...(i === n ? part : other), ...(added.get(i) ?? [])])],
      tokens,
    )

  const texts = labels(parts)
  const results = parts.map((part, n) => {
    const rivals = new Map([...mistakes(part), ...readings.filter((r) => !r.right[n]).map((r) => asSounds(r.heard[n]!))].map((r) => [spell(r), r]))
    rivals.delete(spell(part))
    let margin = 0
    if (matched) {
      const best = Math.max(...[...rivals.values()].map((rival) => likelihood(n, rival)))
      margin = likelihood(n, part) - best
      if (Number.isNaN(margin)) margin = 0
    }
    const agree = readings.filter((r) => r.right[n]).length
    let verdict: Verdict = 'unclear'
    if (matched && agree === readings.length && margin >= settings.goodMargin) verdict = 'good'
    if (matched && agree === 0 && margin <= -settings.practiseMargin && !excused(part, plain.heard[n]!, n, parts.length)) verdict = 'practise'
    const text = texts[n]!
    return { text, verdict, heard: plain.right[n] ? text : plain.heard[n]!.join(''), margin }
  })
  return {
    status: matched ? 'scored' : 'no-match',
    syllables: results,
    extras: matched ? plain.extras.map(({ after, sounds: list }) => ({ after, heard: list.join('') })) : [],
    readings: readings.map(({ name, text }) => ({ name, text })),
  }
}

/** Cases where even a clear difference is weak evidence of a mistake. */
function excused(part: Sound[], heard: string[], n: number, count: number): boolean {
  // The model itself tends to drop the first and last syllables.
  if (!heard.length) return n === 0 || n === count - 1
  // The last vowel of a line may be held long when chanted.
  return n === count - 1 && heard.length === part.length && part.every((s, i) => s.sound === heard[i] || sameButLength(s.sound, heard[i]!))
}
