import { between, describeRange, type PlayerItem } from './catalog'
import type { PlayerOptions } from './player.svelte'
import { t } from '../lib/labels'

/** Verses played one after another. Both ends are verse ids. */
export interface ListPart {
  from: string
  to: string
}

export interface PlayList {
  id: string
  name: string
  parts: ListPart[]
  /** How this list plays. A ready-made list has none and follows the choices for everything else. */
  how?: PlayerOptions
}

/** The verses of a list in its own order. A part whose verses no longer exist is left out. */
export const listItems = (items: PlayerItem[], list: PlayList): PlayerItem[] =>
  list.parts.flatMap(({ from, to }) => between(items, from, to))

export function describePart(items: PlayerItem[], { from, to }: ListPart): string {
  const verses = between(items, from, to)
  return verses.length ? describeRange(verses[0]!.verse, verses.at(-1)!.verse) : t('Verses that are no longer in the app')
}

const READY: { id: string; name: string; text: string; sections: string[] }[] = [
  { id: 'ready-names', name: 'Only the thousand names', text: 'vsn', sections: ['names'] },
  { id: 'ready-short', name: 'Meditation verses, then the names', text: 'vsn', sections: ['dhyana', 'names'] },
  { id: 'ready-fruits', name: 'The names, then the fruits of reciting them', text: 'vsn', sections: ['names', 'phalashruti'] },
]

/** Lists that come with the app. Each appears once every one of its sections has some sound. */
export function readyLists(items: PlayerItem[]): PlayList[] {
  return READY.flatMap(({ id, name, text, sections }) => {
    const parts = sections.flatMap((section) => {
      const found = items.filter(({ verse }) => verse.text.id === text && verse.sectionId === section)
      if (!found.some((item) => item.lines.length > 0)) return []
      return [{ from: found[0]!.verse.id, to: found.at(-1)!.verse.id }]
    })
    return parts.length === sections.length ? [{ id, name, parts }] : []
  })
}

/** A copy of the list with one part moved up (-1) or down (1). */
export function movePart(list: PlayList, index: number, by: -1 | 1): PlayList {
  const parts = [...list.parts]
  const [part] = parts.splice(index, 1)
  if (part) parts.splice(Math.max(0, index + by), 0, part)
  return { ...list, parts }
}
