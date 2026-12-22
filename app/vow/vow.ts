import { addDays } from '../progress/days'
import type { Day, SavedEvent, VowEvent } from '../progress/format'
import { t } from '../lib/labels'

/** The parts of a verse and a text that a vow needs. */
export interface VowVerse {
  id: string
  number?: number
  lines: readonly unknown[]
}
export interface VowText<V extends VowVerse = VowVerse> {
  sections: { title: string; verses: V[] }[]
  verses: V[]
}

const is = <K extends string>(kind: K) => (event: SavedEvent): event is Extract<SavedEvent, { kind: K }> => event.kind === kind

/** The vow being kept: the newest one, unless the learner stopped it. An older one does not come back. */
export function currentVow(events: readonly SavedEvent[]): VowEvent | undefined {
  const newest = events
    .filter(is('vow'))
    .reduce<VowEvent | undefined>((best, vow) => (!best || vow.at > best.at || (vow.at === best.at && vow.id > best.id) ? (vow as VowEvent) : best), undefined)
  return newest && !events.some((event) => event.kind === 'vow-end' && event.vow === newest.id) ? newest : undefined
}

/**
 * Divides verses into parts that take about as long as each other to read, and returns where each part ends.
 * There are never more parts than verses, and the last part always ends on the last verse.
 */
export function divide(verses: readonly VowVerse[], count: number): number[] {
  const parts = Math.min(count, verses.length)
  const total = verses.reduce((sum, { lines }) => sum + lines.length, 0)
  const ends: number[] = []
  let read = 0
  for (const [index, { lines }] of verses.entries()) {
    const part = ends.length + 1
    if (part === parts) break
    const goal = (total * part) / parts
    const next = verses[index + 1]!.lines.length
    read += lines.length
    const nearest = read >= goal || goal - read <= read + next - goal
    // Every part still to come needs a verse of its own.
    const mustEnd = verses.length - (index + 1) === parts - part
    if (nearest || mustEnd) ends.push(index)
  }
  return parts > 0 ? [...ends, verses.length - 1] : []
}

export interface Standing<V extends VowVerse> {
  done: number
  total: number
  doneToday: boolean
  /** The day it ends if one part or reading is done each day from now on. A missed day only moves it. */
  lastDay: Day
  /** What to read next, or nothing once the vow is complete. */
  next?: V[]
}

export function standing<V extends VowVerse>(vow: VowEvent, events: readonly SavedEvent[], verses: V[], today: Day): Standing<V> {
  let done: number
  let total: number
  let next: V[] | undefined
  let days: Day[]
  if (vow.way === 'parts') {
    const ends = divide(verses, vow.count)
    const read = events.filter(is('part')).filter((event) => event.vow === vow.id)
    const reached = Math.max(-1, ...read.map(({ to }) => verses.findIndex(({ id }) => id === to)))
    const end = ends.find((index) => index > reached)
    done = ends.filter((index) => index <= reached).length
    total = ends.length
    next = end === undefined ? undefined : verses.slice(reached + 1, end + 1)
    days = read.map(({ day }) => day as Day)
  } else {
    const read = events.filter(is('reading')).filter((event) => event.text === vow.text && event.at > vow.at)
    done = Math.min(read.length, vow.count)
    total = vow.count
    next = done < total ? verses : undefined
    days = read.map(({ day }) => day as Day)
  }
  const doneToday = days.includes(today)
  const lastDay = next ? addDays(today, total - done - (doneToday ? 0 : 1)) : (days.toSorted().at(-1) ?? today)
  return { done, total, doneToday, lastDay, ...(next && { next }) }
}

/** Where some verses are in their text, such as "Verses 43 to 57". */
export function describe<V extends VowVerse>(verses: readonly V[], text: VowText<V>): string {
  const first = verses[0]!
  const last = verses.at(-1)!
  const sectionOf = (verse: V) => text.sections.find((section) => section.verses.includes(verse))!
  const [from, to] = [sectionOf(first), sectionOf(last)]
  const place = (verse: V, { title }: { title: string }) => (verse.number ? t`${title}, verse ${verse.number}` : title)
  if (from !== to) return t`${place(first, from)}, to ${place(last, to)}`
  // Headings and refrains have no number, so the numbers are those of the verses beside them.
  const numbers = verses.flatMap(({ number }) => number ?? [])
  const [low, high] = [numbers[0], numbers.at(-1)]
  if (low === undefined) return from.title
  if (text.sections.length > 1) return `${from.title}, ${low === high ? t`verse ${low}` : t`verses ${low} to ${high}`}`
  return low === high ? t`Verse ${low}` : t`Verses ${low} to ${high}`
}
