import type { Script } from './translit'

export interface Settings {
  script: Script
  /** Show ē and ō, as some books do, in place of plain e and o. */
  longEO: boolean
}

const KEY = 'shloka-path-settings'

/** Every setting, its default, and how to tell that a saved value can be used. */
const rules: { [K in keyof Settings]: { start: Settings[K]; valid: (value: unknown) => boolean } } = {
  script: { start: 'roman', valid: (value) => value === 'roman' || value === 'devanagari' },
  longEO: { start: false, valid: (value) => typeof value === 'boolean' },
}

/** Reads what is saved. Anything missing or damaged falls back to its default. */
export function readSettings(saved: string | null): Settings {
  let found: Record<string, unknown> = {}
  try {
    found = Object(JSON.parse(saved ?? '{}'))
  } catch {
    // Not readable, so start again from the defaults.
  }
  const entries = Object.entries(rules).map(([key, { start, valid }]) => [key, valid(found[key]) ? found[key] : start])
  return Object.fromEntries(entries) as Settings
}

function load(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null // Storage can be switched off in the browser.
  }
}

export const settings: Settings = $state(readSettings(load()))

export function change<K extends keyof Settings>(key: K, value: Settings[K]): void {
  settings[key] = value
  try {
    localStorage.setItem(KEY, JSON.stringify(settings))
  } catch {
    // The choice still holds until the page is closed.
  }
}
