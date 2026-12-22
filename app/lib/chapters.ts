import { createSubscriber } from 'svelte/reactivity'
import type { Line, Part, Verse, Word } from '../../content/types'

/**
 * Verses that are fetched when they are needed: every file of every text but the Viṣṇu Sahasranāma. The app starts with an
 * outline of each file, made by tools/outlines.ts: which verses there are and how many lines each has. "Chapter" stands for
 * such a file here.
 *
 * A verse from an outline can be used like any other. Reading its words, its meaning or who speaks fetches the chapter.
 * Until it is here the words are empty, and whatever was drawn from them is drawn again when they arrive.
 * App.svelte fetches what the address names, and what a page says it needs, before it opens the page.
 */
export interface Outline {
  section: string
  title: string
  verses: (Pick<Verse, 'id' | 'number' | 'song' | 'metre' | 'metreNote' | 'review'> & { speaker?: true; lines: number; opening?: string })[]
}

interface Chapter {
  /** The verses by id, once they are here. */
  verses?: Map<string, Verse>
  /** Makes what is being drawn follow the arrival. */
  follow: () => void
  fetch: () => Promise<void>
}

const chapterOf = new Map<string, Chapter>()
const all = new Set<Chapter>()

function chapter(load: () => Promise<Part>): Chapter {
  let arrived = () => {}
  let busy: Promise<void> | undefined
  const it: Chapter = {
    follow: createSubscriber((update) => {
      arrived = update
      return () => (arrived = () => {})
    }),
    fetch: () =>
      (busy ??= load().then(
        ({ verses }) => {
          it.verses = new Map(verses.map((verse) => [verse.id, verse]))
          arrived()
        },
        (error: unknown) => {
          busy = undefined // So that the next try fetches it again.
          throw error
        },
      )),
  }
  all.add(it)
  return it
}

const NO_WORDS: Word[] = []

const openings = new Map<string, string>()
/** How a verse without a number begins, which is what lists call it by. It is here before the verse itself. */
export const openingOf = (verse: Verse): string | undefined => openings.get(verse.id) ?? verse.lines[0]?.printed

/** The verses of an outline, which fill themselves when `load` has fetched the chapter. */
export function versesOf(outline: Outline, load: () => Promise<Part>): Verse[] {
  const own = chapter(load)
  return outline.verses.map(({ speaker, lines, opening, ...known }) => {
    if (opening) openings.set(known.id, opening)
    chapterOf.set(known.id, own)
    const whole = (): Verse | undefined => {
      own.follow()
      if (!own.verses) own.fetch().catch(() => {})
      return own.verses?.get(known.id)
    }
    const line = (find: (verse: Verse) => Line | undefined): Line => {
      const real = () => {
        const verse = whole()
        return verse && find(verse)
      }
      return {
        get printed() { return real()?.printed ?? '' },
        get easy() { return real()?.easy ?? '' },
        get words() { return real()?.words ?? NO_WORDS },
        get variants() { return real()?.variants },
      }
    }
    let made: Line[] | undefined // Not made until they are asked for: there are thousands, and the first page needs a few.
    return {
      ...known,
      section: outline.section,
      ...(speaker && { speaker: line((verse) => verse.speaker) }),
      get meaning() { return whole()?.meaning },
      get meaningSource() { return whole()?.meaningSource },
      get lines() { return (made ??= Array.from({ length: lines }, (_, i) => line((verse) => verse.lines[i]))) },
    }
  })
}

/** Fetches the chapters of these verses. Nothing to wait for when they are here already or when an id is not a verse. */
export function fetchVerses(ids: readonly string[]): Promise<unknown> | undefined {
  const missing = new Set(ids.flatMap((id) => chapterOf.get(id) ?? []).filter(({ verses }) => !verses))
  return missing.size > 0 ? Promise.all([...missing].map((each) => each.fetch())) : undefined
}

/** Fetches every chapter of every text, for what looks through all of them. */
export const fetchAll = (): Promise<unknown> | undefined => {
  const missing = [...all].filter(({ verses }) => !verses)
  return missing.length > 0 ? Promise.all(missing.map((each) => each.fetch())) : undefined
}
