// Plain sound arithmetic: no browser features, so Node can import this file directly.

export const SAMPLE_RATE = 16000
export const PAD_SECONDS = 0.3
export const MIN_SECONDS = 1
export const MAX_SECONDS = 30

// A sample this loud has hit, or nearly hit, the microphone's ceiling.
const CLIP_LEVEL = 0.99
// One loud click is harmless. This share of the samples at the ceiling is not.
const CLIP_SHARE = 0.001
// The loudest tenth of a second must reach this RMS (about -50 dBFS) to count as sound.
const SILENT_LEVEL = 0.003

export type TakeProblem = 'too-short' | 'too-long' | 'silent' | 'damaged'
export type TakeWarning = 'clipped'
export type TakeCheck = { ok: true; warnings: TakeWarning[] } | { ok: false; reason: TakeProblem }

/** Adds a short silence at both ends. */
export function padSilence(pcm: Float32Array, rate = SAMPLE_RATE): Float32Array<ArrayBuffer> {
  const pad = Math.round(PAD_SECONDS * rate)
  const out = new Float32Array(pcm.length + 2 * pad)
  out.set(pcm, pad)
  return out
}

/** Loudness (RMS), from 0 to 1. */
export function level(pcm: Float32Array): number {
  if (pcm.length === 0) return 0
  let sum = 0
  for (const x of pcm) sum += x * x
  return Math.sqrt(sum / pcm.length)
}

/** The largest sample, ignoring sign. */
export function peak(pcm: Float32Array): number {
  let max = 0
  for (const x of pcm) max = Math.max(max, Math.abs(x))
  return max
}

/** True when enough samples sit at the ceiling to distort the voice. */
export function isClipped(pcm: Float32Array): boolean {
  let count = 0
  for (const x of pcm) if (Math.abs(x) >= CLIP_LEVEL) count++
  return count > 0 && count >= pcm.length * CLIP_SHARE
}

/** Loudness of the loudest tenth of a second, so long pauses do not hide a voice. */
export function loudest(pcm: Float32Array, rate = SAMPLE_RATE): number {
  const size = Math.max(1, Math.round(rate / 10))
  let max = 0
  for (let i = 0; i < pcm.length; i += size) max = Math.max(max, level(pcm.subarray(i, i + size)))
  return max
}

/** Decides if a take is worth sending to the recogniser. Clipping only warns. */
export function checkTake(pcm: Float32Array, rate = SAMPLE_RATE): TakeCheck {
  const seconds = pcm.length / rate
  if (seconds < MIN_SECONDS) return { ok: false, reason: 'too-short' }
  // Half a second of slack, because resampling and buffering can add a little.
  if (seconds > MAX_SECONDS + 0.5) return { ok: false, reason: 'too-long' }
  if (!Number.isFinite(level(pcm))) return { ok: false, reason: 'damaged' }
  if (loudest(pcm, rate) < SILENT_LEVEL) return { ok: false, reason: 'silent' }
  return { ok: true, warnings: isClipped(pcm) ? ['clipped'] : [] }
}

export function toInt16(pcm: Float32Array): Int16Array<ArrayBuffer> {
  const out = new Int16Array(pcm.length)
  for (let i = 0; i < pcm.length; i++) {
    out[i] = Math.max(-32768, Math.min(32767, Math.round(pcm[i] * 32768)))
  }
  return out
}

export function fromInt16(samples: Int16Array): Float32Array<ArrayBuffer> {
  const out = new Float32Array(samples.length)
  for (let i = 0; i < samples.length; i++) out[i] = samples[i] / 32768
  return out
}

/** A complete WAV file: 16-bit, one channel. */
export function toWav(pcm: Float32Array, rate = SAMPLE_RATE): Uint8Array<ArrayBuffer> {
  const samples = toInt16(pcm)
  const bytes = new Uint8Array(44 + samples.length * 2)
  const view = new DataView(bytes.buffer)
  const text = (at: number, s: string) => {
    for (let i = 0; i < s.length; i++) bytes[at + i] = s.charCodeAt(i)
  }
  text(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) view.setInt16(44 + i * 2, samples[i], true)
  return bytes
}
