// Adapted from sanskrit-tts-web, copyright (c) 2026 Hemanth HM, MIT licence. Full text in LICENSE-sanskrit-tts-web.txt.
// The arithmetic around the three models. It knows nothing of the browser, so it can be tested alone.
import { countSyllables } from '../lib/sanskrit.ts'
import { chimes, divide, endsBare, melodyFor, quarterOf, startsWithHiss, toVoice } from './text.ts'

export const RATE = 24_000
const HOP = 256
export const BANDS = 100
export const WIDTH = 1024
export const TURN = 64
const LONGEST = 2048

/** "full" follows the trial page on a computer. "short" follows it on a phone, and is about three times as quick. */
export type Way = 'full' | 'short'

/** One reference recording in the bank. */
export interface Melody {
  mel_frames: number
  ref_audio_len: number
  ref_len_sec: number
  sec_per_syll: number
  ref_rms: number
  ref_tokens: number[]
  byte_offset: number
}

export interface Bank {
  entries: Record<string, Melody>
  primes: Record<string, Melody>
  vocab_char_map: Record<string, number>
  y0_seed60: { byte_offset: number; frames: number }
}

/** The recording for "jaya jaya jaya" is left out: cut short, it made one syllable in twelve right.
 * Where a short reference begins, in frames and in letters, and how long one syllable lasts in it. */
const SHORT: Record<string, [frame: number, letter: number, seconds: number]> = {
  anuṣṭubh: [282, 23, 0.24], vasantatilakā: [315, 37, 0.259], upajāti: [323, 26, 0.24], indravajrā: [367, 35, 0.24],
  vaṃśastha: [322, 35, 0.24], rathoddhatā: [969, 72, 0.24], śālinī: [311, 27, 0.248], indravaṃśā: [381, 43, 0.2484],
  drutavilambita: [395, 22, 0.2427], bhujaṅgaprayāta: [347, 29, 0.24], mālinī: [508, 48, 0.2575],
  śārdūlavikrīḍita: [731, 67, 0.24], sragdharā: [938, 92, 0.31], gadya: [497, 50, 0.26],
}

const grid = Array.from({ length: 13 }, (_, i) => {
  const u = i / 12
  return u - (Math.cos((Math.PI / 2) * u) - 1 + u)
})

/** Moments at which the model is asked, and how many of the first steps are also asked without the text. */
export const STEPS: Record<Way, { times: number[]; guided: number }> = {
  full: { times: [0, 1, 2, 3, 5, 8, 10].map((i) => grid[i]!).concat(1), guided: 5 },
  short: { times: [0, 1, 2, 6].map((i) => grid[i]!).concat(1), guided: 2 },
}
export const GUIDANCE = 3

/** Sixteen-bit floating point numbers, unpacked. */
export function unpack(bytes: ArrayBuffer, offset: number, frames: number): Float32Array {
  const packed = new Uint16Array(bytes, offset, frames * BANDS)
  return Float32Array.from(packed, (half) => {
    const sign = half & 0x8000 ? -1 : 1
    const power = (half >> 10) & 31
    const rest = half & 1023
    if (power === 0) return sign * rest * 2 ** -24
    return power === 31 ? (rest ? NaN : sign * Infinity) : sign * (1 + rest / 1024) * 2 ** (power - 15)
  })
}

/** What is made in one go: a line, or a part of one. */
export interface Piece {
  text: string
  syllables: number
  hiss: boolean
  bare: boolean
}

/** Half a line at a time is quicker on a processor, where twice the length takes more than twice the work. */
export function piecesOf(printed: string, melody: string, halves: boolean): Piece[] {
  const parts = divide(printed, halves ? quarterOf(melody) + 1 : 24)
  return parts.map((part, i) => ({
    text: toVoice(part),
    syllables: countSyllables(part),
    hiss: i === 0 && startsWithHiss(part),
    bare: endsBare(part),
  }))
}

export const melodyOf = (printed: string, metre: string | undefined, verse: string[]): string => (chimes(printed) ? 'prime_jaya' : melodyFor(metre, verse))

export interface Plan {
  /** Length of the reference and the new sound together. */
  frames: number
  /** Where the new sound begins. */
  start: number
  letters: BigInt64Array
  /** The reference, with silence where the new sound goes. */
  given: Float32Array
  noise: Float32Array
  loudness: number
  /** How clear the notes of the reference are. */
  clarity: number
}

export function plan(bank: Bank, bytes: ArrayBuffer, name: string, piece: Piece, way: Way): Plan {
  const melody = bank.primes[name] ?? bank.entries[name]
  if (!melody) throw new Error(`The voice has no melody called ${name}`)
  let { mel_frames: length, ref_audio_len: start, ref_len_sec: seconds, sec_per_syll: pace, ref_tokens: tokens } = melody
  let reference = unpack(bytes, melody.byte_offset, length)
  const cut = way === 'short' ? SHORT[name] : undefined
  if (cut && length > cut[0] + 10 && tokens.length > cut[1]) {
    reference = reference.subarray(cut[0] * BANDS)
    length -= cut[0]
    start = length
    seconds = (length * HOP) / RATE
    tokens = tokens.slice(cut[1])
    pace = cut[2]
  }
  const all = [...tokens, ...[...piece.text].map((letter) => bank.vocab_char_map[letter] ?? 0)]
  const wanted = Math.floor(((seconds + piece.syllables * pace + (piece.syllables <= 4 ? 0.14 : 0)) * RATE) / HOP)
  const frames = Math.min(LONGEST, Math.max(all.length + 1, start + 10, wanted))
  const letters = new BigInt64Array(frames)
  all.slice(0, frames).forEach((token, i) => (letters[i] = BigInt(token + 1)))
  const given = new Float32Array(frames * BANDS)
  given.set(reference.subarray(0, frames * BANDS))
  // Always the same noise, so that a verse sounds the same each time it is made.
  const noise = unpack(bytes, bank.y0_seed60.byte_offset, frames)
  return { frames, start, letters, given, noise, loudness: melody.ref_rms || 0.095, clarity: clarity(reference, 0, length) }
}

/** The average of a band and its four neighbours. */
const around = (mel: Float32Array, at: number) => (mel[at - 2]! + mel[at - 1]! + mel[at]! + mel[at + 1]! + mel[at + 2]!) * 0.2
const isVoice = (band: number) => band >= 15 && band < 80

/** How far single notes stand out from their neighbours. */
function clarity(mel: Float32Array, from: number, to: number): number {
  let sum = 0
  let squares = 0
  for (let frame = from; frame < to; frame++) {
    for (let band = 15; band < 80; band++) {
      const at = frame * BANDS + band
      const out = mel[at]! - around(mel, at)
      sum += out
      squares += out * out
    }
  }
  const count = Math.max(1, (to - from) * 65)
  return Math.sqrt(Math.max(0, squares / count - (sum / count) ** 2))
}

/** The new part of the sound picture, turned the way the last model wants it, with its notes as clear as the reference's. */
export function picture(mel: Float32Array, { start, frames, clarity: wanted }: Plan): Float32Array {
  const length = frames - start
  const found = clarity(mel, start, frames)
  const more = found > 1e-4 && wanted > 1e-4 ? Math.min(1.28, Math.max(1, (1.08 * wanted) / found)) : 1
  const out = new Float32Array(BANDS * length)
  for (let frame = 0; frame < length; frame++) {
    for (let band = 0; band < BANDS; band++) {
      const at = (start + frame) * BANDS + band
      const value = mel[at]!
      const base = isVoice(band) && more > 1.001 ? around(mel, at) : value
      out[band * length + frame] = base + (value - base) * more
    }
  }
  return out
}

/** As loud as the reference, and never so loud that it breaks up. */
export function level(sound: Float32Array, loudness: number): Float32Array {
  let squares = 0
  let count = 0
  for (const sample of sound) {
    if (Math.abs(sample) <= 0.015) continue
    squares += sample * sample
    count++
  }
  const now = count > 200 ? Math.sqrt(squares / count) : 0
  let scale = now > 1e-4 ? Math.min(2.2, Math.max(0.45, loudness / now)) : 1
  let peak = 0
  for (const sample of sound) peak = Math.max(peak, Math.abs(sample) * scale)
  if (peak > 1) scale *= 0.97 / peak
  return sound.map((sample) => sample * scale)
}

/** Takes the silence and stray noise off both ends. A hiss at the start and a bare consonant at the end are quiet, and are kept. */
export function trim(sound: Float32Array, { hiss, bare }: Pick<Piece, 'hiss' | 'bare'>): Float32Array {
  const step = 0.02 * RATE
  const loud: number[] = []
  for (let at = 0; at + step <= sound.length; at += step) {
    let squares = 0
    for (let i = at; i < at + step; i++) squares += sound[i]! ** 2
    loud.push(Math.sqrt(squares / step))
  }
  if (loud.length < 2) return sound
  const [clear, faint] = hiss ? [0.006, 0.006] : [0.08, 0.012]
  let first = loud.findIndex((now, i) => now > clear && (loud[i + 1] ?? 0) > faint)
  if (first < 0) first = loud.indexOf(Math.max(...loud))
  while (first > 0 && loud[first - 1]! > faint) first--
  const last = Math.max(first, loud.findLastIndex((now) => now > (bare ? 0.012 : 0.035)))
  const out = sound.slice(Math.max(0, first * step - 0.03 * RATE), last * step + (bare ? 0.12 : 0.06) * RATE)
  const fadeIn = hiss ? 0 : 0.015 * RATE
  const fadeOut = (bare ? 0.018 : 0.04) * RATE
  if (out.length <= fadeIn + fadeOut) return out
  for (let i = 0; i < fadeIn; i++) out[i]! *= i / fadeIn
  for (let i = 0; i < fadeOut; i++) out[out.length - 1 - i]! *= 0.5 - Math.cos((Math.PI * i) / fadeOut) / 2
  return out
}

/** Puts the parts of a line together, with a short breath between them. */
export function join(parts: { sound: Float32Array; bare: boolean }[]): Float32Array {
  const breath = (bare: boolean) => Math.round((bare ? 0.36 : 0.16) * RATE)
  const gaps = parts.map(({ bare }, i) => (i < parts.length - 1 ? breath(bare) : 0))
  const out = new Float32Array(parts.reduce((sum, { sound }, i) => sum + sound.length + gaps[i]!, 0))
  let at = 0
  for (const [i, { sound }] of parts.entries()) {
    out.set(sound, at)
    at += sound.length + gaps[i]!
  }
  return out
}
