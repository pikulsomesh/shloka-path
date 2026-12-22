import { countSyllables } from '../lib/sanskrit'
import { t } from '../lib/labels'

/** Length of one test tone, in seconds. */
export const TONE = 0.28

/** What the player needs to know about a verse. The content files hold more than this. */
export interface PlayerVerse {
  id: string
  /** Short, because menus show it under the section, such as "Verse 12". */
  label: string
  /** The printed verse number, if it has one. */
  number?: number
  /** The text it belongs to. */
  text: { id: string; title: string; /** Sanskrit that the computer voice on this device can chant. */ sanskrit?: boolean }
  sectionId: string
  /** Title of the section it belongs to. */
  section: string
  /** Syllables in a quarter of the verse, where its metre fixes them. */
  quarter?: number
  metre?: string
  lines: { printed: string; easy: string }[]
  audioReview: string
  /** Where it can be read, for a verse that Listen does not have. */
  page?: string
}

/** One entry of content/audio/clips.json. There is one clip for each line of a verse. */
export interface Clip {
  id: string
  verse: string
  line: number
  src: string
  seconds?: number
  text?: string
  sha256?: string
  screen?: { result: string }
}

/** content/audio/timings.json, made by tools/timings/align.py: when each printed word starts, in seconds. */
export type Timings = Record<string, { sha256: string; words: number[] }>

export type SoundSource = { kind: 'clip'; clip: Clip } | { kind: 'tones'; syllables: number } | OwnSound | MadeSound

/** A line in a voice that was recorded on this device. */
export interface OwnSound {
  kind: 'own'
  seconds: number
  load: () => Promise<Float32Array>
}

/** A line that the computer voice makes on this device when it is first needed. */
export interface MadeSound {
  kind: 'made'
  /** About how long it will be. */
  seconds: number
  load: () => Promise<Float32Array>
  /** Nobody waits for it any more. */
  cancel: () => void
}

export interface PlayerLine {
  /** Index in the verse's lines. */
  line: number
  source: SoundSource
  /** When each printed word starts, in seconds from the start of the line. Missing when that is not known. */
  words?: number[]
  /** The printed word that begins the second half. Missing when the half falls inside a word or the words are not timed. */
  half?: number
}

export interface PlayerItem {
  verse: PlayerVerse
  /** Only the lines that can be heard. */
  lines: PlayerLine[]
  /** Whose voice it is, when it was recorded on this device. */
  voice?: string
}

export interface Catalog {
  items: PlayerItem[]
  /** True while no chanting exists at all, so everything plays as test tones. */
  placeholder: boolean
}

/** A clip that failed its check, or was made from a line that has since been corrected, would teach a mistake. */
export function isPlayable(clip: Clip, printed: string): boolean {
  return clip.screen?.result !== 'mismatch' && (clip.text === undefined || clip.text === printed)
}

/** Times that belong to this very clip. A clip that was made again has other times, and its line lights up whole. */
function wordTimes(clip: Clip, printed: string, timings: Timings): number[] | undefined {
  const known = timings[clip.id]
  if (!known || !clip.sha256?.startsWith(known.sha256) || known.words.length !== printed.split(' ').length) return undefined
  return known.words
}

function toneTimes(printed: string): number[] {
  let syllables = 0
  return printed.split(' ').map((word) => {
    const start = syllables * TONE
    syllables += countSyllables(word)
    return start
  })
}

/** The word that begins the second quarter of a line, if the line holds two and a word begins there. */
export function halfWord(printed: string, quarter: number | undefined): number | undefined {
  if (!quarter || countSyllables(printed) !== 2 * quarter) return undefined
  let syllables = 0
  const word = printed.split(' ').findIndex((each) => {
    if (syllables === quarter) return true
    syllables += countSyllables(each)
    return false
  })
  return word > 0 ? word : undefined
}

export function buildCatalog(verses: PlayerVerse[], clips: Clip[], timings: Timings = {}): Catalog {
  const byLine = new Map(clips.map((clip) => [`${clip.verse}/${clip.line}`, clip]))
  let found = 0
  const items = verses.map((verse) => {
    const lines: PlayerLine[] = []
    verse.lines.forEach((own, line) => {
      const clip = byLine.get(`${verse.id}/${line}`)
      if (!clip) return // Before its words are read, which would fetch the chapter.
      const { printed } = own
      if (!isPlayable(clip, printed)) return
      const words = wordTimes(clip, printed, timings)
      lines.push({ line, source: { kind: 'clip', clip }, words, half: words && halfWord(printed, verse.quarter) })
    })
    found += lines.length
    return { verse, lines }
  })
  if (found > 0) return { items, placeholder: false }
  return {
    placeholder: true,
    items: verses.map((verse) => ({
      verse,
      lines: verse.lines.map(({ printed }, line) => ({
        line,
        source: { kind: 'tones', syllables: Math.max(1, countSyllables(printed)) },
        words: toneTimes(printed),
        half: halfWord(printed, verse.quarter),
      })),
    })),
  }
}

/** How many lines of a text there are, and how many of them can be heard as real chanting. */
export function soundOf({ items, placeholder }: Catalog, textId: string): { heard: number; all: number } {
  const own = items.filter(({ verse }) => verse.text.id === textId)
  const count = (lines: (item: PlayerItem) => unknown[]) => own.reduce((sum, item) => sum + lines(item).length, 0)
  return { heard: placeholder ? 0 : count((item) => item.lines), all: count((item) => item.verse.lines) }
}

const place = (verse: PlayerVerse) => (verse.number ? t`verse ${verse.number}` : verse.label)

/** Such as "The thousand names, verses 1 to 10". */
export function describeRange(first: PlayerVerse, last: PlayerVerse): string {
  const start = `${first.section}, ${place(first)}`
  if (first.id === last.id) return start
  if (first.section !== last.section) return t`${start} to ${last.section}, ${place(last)}`
  if (first.number && last.number) return t`${first.section}, verses ${first.number} to ${last.number}`
  return t`${start} to ${place(last)}`
}

export interface VerseSet {
  label: string
  from: string
  to: string
}

/** Sets of ten that never run across two sections. */
export function setsOfTen(verses: PlayerVerse[]): VerseSet[] {
  const sets: VerseSet[] = []
  for (let start = 0; start < verses.length; ) {
    const first = verses[start]!
    let end = start
    while (end + 1 < verses.length && end + 1 < start + 10 && verses[end + 1]!.section === first.section) end++
    const last = verses[end]!
    sets.push({ get label() { return describeRange(first, last) }, from: first.id, to: last.id })
    start = end + 1
  }
  return sets
}

/** Everything between two verses, whichever was chosen first. An unknown verse gives an empty list. */
export function between(items: PlayerItem[], from: string, to: string): PlayerItem[] {
  const a = items.findIndex((item) => item.verse.id === from)
  const b = items.findIndex((item) => item.verse.id === to)
  return a < 0 || b < 0 ? [] : items.slice(Math.min(a, b), Math.max(a, b) + 1)
}
