import { t } from '../lib/labels'
import { TONE, type Clip, type PlayerItem, type PlayerLine } from './catalog'

export const SAMPLE_RATE = 24000

/** Where the learner gets time to repeat aloud. */
export type PauseMode = 'none' | 'half' | 'shloka' | 'ear'

export interface Cue {
  /** "meaning" is silence that can be repeated for as long as the meaning is being read. */
  kind: 'line' | 'turn' | 'gap' | 'meaning'
  /** Index in the verse's lines. A turn after several lines has none. One line can have several cues. */
  line?: number
  /** Which half of the line this is, when only half is sung or said. */
  part?: 1 | 2
  /** Where the sound begins in the line's clip, in seconds, when it is not the beginning. */
  from?: number
  /** How many times a turn has room for, when it is more than once. */
  times?: number
  start: number
  end: number
  /** When each printed word of the line starts, on the same clock as start and end. In half a line, the words of the
      other half fall outside start and end. */
  words?: number[]
}

const LINE_GAP = 0.5
const VERSE_GAP = 1.2
/** Chrome on Android gives no lock-screen controls to a sound shorter than five seconds. */
const SHORTEST_TRACK = 6
/** Silence at the end of a verse that a spoken meaning is laid over. */
const MEANING_ROOM = 4

/** One line to lay out. The cut is where its second half begins, and that half's first word. */
export interface SungLine {
  line: number
  seconds: number
  words?: number[]
  cut?: { word: number; at: number }
}

/** Time to repeat something aloud: as long as it took to hear, plus a breath. */
export const turnSeconds = (heard: number) => heard * 1.1 + 0.6

/**
 * Lays out one verse. "ear" is the traditional way of learning: each half of a line is heard once and said twice,
 * then the whole line is said, and then all the lines so far together. A line that cannot be halved is itself said twice.
 * The verse is a single track, so that the phone never has a silent moment in which to stop the app.
 */
export function layOut(lines: SungLine[], pause: PauseMode, meaning = false): Cue[] {
  const cues: Cue[] = []
  let at = 0
  const add = (kind: Cue['kind'], seconds: number, line?: number, more: Partial<Cue> = {}) => {
    cues.push({ kind, line, start: at, end: at + seconds, ...more })
    at += seconds
  }
  const sing = ({ line, seconds, words }: SungLine) => {
    const start = at
    add('line', seconds, line, words && { words: words.map((time) => start + time) })
  }
  const singHalves = ({ line, seconds, words, cut }: SungLine) => {
    const { word, at: middle } = cut!
    for (const [part, from, to] of [[1, 0, middle], [2, middle, seconds]] as const) {
      const start = at - from
      // The second half is cut a little before its first word, which lights up at once all the same.
      const times = words?.map((time, index) => start + (part === 2 && index === word ? from : time))
      add('line', to - from, line, { part, ...(from && { from }), ...(times && { words: times }) })
      add('turn', 2 * turnSeconds(to - from), line, { part, times: 2 })
      add('gap', LINE_GAP)
    }
  }
  lines.forEach((sung, index) => {
    const { line, seconds } = sung
    if (index > 0) add('gap', LINE_GAP)
    if (pause === 'ear' && sung.cut) singHalves(sung)
    sing(sung)
    if (pause === 'ear') {
      if (sung.cut) add('turn', turnSeconds(seconds), line)
      else add('turn', 2 * turnSeconds(seconds), line, { times: 2 })
      if (index === 0) return
      const began = at
      for (const earlier of lines.slice(0, index + 1)) {
        add('gap', LINE_GAP)
        sing(earlier)
      }
      add('turn', turnSeconds(at - began))
    }
    if (pause === 'half') add('turn', turnSeconds(seconds), line)
  })
  if (pause === 'shloka') add('turn', turnSeconds(at))
  add('gap', Math.max(VERSE_GAP, SHORTEST_TRACK - at))
  if (meaning) add('meaning', MEANING_ROOM)
  return cues
}

/** How long the verses take to play, or undefined while the length of some clip is not known. */
export function playingSeconds(
  items: PlayerItem[],
  { pause, repeats, speed }: { pause: PauseMode; repeats: number; speed: number },
): number | undefined {
  let total = 0
  for (const { lines } of items) {
    const lengths = lines.map(({ line, source, words, half }) => ({
      line,
      cut: half && words ? { word: half, at: words[half]! } : undefined,
      seconds: source.kind === 'clip' ? source.clip.seconds : source.kind === 'own' ? source.seconds : source.syllables * TONE,
    }))
    if (lengths.some(({ seconds }) => seconds === undefined)) return undefined
    total += layOut(lengths as SungLine[], pause).at(-1)!.end
  }
  return (total * repeats) / speed
}

export const cueAt = (cues: Cue[], time: number) => cues.find((cue) => time < cue.end) ?? cues.at(-1)

/** The printed word heard at this moment, counted from 0. The first one lights up with its line. */
export function wordAt(cue: Cue | undefined, time: number): number | undefined {
  if (cue?.kind !== 'line' || !cue.words) return undefined
  return Math.max(0, cue.words.findLastIndex((start) => start <= time))
}

/** What the learner should do now. */
export function turnText({ part, times }: Cue): string {
  if (part) return part === 1 ? t('Your turn. Say the first half twice.') : t('Your turn. Say the second half twice.')
  return times === 2 ? t('Your turn. Say it twice.') : t('Your turn. Say it aloud.')
}

/** The quietest moment just before a word, so that a cut there takes nothing off either side. Word times can be late. */
export function quietBefore(samples: Float32Array, time: number, rate = SAMPLE_RATE): number {
  const step = Math.round(rate / 100)
  const last = Math.round(time * rate)
  let best = last
  let least = Infinity
  for (let at = Math.max(step, last - 15 * step); at <= last; at += step) {
    let loudness = 0
    for (let i = at - step; i < at + step; i++) loudness += (samples[i] ?? 0) ** 2
    if (loudness <= least) [best, least] = [at, loudness]
  }
  return best / rate
}

/** Eases a piece in and out where it was cut, because a sudden edge clicks. */
function soften(piece: Float32Array, rate = SAMPLE_RATE): Float32Array {
  const length = Math.min(Math.round(rate * 0.015), piece.length >> 1)
  for (let i = 0; i < length; i++) {
    piece[i]! *= i / length
    piece[piece.length - 1 - i]! *= i / length
  }
  return piece
}

/** The start of a sound file that holds this many samples. */
function wavHeader(length: number, rate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44)
  const view = new DataView(buffer)
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF')
  view.setUint32(4, 36 + length * 2, true)
  text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  text(36, 'data')
  view.setUint32(40, length * 2, true)
  return buffer
}

function toPcm(samples: Float32Array): Int16Array<ArrayBuffer> {
  const out = new Int16Array(samples.length)
  for (let i = 0; i < samples.length; i++) out[i] = Math.max(-1, Math.min(1, samples[i]!)) * 32767
  return out
}

/** One sound file from pieces that follow each other without a gap. */
export const wavOf = (pieces: Int16Array<ArrayBuffer>[], rate = SAMPLE_RATE): Blob =>
  new Blob([wavHeader(pieces.reduce((sum, { length }) => sum + length, 0), rate), ...pieces], { type: 'audio/wav' })

/** Soft notes, one for each syllable. They stand in for chanting that has not been made and cannot be mistaken for it. */
export function placeholderTones(syllables: number, rate = SAMPLE_RATE): Float32Array {
  const step = Math.round(rate * TONE)
  const samples = new Float32Array(step * syllables)
  for (let n = 0; n < syllables; n++) {
    const pitch = n === syllables - 1 ? 196 : [220, 220, 247, 220][n % 4]!
    for (let i = 0; i < step; i++) {
      const t = i / step
      const envelope = Math.min(1, t * 12) * (1 - t) ** 1.5
      samples[n * step + i] = 0.16 * envelope * Math.sin((2 * Math.PI * pitch * i) / rate)
    }
  }
  return samples
}

export function clipUrl(clip: Clip): string {
  const version = clip.sha256 ? `?v=${clip.sha256.slice(0, 8)}` : ''
  return import.meta.env.BASE_URL + clip.src + version
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** Tries again after a lost connection, as in a tunnel, but not when the server says the file does not exist. */
async function download(url: string): Promise<ArrayBuffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(15000) })
      if (response.ok) return await response.arrayBuffer()
      if (response.status < 500) throw new MissingSound(`${response.status} ${url}`)
      throw new Error(`${response.status} ${url}`)
    } catch (error) {
      if (error instanceof MissingSound || attempt === 3) throw error
      await wait(attempt * 1500)
    }
  }
}
class MissingSound extends Error {}

async function lineSamples({ source }: PlayerLine): Promise<Float32Array> {
  if (source.kind === 'tones') return placeholderTones(source.syllables)
  if (source.kind === 'own') return source.load()
  const file = await download(clipUrl(source.clip))
  const decoded = await new OfflineAudioContext(1, 1, SAMPLE_RATE).decodeAudioData(file)
  return decoded.getChannelData(0)
}

/** Where one verse lies in a track that holds several. */
export interface Span {
  /** Counted from the first verse that was asked for. */
  index: number
  start: number
  end: number
}

export interface Track {
  url: string
  cues: Cue[]
  /** Only in a track of several verses. A verse that could not be loaded has none. */
  spans?: Span[]
}

async function render(item: PlayerItem, pause: PauseMode, meaning: boolean): Promise<{ samples: Float32Array; cues: Cue[] }> {
  const sounds = await Promise.all(item.lines.map(lineSamples))
  const cues = layOut(
    item.lines.map(({ line, words, half }, index) => {
      const sound = sounds[index]!
      const cut = half && words ? { word: half, at: quietBefore(sound, words[half]!) } : undefined
      return { line, words, cut, seconds: sound.length / SAMPLE_RATE }
    }),
    pause,
    meaning,
  )
  const samples = new Float32Array(Math.ceil(cues.at(-1)!.end * SAMPLE_RATE))
  // By line and not by position, because learning by ear plays a line more than once.
  const soundOf = new Map(item.lines.map(({ line }, index) => [line, sounds[index]!]))
  for (const cue of cues) {
    if (cue.kind !== 'line') continue
    const sound = soundOf.get(cue.line!)!
    const from = Math.round((cue.from ?? 0) * SAMPLE_RATE)
    const piece = cue.part ? soften(sound.slice(from, from + Math.round((cue.end - cue.start) * SAMPLE_RATE))) : sound
    samples.set(piece, Math.round(cue.start * SAMPLE_RATE))
  }
  return { samples, cues }
}

/** Makes the sound for one verse. The caller must revoke the address when it is no longer needed. */
export async function makeTrack(item: PlayerItem, pause: PauseMode, meaning = false): Promise<Track> {
  const { samples, cues } = await render(item, pause, meaning)
  return { url: URL.createObjectURL(wavOf([toPcm(samples)])), cues }
}

/** Verses made at the same time. More would hold too much unpacked sound in memory. */
const TOGETHER = 4
/** Stop trying when this many verses failed and none was loaded. */
const HOPELESS = 3

/** Lays rendered verses end to end, each with its own place and its cues on the shared clock. */
export function joinVerses(verses: { index: number; length: number; cues: Cue[] }[]): { cues: Cue[]; spans: Span[] } {
  let samples = 0
  const cues: Cue[] = []
  const spans = verses.map(({ index, length, cues: own }) => {
    // Counted in samples, so that the words of the last verse are as exact as those of the first.
    const start = samples / SAMPLE_RATE
    samples += length
    for (const cue of own) {
      cues.push({ ...cue, start: cue.start + start, end: cue.end + start, ...(cue.words && { words: cue.words.map((time) => time + start) }) })
    }
    return { index, start, end: samples / SAMPLE_RATE }
  })
  return { cues, spans }
}

/** Makes one track from several verses, leaving out those that cannot be loaded. It fails when none can. */
export async function makeLongTrack(items: PlayerItem[], pause: PauseMode, meaning = false): Promise<Track> {
  const made: { index: number; length: number; cues: Cue[]; pcm: Int16Array<ArrayBuffer> }[] = []
  let next = 0
  let failed = 0
  let reason: unknown
  const work = async () => {
    while (next < items.length && !(failed >= HOPELESS && made.length === 0)) {
      const index = next++
      try {
        const { samples, cues } = await render(items[index]!, pause, meaning)
        made.push({ index, length: samples.length, cues, pcm: toPcm(samples) })
      } catch (error) {
        failed++
        reason = error
      }
    }
  }
  await Promise.all(Array.from({ length: TOGETHER }, work))
  if (made.length === 0) throw reason
  made.sort((a, b) => a.index - b.index)
  return { url: URL.createObjectURL(wavOf(made.map(({ pcm }) => pcm))), ...joinVerses(made) }
}

/** Ten seconds of nothing. It keeps the phone's sound going while a verse is still loading. */
export const makeSilence = () =>
  URL.createObjectURL(wavOf([new Int16Array(80000)], 8000))
