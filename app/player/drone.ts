import { wavOf } from '../lib/wav'

/** The note the computer voice returns to, in hertz. Measured on 60 of its lines on 2026-12-22: half of them end within 0.3 of a semitone of it. */
export const SA = 172
/** Samples a second. Nothing in the drone is higher than 1800 hertz, so half of what the chanting uses is plenty. */
const RATE = 12000
/** Seconds from one round of the four strings to the next. */
const ROUND = 6
/** Rounds in the sound that repeats. A longer one hides the seam better. */
const ROUNDS = 10
/** Loudness beside the chanting, which averages about 0.12. */
const LOUDNESS = 0.022

/** The strings of a tanpura in the order they are plucked: the fifth, the note twice, and the note an octave below. */
const STRINGS = [
  { pitch: (SA * 3) / 4, at: 0 },
  { pitch: SA, at: 1.5 },
  { pitch: SA * 1.0015, at: 3 },
  { pitch: SA / 2, at: 4.5 },
]

/**
 * One round, worked out from sine waves. No recording is used. Each overtone swells a little later than the one below it,
 * as on a tanpura, and what is still ringing at the end runs on at the beginning, so that rounds follow without a break.
 */
export function droneRound(rate = RATE): Float32Array {
  const round = new Float32Array(ROUND * rate)
  for (const [n, { pitch, at }] of STRINGS.entries()) {
    for (let overtone = 1; pitch * overtone < 1800; overtone++) {
      const swell = 0.05 + 0.07 * overtone
      const fade = 3.2 / (1 + 0.06 * overtone)
      const step = (2 * Math.PI * pitch * overtone) / rate
      const start = Math.round(at * rate)
      const length = Math.round(4.5 * fade * rate)
      // Each value follows from the ones before it. Asking for every sine and power would hold a phone up for a second.
      const turn = 2 * Math.cos(step)
      let wave = Math.sin(n + overtone)
      let before = Math.sin(n + overtone - step)
      let ringing = 1 / overtone ** 0.8
      let unswollen = 1
      const fading = Math.exp(-1 / (rate * fade))
      const swelling = Math.exp(-1 / (rate * swell))
      for (let i = 0; i < length; i++) {
        round[(start + i) % round.length]! += (1 - unswollen) * ringing * wave
        ;[wave, before] = [turn * wave - before, wave]
        ringing *= fading
        unswollen *= swelling
      }
    }
  }
  const loudness = Math.sqrt(round.reduce((sum, sample) => sum + sample * sample, 0) / round.length)
  return round.map((sample) => (sample * LOUDNESS) / loudness)
}

function droneSound(): Blob {
  const round = Int16Array.from(droneRound(), (sample) => sample * 32767)
  const pieces = Array.from({ length: ROUNDS }, () => round)
  // The browser may leave a tiny gap where the sound repeats. Easing in and out keeps it from clicking.
  const edge = Math.round(RATE * 0.04)
  const first = round.map((sample, i) => (i < edge ? (sample * i) / edge : sample))
  const last = round.map((sample, i) => (round.length - i <= edge ? (sample * (round.length - 1 - i)) / edge : sample))
  return wavOf([first, ...pieces.slice(2), last], RATE)
}

/**
 * Sounds under the chanting whenever the player is on. It has an audio element of its own, so that it does not break off
 * between verses or change with the speed. Its softness is in the sound itself, because iOS ignores the volume of an element.
 */
export class Drone {
  private ready = false
  constructor(private audio: HTMLAudioElement = new Audio()) {
    audio.loop = true
  }

  /** The first time must come directly from a tap, as for any sound on a phone. */
  sound(on: boolean): void {
    if (!on) return this.audio.pause()
    if (!this.ready) this.audio.src = URL.createObjectURL(droneSound())
    this.ready = true
    this.audio.play()?.catch(() => {}) // The chanting goes on without it.
  }
}
