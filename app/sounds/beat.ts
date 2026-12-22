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
