import { encodeWav } from '../player/sound'

/** Enough for a bell, whose highest part here is below 2,500 hertz, and small enough for half an hour in one track. */
export const RATE = 8000
export const BELL_SECONDS = 10

/** The parts of the sound: pitch against the lowest, loudness, and the seconds in which it falls to about a third. */
const PARTS = [
  [1, 0.5, 3.4],
  [1.004, 0.3, 3.4], // Close to the first, so that the sound slowly swells and sinks.
  [2.01, 0.28, 1.9],
  [2.74, 0.14, 1.3],
  [3.76, 0.08, 0.8],
  [5.4, 0.04, 0.4],
] as const
const PITCH = 432
const LOUDNESS = 0.42

/** A soft bell, worked out here from a few pure notes. It is nobody's recording. */
export function bell(rate = RATE): Float32Array {
  const samples = new Float32Array(rate * BELL_SECONDS)
  for (let i = 0; i < samples.length; i++) {
    const time = i / rate
    let sum = 0
    for (const [ratio, loudness, fall] of PARTS) sum += loudness * Math.exp(-time / fall) * Math.sin(2 * Math.PI * PITCH * ratio * time)
    // Struck with something soft, and down to nothing at the end, because a sudden edge clicks.
    samples[i] = LOUDNESS * sum * Math.min(1, time / 0.02) * Math.min(1, (BELL_SECONDS - time) / 2)
  }
  return samples
}

const HEADER = 44
const BYTES = 2

/** The start of a WAV file that holds this many bytes of sound. */
function header(bytes: number): ArrayBuffer {
  const start = encodeWav(new Float32Array(0), RATE)
  const view = new DataView(start)
  view.setUint32(4, HEADER - 8 + bytes, true)
  view.setUint32(40, bytes, true)
  return start
}

/** The bell alone. */
export const bellTrack = (): Blob => new Blob([encodeWav(bell(), RATE)], { type: 'audio/wav' })

/**
 * A bell, silence, and a bell when the minutes are over. It is a single track, silence and all, as in the player: a timer
 * can be held back when the phone is locked, but a sound that is playing goes on. One minute of silence is used again and
 * again, so that a long sitting takes little memory to make.
 */
export function sittingTrack(minutes: number): Blob {
  const ring = encodeWav(bell(), RATE).slice(HEADER)
  const minute = new Blob([new Uint8Array(60 * RATE * BYTES)])
  const first = minute.slice(ring.byteLength)
  const parts = [ring, first, ...Array<Blob>(minutes - 1).fill(minute), ring]
  return new Blob([header(minutes * minute.size + ring.byteLength), ...parts], { type: 'audio/wav' })
}
