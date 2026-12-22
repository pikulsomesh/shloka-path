import type { Name } from '../../content/types'

/** content/themes/<text>.json */
export interface ThemeFile {
  text: string
  /** Changed to "approved" only when a person has read the groupings. */
  review: 'unreviewed' | 'approved'
  themes: Theme[]
}

export interface Theme {
  /** The last part of its address, as themesPage gives it. */
  id: string
  title: string
  about: string
  groups: { title?: string; names: Place[] }[]
}

export interface Place {
  n: number
  /** Why the name is here, when its short meaning does not show it. It restates the commentary. */
  note?: string
}

const files = import.meta.glob<ThemeFile>('../../content/themes/*.json', { import: 'default' })
const loaded = new Map<string, Promise<ThemeFile>>()
const pathOf = (textId: string) => `../../content/themes/${textId}.json`

export const hasThemes = (textId: string): boolean => pathOf(textId) in files

/** The address of the themes of a text, or of one theme: #/names/avatars, or #/names/lsn/form for another text. */
export const themesPage = (textId: string, theme?: string): string =>
  ['#/names', ...(textId === 'vsn' ? [] : [textId]), ...(theme ? [theme] : [])].join('/')

/** The groupings of a text, which are loaded the first time that somebody needs them. */
export async function loadThemes(textId = 'vsn'): Promise<ThemeFile> {
  const load = files[pathOf(textId)]
  if (!load) throw new Error(`No themes for ${textId}`)
  if (!loaded.has(textId)) loaded.set(textId, load())
  try {
    return await loaded.get(textId)!
  } catch (error) {
    loaded.delete(textId) // So that the next visit tries again.
    throw error
  }
}

/** Every number in a theme once, in order. A name can be in two groups of the same theme. */
export const numbersIn = ({ groups }: Theme): number[] =>
  [...new Set(groups.flatMap((group) => group.names.map(({ n }) => n)))].sort((a, b) => a - b)

/** Names that are in no theme. */
export function withoutTheme(names: Name[], themes: Theme[]): Name[] {
  const placed = new Set(themes.flatMap(numbersIn))
  return names.filter(({ n }) => !placed.has(n))
}

/** The names that are printed more than once, in the order they first appear. */
export function repeated(names: Name[]): Name[][] {
  const byForm = new Map<string, Name[]>()
  for (const name of names) {
    const same = byForm.get(name.roman)
    if (same) same.push(name)
    else byForm.set(name.roman, [name])
  }
  return [...byForm.values()].filter(({ length }) => length > 1)
}
