import { noteChange } from '../lib/local'
import type { PlayList } from './lists'
import type { PlayerOptions } from './player.svelte'
import type { PauseMode } from './sound'

export type ChoiceKind = 'whole' | 'one' | 'ten' | 'range' | 'list'

export interface Preferences extends PlayerOptions {
  kind: ChoiceKind
  /** Id of the text to play when kind is "whole". */
  text: string
  /** Verse ids, for the other kinds. For one verse they are the same. */
  from: string
  to: string
  /** Where the listener stopped in each text, as text id and verse id. */
  places: Record<string, string>
  /** Id of the list to play when kind is "list". */
  list: string
  /** The listener's own lists. */
  lists: PlayList[]
  /** How "Hear it" plays in lessons, so that practice does not change how a whole text plays. */
  lesson: PlayerOptions
  /** Whether to list the meanings of the verse being heard. */
  meanings: boolean
  /** Whether a drone sounds under the chanting. */
  drone: boolean
  /** Whether the device reads the meaning aloud after each verse. */
  spoken: boolean
}

export const speeds = [0.6, 0.75, 0.9, 1, 1.2]
export const repeatCounts = [1, 2, 3, 5, 11]
export const pauses: { value: PauseMode; label: string }[] = [
  { value: 'none', label: 'No pause' },
  { value: 'half', label: 'After each line' },
  { value: 'shloka', label: 'After each verse' },
]

export const KEY = 'shloka-path.player'
export const plain: PlayerOptions = { speed: 1, repeats: 1, pause: 'none', loop: false }
const defaults: Omit<Preferences, 'meanings'> = { kind: 'whole', text: '', from: '', to: '', places: {}, list: '', lists: [], lesson: plain, drone: false, spoken: false, ...plain }

/** On a tablet or laptop the meanings have a place of their own, so they are shown until someone turns them off. */
const hasRoom = () => typeof matchMedia === 'function' && matchMedia('(min-width: 46rem) and (min-height: 30rem)').matches

/** Minutes. Zero is off. */
export const sleepTimes = [0, 15, 30, 45, 60]

const oneOf = <T>(allowed: readonly T[], value: unknown, fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback

export const placesIn = (value: unknown): Record<string, string> =>
  value && typeof value === 'object'
    ? Object.fromEntries(Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
    : {}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function optionsIn(value: unknown): PlayerOptions {
  const saved = isObject(value) ? value : {}
  return {
    speed: oneOf(speeds, saved.speed, plain.speed),
    repeats: oneOf(repeatCounts, saved.repeats, plain.repeats),
    pause: oneOf([...pauses.map(({ value }) => value), 'ear' as const], saved.pause, plain.pause),
    loop: saved.loop === true,
  }
}

export const listsIn = (value: unknown): PlayList[] =>
  (Array.isArray(value) ? value : []).flatMap((list) => {
    if (!isObject(list) || typeof list.id !== 'string' || typeof list.name !== 'string' || !Array.isArray(list.parts)) return []
    const parts = list.parts.flatMap((part) =>
      isObject(part) && typeof part.from === 'string' && typeof part.to === 'string' ? [{ from: part.from, to: part.to }] : [],
    )
    return [{ id: list.id, name: list.name, parts, how: optionsIn(list.how) }]
  })

/** Reads what was saved, replacing anything an older or newer version wrote that this one does not know. */
export function loadPreferences(storage?: Pick<Storage, 'getItem'>): Preferences {
  let saved: Partial<Record<keyof Preferences, unknown>> = {}
  try {
    saved = JSON.parse((storage ?? localStorage).getItem(KEY) ?? '{}') ?? {}
  } catch {
    // Private windows may refuse storage, and a damaged entry is not worth an error.
  }
  return {
    kind: oneOf(['whole', 'one', 'ten', 'range', 'list'], saved.kind, defaults.kind),
    text: typeof saved.text === 'string' ? saved.text : '',
    from: typeof saved.from === 'string' ? saved.from : '',
    to: typeof saved.to === 'string' ? saved.to : '',
    places: placesIn(saved.places),
    meanings: typeof saved.meanings === 'boolean' ? saved.meanings : hasRoom(),
    drone: saved.drone === true,
    spoken: saved.spoken === true,
    list: typeof saved.list === 'string' ? saved.list : '',
    lists: listsIn(saved.lists),
    lesson: optionsIn(saved.lesson),
    ...optionsIn(saved),
  }
}

export function savePreferences(preferences: Preferences): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(preferences))
    noteChange()
  } catch {
    // The choices still work until the page is closed.
  }
}
