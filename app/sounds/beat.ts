import type { Syllable } from './syllables'

export interface Note {
  /** Seconds from the start. */
  at: number
  seconds: number
  heavy: boolean
}

/** Lays out one note for each syllable: one beat when it is light, two when it is heavy. */
export function notesFor(syllables: Pick<Syllable, 'heavy'>[], beat: number): Note[] {
  let at = 0
  return syllables.map(({ heavy }) => {
    const note = { at, seconds: heavy ? beat * 2 : beat, heavy }
    at += note.seconds
    return note
  })
}

export interface Beat {
  stop: () => void
}

/**
 * Plays plain notes, which nobody could take for chanting, and says which syllable has come. Must be called from a tap.
 * onend is not called when it is stopped early.
 */
export function playBeat(notes: Note[], onnote: (index: number) => void, onend: () => void): Beat {
  const sound = new AudioContext()
  // iPhones start it silent until a tap asks for sound.
  void sound.resume().catch(() => {})
  const lead = 0.1
  for (const { at, seconds, heavy } of notes) {
    const start = sound.currentTime + lead + at
    const tone = sound.createOscillator()
    const volume = sound.createGain()
    tone.frequency.value = heavy ? 220 : 294
    volume.gain.setValueAtTime(0, start)
    volume.gain.linearRampToValueAtTime(0.2, start + 0.02)
    volume.gain.setValueAtTime(0.2, start + seconds * 0.6)
    volume.gain.linearRampToValueAtTime(0, start + seconds * 0.92)
    tone.connect(volume).connect(sound.destination)
    tone.start(start)
    tone.stop(start + seconds)
  }
  const last = notes.at(-1)
  const timers = [
    ...notes.map(({ at }, index) => setTimeout(() => onnote(index), (lead + at) * 1000)),
    setTimeout(() => {
      void sound.close()
      onend()
    }, (lead + (last ? last.at + last.seconds : 0)) * 1000),
  ]
  return {
    stop() {
      timers.forEach(clearTimeout)
      if (sound.state !== 'closed') void sound.close()
    },
  }
}

/** Syllables in a quarter of an anuṣṭubh verse. */
export const QUARTER = 8

export type Verdict = 'rushed' | 'held'

export interface Judged {
  /** For each syllable, what was wrong with how long it lasted, if anything. */
  verdicts: (Verdict | undefined)[]
  /** The heavy syllables were hardly longer than the light ones anywhere. */
  even: boolean
}

const median = (values: number[]): number => {
  const sorted = values.toSorted((a, b) => a - b)
  const middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2
}

/**
 * Says which syllables of a tapped verse were too short or too long, from the moment each was tapped. A syllable lasts
 * until the next tap. One beat is the tapper's own usual light syllable, so any pace will do. The limits lie well away
 * from one beat and two, because nobody taps like a clock and chanting stretches. The last syllable of a quarter is left
 * out: it may be either length, and a breath follows it.
 */
export function judgeTaps(syllables: Pick<Syllable, 'heavy'>[], taps: number[]): Judged {
  const counted = syllables.flatMap(({ heavy }, i) =>
    i % QUARTER === QUARTER - 1 || i + 1 >= taps.length ? [] : [{ i, heavy, lasted: taps[i + 1]! - taps[i]! }])
  const beat = median(counted.filter(({ heavy }) => !heavy).map(({ lasted }) => lasted))
  const verdicts: Judged['verdicts'] = syllables.map(() => undefined)
  for (const { i, heavy, lasted } of counted) {
    if (heavy && lasted < beat * 1.4) verdicts[i] = 'rushed'
    if (!heavy && lasted > beat * 1.6) verdicts[i] = 'held'
  }
  const rushed = verdicts.filter((verdict) => verdict === 'rushed').length
  return { verdicts, even: rushed > 0 && rushed >= counted.filter(({ heavy }) => heavy).length * 0.75 }
}
