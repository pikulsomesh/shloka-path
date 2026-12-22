import type { Stretch } from './shape'
import type { Sound } from './store'
import { t } from '../lib/labels'

/** One voice in one file, so that it survives a browser that clears its storage, and can move to another device. */
export interface VoiceFile {
  name: string
  verses: { verse: string; lines: Stretch[]; sound: Sound }[]
}

// First these letters, then the length of the description, then the description as JSON, then every sound in the same order.
const MARK = 'ShlokaV1'

export class VoiceFileError extends Error {}

export function writeVoice({ name, verses }: VoiceFile): Blob {
  const about = new TextEncoder().encode(
    JSON.stringify({ name, verses: verses.map(({ verse, lines, sound }) => ({ verse, lines, samples: sound.length })) }),
  )
  const length = new DataView(new ArrayBuffer(4))
  length.setUint32(0, about.length, true)
  // Sounds are two bytes a sample, lowest byte first, which is how every phone and computer the app runs on holds them.
  return new Blob([MARK, length.buffer, about, ...verses.map(({ sound }) => sound)], { type: 'application/octet-stream' })
}

const isStretch = (value: unknown): value is Stretch => {
  const { from, to } = (value ?? {}) as Partial<Stretch>
  return Number.isFinite(from) && Number.isFinite(to) && from! >= 0 && to! > from!
}

export async function readVoice(file: Blob): Promise<VoiceFile> {
  const wrong = (cause?: unknown) => new VoiceFileError(t('This is not a voice file from Shloka Path, or it is damaged.'), { cause })
  const start = await file.slice(0, 12).arrayBuffer()
  if (start.byteLength < 12 || new TextDecoder().decode(start.slice(0, 8)) !== MARK) throw wrong()
  let at = 12 + new DataView(start).getUint32(8, true)
  let about: { name?: unknown; verses?: unknown }
  try {
    about = JSON.parse(await file.slice(12, at).text())
  } catch (error) {
    throw wrong(error)
  }
  if (typeof about?.name !== 'string' || !Array.isArray(about.verses)) throw wrong()
  const verses: VoiceFile['verses'] = []
  for (const { verse, lines, samples } of about.verses) {
    if (typeof verse !== 'string' || !Array.isArray(lines) || !lines.every(isStretch) || !Number.isInteger(samples) || samples < 1) throw wrong()
    const end = at + samples * 2
    if (end > file.size) throw wrong()
    verses.push({ verse, lines: lines.map(({ from, to }) => ({ from, to })), sound: new Int16Array(await file.slice(at, end).arrayBuffer()) })
    at = end
  }
  return { name: about.name, verses }
}
