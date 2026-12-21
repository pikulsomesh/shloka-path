import { toDevanagari, withLongMarks } from './sanskrit'

export const choices = {
  view: ['printed', 'easy', 'meaning'],
  script: ['roman', 'devanagari'],
  longMarks: ['plain', 'marked'],
  marks: ['on', 'off'],
  size: ['small', 'medium', 'large', 'huge'],
  theme: ['auto', 'light', 'dark'],
} as const

export type Settings = { -readonly [K in keyof typeof choices]: (typeof choices)[K][number] }

const KEY = 'shloka-path-settings'
const defaults: Settings = { view: 'easy', script: 'roman', longMarks: 'plain', marks: 'on', size: 'medium', theme: 'auto' }

/** Keeps the saved values that this version still understands. */
export function readSettings(saved: string | null): Settings {
  const result: Record<string, string> = { ...defaults }
  try {
    const values: unknown = JSON.parse(saved ?? '{}')
    for (const [key, allowed] of Object.entries(choices)) {
      const value = (values as Record<string, unknown> | null)?.[key]
      if ((allowed as readonly unknown[]).includes(value)) result[key] = value as string
    }
  } catch {
    // Damaged settings fall back to the defaults.
  }
  return result as Settings
}

function load(): Settings {
  try {
    return readSettings(localStorage.getItem(KEY))
  } catch {
    return { ...defaults } // Storage is blocked.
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

/** Sanskrit in the learner's chosen script and spelling. */
export const show = (roman: string): string =>
  settings.script === 'devanagari' ? toDevanagari(roman) : settings.longMarks === 'marked' ? withLongMarks(roman) : roman
