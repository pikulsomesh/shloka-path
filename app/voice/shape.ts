import { SAMPLE_RATE } from '../player/sound'

/** Where one line of a verse is sung in its recording, in seconds. */
export interface Stretch {
  from: number
  to: number
}

/** Loudness of the sound in steps of a hundredth of a second. */
function loudness(samples: Float32Array, rate: number): number[] {
  const step = Math.round(rate / 100)
  const steps: number[] = []
  for (let at = 0; at < samples.length; at += step) {
    let sum = 0
    const end = Math.min(samples.length, at + step)
    for (let i = at; i < end; i++) sum += samples[i]! ** 2
    steps.push(Math.sqrt(sum / (end - at)))
  }
  return steps
}

/** People tap a little late, so look further back than forward for the breath between two lines. */
const EARLIER = 60
const LATER = 25

/**
 * Turns the taps at the start of each line into the stretch of sound of each line, without the silence around it.
 * There is one tap for each line after the first. Undefined when a line has no sound in it.
 */
export function stretches(samples: Float32Array, taps: number[], rate = SAMPLE_RATE): Stretch[] | undefined {
  const steps = loudness(samples, rate)
  const loud = steps.reduce((most, step) => Math.max(most, step), 0) * 0.06
  const cuts = [0, ...taps.map((tap) => quietest(steps, Math.round(tap * 100))), steps.length]
  const found: Stretch[] = []
  for (let line = 0; line + 1 < cuts.length; line++) {
    const [begin, end] = [cuts[line]!, cuts[line + 1]!]
    let first = begin
    let last = end - 1
    while (first <= last && steps[first]! <= loud) first++
    while (last >= first && steps[last]! <= loud) last--
    // Under a third of a second is a knock or a tap by mistake, not a line.
    if (last - first < 30) return undefined
    // A little room on both sides, because soft sounds such as h begin and end below what counts as loud.
    found.push({ from: Math.max(begin, first - 12) / 100, to: Math.min(end * 0.01, (last + 20) / 100, samples.length / rate) })
  }
  return found
}

/** The middle of the quietest moment near a tap, so that both lines keep their soft beginnings and ends. */
function quietest(steps: number[], tap: number): number {
  const around = (at: number) => steps.slice(at - 2, at + 3).reduce((sum, step) => sum + step, 0)
  const end = Math.min(steps.length - 3, tap + LATER)
  let best = Math.min(tap, steps.length)
  let least = Infinity
  for (let at = Math.max(2, tap - EARLIER); at <= end; at++) {
    if (around(at) < least) [best, least] = [at, around(at)]
  }
  let last = best
  while (last < end && around(last + 1) <= least * 1.5 + 0.001) last++
  return Math.round((best + last) / 2)
}

/** Brings a soft recording up to about the loudness of the others. Never so far that it distorts. */
export function louder(samples: Float32Array): Float32Array<ArrayBuffer> {
  let peak = 0
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample))
  const gain = peak > 0 ? Math.min(8, 0.9 / peak) : 1
  return Float32Array.from(samples, (sample) => sample * gain)
}

/** Moves a tap in a long recording to the breath it was meant for. */
export function snap(samples: Float32Array, tap: number, rate = SAMPLE_RATE): number {
  const begin = Math.max(0, tap - EARLIER / 100 - 0.05)
  const near = samples.subarray(Math.round(begin * rate), Math.round((tap + LATER / 100 + 0.05) * rate))
  return begin + quietest(loudness(near, rate), Math.round((tap - begin) * 100)) / 100
}

/**
 * Cuts a long recording into verses. Marks are the taps at the start of each line, from the first line of the first verse
 * to the end of the last; lineCounts says how many lines each verse has. A verse without all of its marks is left out.
 */
export function cutVerses(samples: Float32Array, marks: number[], lineCounts: number[], rate = SAMPLE_RATE) {
  const verses: { samples: Float32Array; taps: number[] }[] = []
  let first = 0
  for (const count of lineCounts) {
    const end = marks[first + count]
    if (end === undefined) break
    const from = snap(samples, marks[first]!, rate)
    verses.push({
      samples: samples.subarray(Math.round(from * rate), Math.round(snap(samples, end, rate) * rate)),
      taps: marks.slice(first + 1, first + count).map((mark) => mark - from),
    })
    first += count
  }
  return verses
}
