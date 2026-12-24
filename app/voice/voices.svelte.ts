import { SAMPLE_RATE } from '../player/sound'
import { readVoice, writeVoice } from './file'
import { louder, stretches } from './shape'
import { keyOf, putTakes, putVoice, readAll, readSound, removeAll, removeTake, removeVoice, type Sound, type Take, type Voice } from './store'
import { t } from '../lib/labels'

/** A part of a longer recording, with a tap for the start of each line after the first. */
export interface Marked {
  verse: string
  samples: Float32Array
  taps: number[]
}

const toInt16 = (samples: Float32Array): Sound => Int16Array.from(samples, (sample) => Math.max(-1, Math.min(1, sample)) * 32767)

const KEY = 'shloka-path.voice'

function savedChoice(): string {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return '' // Storage is blocked.
  }
}

/** The voices kept on this device. The sound itself is only read when it is played. */
class Voices {
  list = $state.raw<Voice[]>([])
  private takes = $state.raw<ReadonlyMap<string, Take>>(new Map())
  /** Id of the voice that plays wherever it has recorded a verse. Empty is the computer voice. */
  chosen = $state(savedChoice())
  /** Settles once the device has said what it holds. */
  readonly loaded: Promise<void>

  constructor() {
    // A browser that keeps nothing simply has no voices. Saving one says why.
    this.loaded = this.load().catch(() => {})
  }

  private async load(): Promise<void> {
    if (typeof indexedDB === 'undefined') return
    const [list, takes] = await readAll()
    this.takes = new Map(takes.map((take) => [take.key, take]))
    this.list = list
  }

  choose(id: string): void {
    this.chosen = id
    try {
      if (id) localStorage.setItem(KEY, id)
      else localStorage.removeItem(KEY)
    } catch {
      // The choice still works until the page is closed.
    }
  }

  find(id: string): Voice | undefined {
    return this.list.find((voice) => voice.id === id)
  }

  take(voice: string, verse: string): Take | undefined {
    return this.takes.get(keyOf(voice, verse))
  }

  /** How many verses this voice has recorded. */
  count(voice: string): number {
    return [...this.takes.values()].filter((take) => take.voice === voice).length
  }

  async add(name: string): Promise<Voice> {
    const voice = { id: crypto.randomUUID(), name: name.trim() || t('My voice') }
    await putVoice(voice)
    this.list = [...this.list, voice]
    // Asks the browser not to clear these when space runs low. Whatever it answers, the recordings are used the same way.
    navigator.storage?.persist?.().catch(() => {})
    return voice
  }

  /** Saves the verses whose lines can all be told apart, and returns the ids of the others. */
  async save(voice: string, marked: Marked[]): Promise<string[]> {
    const unclear: string[] = []
    const ready = marked.flatMap(({ verse, samples, taps }) => {
      const lines = stretches(samples, taps)
      if (!lines) {
        unclear.push(verse)
        return []
      }
      return [{ take: { key: keyOf(voice, verse), voice, verse, lines }, sound: toInt16(louder(samples)) }]
    })
    if (ready.length) await putTakes(ready)
    this.takes = new Map([...this.takes, ...ready.map(({ take }) => [take.key, take] as const)])
    return unclear
  }

  async forget(voice: string, verse: string): Promise<void> {
    await removeTake(keyOf(voice, verse))
    this.takes = new Map([...this.takes].filter(([key]) => key !== keyOf(voice, verse)))
  }

  async remove(id: string): Promise<void> {
    await removeVoice(id)
    if (this.chosen === id) this.choose('')
    this.list = this.list.filter((voice) => voice.id !== id)
    this.takes = new Map([...this.takes].filter(([, take]) => take.voice !== id))
  }

  async removeAll(): Promise<void> {
    this.choose('')
    await removeAll()
    this.list = []
    this.takes = new Map()
  }

  async toFile(id: string): Promise<Blob> {
    const verses = []
    for (const { voice, verse, lines } of this.takes.values()) {
      if (voice !== id) continue
      const sound = await readSound(voice, verse)
      if (sound) verses.push({ verse, lines, sound })
    }
    return writeVoice({ name: this.find(id)!.name, verses })
  }

  /** Adds the voice in the file beside the others, so that it can never replace one. */
  async fromFile(file: Blob): Promise<Voice> {
    const { name, verses } = await readVoice(file)
    const voice = await this.add(name)
    const takes = verses.map(({ verse, lines, sound }) => ({ take: { key: keyOf(voice.id, verse), voice: voice.id, verse, lines }, sound }))
    try {
      if (takes.length) await putTakes(takes)
    } catch (error) {
      await this.remove(voice.id)
      throw error
    }
    this.takes = new Map([...this.takes, ...takes.map(({ take }) => [take.key, take] as const)])
    return voice
  }
}

export const voices = new Voices()

/** One line of a recorded verse, for the player. */
export async function voiceSamples(voice: string, verse: string, line: number): Promise<Float32Array> {
  const stretch = voices.take(voice, verse)?.lines[line]
  const sound = stretch && (await readSound(voice, verse))
  if (!sound) throw new Error(t`No recording of ${verse}`)
  return Float32Array.from(sound.subarray(Math.round(stretch.from * SAMPLE_RATE), Math.round(stretch.to * SAMPLE_RATE)), (sample) => sample / 32768)
}
