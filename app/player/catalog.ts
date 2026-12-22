import { countSyllables } from '../lib/sanskrit'

/** What the player needs to know about a verse. The content files hold more than this. */
export interface PlayerVerse {
  id: string
  /** Short, because menus show it under the section, such as "Verse 12". */
  label: string
  /** The printed verse number, if it has one. */
  number?: number
  /** The text it belongs to. */
  text: { id: string; title: string }
  sectionId: string
  /** Title of the section it belongs to. */
  section: string
  lines: { printed: string; easy: string }[]
  audioReview: string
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

export type SoundSource = { kind: 'clip'; clip: Clip } | { kind: 'tones'; syllables: number }

export interface PlayerLine {
  /** Index in the verse's lines. */
  line: number
  source: SoundSource
}

export interface PlayerItem {
  verse: PlayerVerse
  /** Only the lines that can be heard. */
  lines: PlayerLine[]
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

export function buildCatalog(verses: PlayerVerse[], clips: Clip[]): Catalog {
  const byLine = new Map(clips.map((clip) => [`${clip.verse}/${clip.line}`, clip]))
  let found = 0
  const items = verses.map((verse) => {
    const lines: PlayerLine[] = []
    verse.lines.forEach(({ printed }, line) => {
      const clip = byLine.get(`${verse.id}/${line}`)
      if (clip && isPlayable(clip, printed)) lines.push({ line, source: { kind: 'clip', clip } })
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
      })),
    })),
  }
}

const place = (verse: PlayerVerse) => (verse.number ? `verse ${verse.number}` : verse.label)

/** Such as "The thousand names, verses 1 to 10". */
export function describeRange(first: PlayerVerse, last: PlayerVerse): string {
  const start = `${first.section}, ${place(first)}`
  if (first.id === last.id) return start
  if (first.section !== last.section) return `${start} to ${last.section}, ${place(last)}`
  if (first.number && last.number) return `${first.section}, verses ${first.number} to ${last.number}`
  return `${start} to ${place(last)}`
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
    sets.push({ label: describeRange(first, last), from: first.id, to: last.id })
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
