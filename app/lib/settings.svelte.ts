import { languages, type Language } from '../meanings/languages'
import { withLongMarks } from './sanskrit'
import { scripts, toScript, type Script } from './scripts'
import { hasTones, romanTones, withoutTones } from './tones'

export const choices = {
  view: ['printed', 'easy', 'meaning'],
  script: Object.keys(scripts) as Script[],
  meanings: Object.keys(languages) as Language[],
  /** Whether menus and buttons are in that language too, where they have been translated. */
  menus: ['on', 'off'],
  /** How much is said about a meaning. */
  depth: ['short', 'full', 'simple'],
  second: ['none', ...(Object.keys(scripts) as Script[])],
  longMarks: ['plain', 'marked'],
  marks: ['on', 'off'],
  /** How a text is read: one verse on each page, as many as the screen holds, or all of it on one long page. */
  pages: ['one', 'fit', 'scroll'],
  /** Whether the meaning stands below each verse on those pages. */
  withMeaning: ['on', 'off'],
  /** The tone marks of Vedic texts. */
  tones: ['on', 'off'],
  size: ['small', 'medium', 'large', 'huge'],
  theme: ['auto', 'light', 'dark'],
  /** Pro mode: how each sound was made. */
  details: ['off', 'on'],
} as const

export type Settings = { -readonly [K in keyof typeof choices]: (typeof choices)[K][number] }

const KEY = 'shloka-path-settings'
const defaults: Settings = { view: 'easy', script: 'roman', second: 'none', meanings: 'en', menus: 'on', depth: 'full', longMarks: 'plain', marks: 'on', tones: 'on', pages: 'one', withMeaning: 'on', size: 'medium', theme: 'auto', details: 'off' }

/** Keeps the saved values that this version still understands. */
export function readSettings(saved: string | null): Settings {
  const result: Record<string, string> = { ...defaults }
  try {
    const values: unknown = JSON.parse(saved ?? '{}')
    for (const [key, allowed] of Object.entries(choices)) {
      const value = (values as Record<string, unknown> | null)?.[key]
      if ((allowed as readonly unknown[]).includes(value)) result[key] = value as string
    }
    // Whoever chose a language when it was only for the meanings keeps English menus until they say otherwise.
    const old = values as Partial<Settings> | null
    if (old?.meanings && old.meanings !== 'en' && !old.menus) result.menus = 'off'
  } catch {
    // Damaged settings fall back to the defaults.
  }
  return result as Settings
}

/** The choices this device had saved when the page opened. One that came with an update is not among them. */
export let remembered: ReadonlySet<string> = new Set()

function load(): Settings {
  try {
    const saved = localStorage.getItem(KEY)
    remembered = new Set(Object.keys((JSON.parse(saved ?? '{}') as object | null) ?? {}))
    return readSettings(saved)
  } catch {
    return { ...defaults } // Storage is blocked, or what it holds is damaged.
  }
}

export const settings = $state(load())

export function saveSettings(): void {
  const text = JSON.stringify(settings)
  try {
    localStorage.setItem(KEY, text)
  } catch {
    // Storage is blocked, so the choice lasts until the app closes.
  }
}

/** Sanskrit in the learner's chosen script and spelling. `before` is what comes just before in the same word. */
export const show = (roman: string, before = ''): string => showIn(settings.script, roman, before)

export function showIn(script: Script, roman: string, before = ''): string {
  const text = settings.tones === 'off' && hasTones(roman) ? withoutTones(roman) : roman
  if (script !== 'roman') return toScript(text, script, before)
  return romanTones(settings.longMarks === 'marked' ? withLongMarks(text) : text)
}
