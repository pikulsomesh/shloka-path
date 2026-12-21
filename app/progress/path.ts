import { isKnown, steps, type SavedEvent, type Step, type WordKey } from './format'

/** The parts of a verse that lessons need. */
export interface PathVerse {
  id: string
  section: string
  lines: { printed: string; easy: string }[]
}

export interface Level<V extends PathVerse = PathVerse> {
  id: string
  section: string
  /** Position within its section, from 1, or null when the section is a single level. */
  number: number | null
  verses: V[]
}

const LEVEL_SIZE = 10
const NAMES = 'names'

/**
 * Splits the name verses into levels of ten. Every other section is one level. The name verses come
 * first, because they are what most learners come for. The rest keep their reading order.
 */
export function levels<V extends PathVerse>(verses: readonly V[]): Level<V>[] {
  const sections = new Map<string, V[]>()
  for (const verse of verses) {
    const group = sections.get(verse.section)
    if (group) group.push(verse)
    else sections.set(verse.section, [verse])
  }
  const names = sections.get(NAMES) ?? []
  sections.delete(NAMES)
  const result: Level<V>[] = []
  for (let start = 0; start < names.length; start += LEVEL_SIZE) {
    const number = start / LEVEL_SIZE + 1
    result.push({ id: `${NAMES}-${number}`, section: NAMES, number, verses: names.slice(start, start + LEVEL_SIZE) })
  }
  for (const [section, group] of sections) result.push({ id: section, section, number: null, verses: group })
  return result
}

export type StepsDone = ReadonlyMap<string, ReadonlySet<Step>>

/** The steps finished for each verse. A missed try does not finish a step, and nothing undoes one. */
export function stepsDone(events: readonly SavedEvent[]): StepsDone {
  const done = new Map<string, Set<Step>>()
  for (const event of events) {
    if (!isKnown(event) || event.kind !== 'step' || event.rating === 'missed') continue
    const verse = done.get(event.verse) ?? new Set()
    done.set(event.verse, verse.add(event.step))
  }
  return done
}

/** The first step not finished yet, or null once the verse is done. */
export function nextStep(done: StepsDone, verse: string): Step | null {
  return steps.find((step) => !done.get(verse)?.has(step)) ?? null
}

export const versesDone = (done: StepsDone, level: Level): number =>
  level.verses.filter((verse) => nextStep(done, verse.id) === null).length

export interface Lesson<V extends PathVerse = PathVerse> {
  level: Level<V>
  verse: V
  step: Step
}

/** The first unfinished verse along the path, or null once everything is done. */
export function nextLesson<V extends PathVerse>(path: readonly Level<V>[], done: StepsDone): Lesson<V> | null {
  for (const level of path) {
    for (const verse of level.verses) {
      const step = nextStep(done, verse.id)
      if (step) return { level, verse, step }
    }
  }
  return null
}

export interface PathWord {
  key: WordKey
  printed: string
  easy: string
}

const split = (line: string) => line.split(/\s+/).filter(Boolean)

/** The printed words of each line, with the key each is saved under. */
export function wordsOf(verse: PathVerse): PathWord[][] {
  return verse.lines.map(({ printed, easy }, line) => {
    const pieces = split(easy)
    return split(printed).map((word, index) => ({
      key: `${verse.id}/${line}/${index}`,
      printed: word,
      easy: pieces[index] ?? word,
    }))
  })
}

export const verseOf = (key: WordKey): string => key.split('/').slice(0, -2).join('/')
