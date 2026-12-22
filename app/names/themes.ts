import type { Name } from '../../content/types'

/** content/themes/<text>.json */
export interface ThemeFile {
  text: string
  /** Changed to "approved" only when a person has read the groupings. */
  review: 'unreviewed' | 'approved'
  themes: Theme[]
}

export interface Theme {
  /** The address of the theme, #/names/<id>. */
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

let file: Promise<ThemeFile> | undefined

/** The groupings, which are loaded the first time that somebody needs them. */
export async function loadThemes(): Promise<ThemeFile> {
  file ??= import('../../content/themes/vsn.json').then((loaded) => loaded.default as ThemeFile)
  try {
    return await file
  } catch (error) {
    file = undefined // So that the next visit tries again.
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
