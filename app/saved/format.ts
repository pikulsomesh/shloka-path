import { FormatError } from '../progress/format'
import { t } from '../lib/labels'

export const KEY = 'shloka-path-saved'

/** A favourite, a private note, or both. */
export interface Kept {
  /** Milliseconds since 1970 when it was first kept. */
  at: number
  favourite?: boolean
  note?: string
}

/** By address: a verse id, such as "vsn-names-7", or a name as nameId gives it. */
export type AllKept = Record<string, Kept>

/** "name/58" for the Viṣṇu Sahasranāma, and "name/lsn/58" in any other text, because each numbers its names from 1. */
export const nameId = (text: string, n: number): string => (text === 'vsn' ? `name/${n}` : `name/${text}/${n}`)

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function isKept(value: unknown): value is Kept {
  return (
    isObject(value) &&
    typeof value.at === 'number' &&
    Number.isFinite(value.at) &&
    (value.favourite === undefined || typeof value.favourite === 'boolean') &&
    (value.note === undefined || typeof value.note === 'string')
  )
}

const isEmpty = ({ favourite, note }: Kept) => !favourite && !note?.trim()

/** Changes one entry. An entry with neither a heart nor a note goes away. */
export function change(all: AllKept, id: string, what: Partial<Pick<Kept, 'favourite' | 'note'>>, now: number): AllKept {
  const { [id]: before, ...others } = all
  const after: Kept = { ...before, ...what, at: before?.at ?? now }
  return isEmpty(after) ? others : { ...others, [id]: after }
}

/** Reads what this browser saved, and leaves out anything damaged. */
export function readKept(saved: string | null): AllKept {
  try {
    const all: unknown = JSON.parse(saved ?? '{}')
    return isObject(all) ? Object.fromEntries(Object.entries(all).filter((entry): entry is [string, Kept] => isKept(entry[1]))) : {}
  } catch {
    return {}
  }
}

/** The part of an exported file that holds favourites and notes. Files made before they existed have none. */
export function keptInFile(file: unknown): AllKept {
  const all = isObject(file) ? file.kept : undefined
  if (all === undefined) return {}
  if (!isObject(all) || !Object.values(all).every(isKept)) throw new FormatError(t('This progress file is damaged.'))
  return all as AllKept
}

/** Adds favourites and notes from a file. Nothing is removed: where two notes differ, both are kept. */
export function addKept(here: AllKept, file: AllKept): AllKept {
  const all = { ...here }
  for (const [id, theirs] of Object.entries(file)) {
    if (isEmpty(theirs)) continue
    const mine = all[id]
    all[id] = mine
      ? { at: Math.min(mine.at, theirs.at), favourite: mine.favourite || theirs.favourite, note: bothNotes(mine.note, theirs.note) || undefined }
      : theirs
  }
  return all
}

function bothNotes(mine = '', theirs = ''): string {
  if (mine.includes(theirs)) return mine
  return theirs.includes(mine) ? theirs : `${mine}\n\n${theirs}`
}
