import type { PlayerOptions } from './player.svelte'
import type { PauseMode } from './sound'

export type ChoiceKind = 'one' | 'ten' | 'range'

export interface Preferences extends PlayerOptions {
  kind: ChoiceKind
  /** Verse ids. For one shloka they are the same. */
  from: string
  to: string
}

export const speeds = [0.6, 0.75, 0.9, 1, 1.2]
export const repeatCounts = [1, 2, 3, 5, 11]
export const pauses: { value: PauseMode; label: string }[] = [
  { value: 'none', label: 'No pause' },
  { value: 'half', label: 'After each line' },
  { value: 'shloka', label: 'After each verse' },
]

const KEY = 'shloka-path.player'
const defaults: Preferences = { kind: 'ten', from: '', to: '', speed: 1, repeats: 1, pause: 'none', loop: false }

const oneOf = <T>(allowed: readonly T[], value: unknown, fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback

/** Reads what was saved, replacing anything an older or newer version wrote that this one does not know. */
export function loadPreferences(storage?: Pick<Storage, 'getItem'>): Preferences {
  let saved: Partial<Record<keyof Preferences, unknown>> = {}
  try {
    saved = JSON.parse((storage ?? localStorage).getItem(KEY) ?? '{}') ?? {}
  } catch {
    // Private windows may refuse storage, and a damaged entry is not worth an error.
  }
  return {
    kind: oneOf(['one', 'ten', 'range'], saved.kind, defaults.kind),
    from: typeof saved.from === 'string' ? saved.from : '',
    to: typeof saved.to === 'string' ? saved.to : '',
    speed: oneOf(speeds, saved.speed, defaults.speed),
    repeats: oneOf(repeatCounts, saved.repeats, defaults.repeats),
    pause: oneOf(pauses.map(({ value }) => value), saved.pause, defaults.pause),
    loop: saved.loop === true,
  }
}

export function savePreferences(preferences: Preferences): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(preferences))
  } catch {
    // The choices still work until the page is closed.
  }
}
