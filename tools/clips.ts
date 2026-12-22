import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { halfWord, type ClipFiles, type ClipList, type ClipTimes } from '../app/player/clips.ts'
import { METRES } from '../app/lib/metre.ts'
import type { Verse } from '../content/types'

/** One entry of content/audio/clips.json, made by tools/audio/lines.py. */
export interface MadeClip {
  id: string
  verse: string
  line: number
  src: string
  seconds: number
  bytes: number
  sha256: string
  text: string
  screen: { result: string }
}

/** content/audio/timings.json, made by tools/timings/align.py: when each printed word starts, in seconds. */
export type Timings = Record<string, { sha256: string; words: number[] }>

/** What the clips are of: the printed lines of each verse, by the id of its text. */
export type Spoken = Map<string, { work: string; metre?: string; lines: string[] }>

/** A clip that failed its check, or was made from a line that has since been corrected, would teach a mistake. */
export const isPlayable = (clip: MadeClip, printed: string | undefined): boolean => clip.screen.result !== 'mismatch' && clip.text === printed

/** Sorts the clips by text, and leaves out those that must not be played. */
export function sortClips(clips: MadeClip[], timings: Timings, spoken: Spoken): { list: Record<string, ClipList>; times: Record<string, ClipTimes>; files: ClipFiles } {
  const list: Record<string, ClipList> = {}
  const times: Record<string, ClipTimes> = {}
  const files: ClipFiles = {}
  for (const clip of clips) {
    const verse = spoken.get(clip.verse)
    const printed = verse?.lines[clip.line]
    if (!verse || !isPlayable(clip, printed)) continue
    // The app works out both from the verse, so that they need not be in its first download.
    if (clip.id !== `${clip.verse}-${clip.line + 1}` || clip.src !== `audio/${clip.id}.mp3`) throw new Error(`The clip ${clip.id} has an unexpected name`)
    ;((list[verse.work] ??= {})[clip.verse] ??= []).push([clip.line, clip.seconds, clip.sha256.slice(0, 8)])
    ;(files[verse.work] ??= []).push([clip.id, clip.bytes, clip.sha256])
    const known = timings[clip.id]
    // A clip that was made again has other times, and its line lights up whole.
    if (known && clip.sha256.startsWith(known.sha256) && known.words.length === printed!.split(' ').length) {
      ;(times[verse.work] ??= {})[clip.id] = [halfWord(printed!, METRES[verse.metre ?? '']) ?? 0, ...known.words]
    }
  }
  return { list, times, files }
}

const content = fileURLToPath(new URL('../content/', import.meta.url))
const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T
const folders = (path: string) => (existsSync(path) ? readdirSync(path, { withFileTypes: true }).filter((each) => each.isDirectory()).map(({ name }) => name) : [])

function readSpoken(): Spoken {
  const spoken: Spoken = new Map()
  for (const text of folders(join(content, 'texts'))) {
    for (const file of readdirSync(join(content, 'texts', text)).filter((name) => /^\d.*\.json$/.test(name))) {
      for (const { id, metre, lines } of read<{ verses?: Verse[] }>(join(content, 'texts', text, file)).verses ?? []) {
        spoken.set(id, { work: text, metre, lines: lines.map(({ printed }) => printed) })
      }
    }
  }
  return spoken
}

/**
 * Lets the app load parts of content/audio/clips.json, whose whole would be far too large for the first download:
 * ?texts, the clips that can be played, for each text;
 * ?times, when their words start; and ?files, what is needed to save them on the device.
 */
export function clipLists(): Plugin {
  let made: Record<string, unknown> | undefined
  return {
    name: 'clip-lists',
    enforce: 'pre',
    buildStart() { made = undefined },
    load(id) {
      const [file, part] = id.split('?')
      if (!file!.endsWith('/audio/clips.json') || !part || !['texts', 'times', 'files'].includes(part)) return
      if (!made) {
        const { clips } = read<{ clips: MadeClip[] }>(file!)
        const times = join(content, 'audio/timings.json')
        const sorted = sortClips(clips, existsSync(times) ? read<{ lines: Timings }>(times).lines : {}, readSpoken())
        made = { texts: sorted.list, times: sorted.times, files: sorted.files }
      }
      this.addWatchFile(file!)
      return { code: `export default JSON.parse(${JSON.stringify(JSON.stringify(made[part]))})`, moduleType: 'js', map: null }
    },
  }
}
