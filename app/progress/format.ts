import { t } from '../lib/labels'

/**
 * What is saved about a learner. It is an append-only history: nothing in it is ever edited, and
 * lessons done, reviews due and streaks are all worked out from it. Two devices can therefore be
 * combined by taking every event from both, in any order and any number of times.
 */
export const FORMAT = 'shloka-path-progress'
export const VERSION = 1

export const steps = ['hear', 'pieces', 'line', 'memory'] as const
export type Step = (typeof steps)[number]

export const ratings = ['easy', 'shaky', 'missed'] as const
export type Rating = (typeof ratings)[number]

/** A calendar day where the learner was, as YYYY-MM-DD. */
export type Day = string

/**
 * One printed word: "<verse id>/<line>/<word>", counting from 0 and splitting the printed line at
 * spaces. Printed words stay put when a word break or an analysis is corrected.
 */
export type WordKey = string

interface EventBase {
  /** Unique, and the only thing used to tell whether two events are the same. */
  id: string
  /** Milliseconds since 1970. */
  at: number
  /** The learner's own calendar day at that moment, so that travel does not break a streak. */
  day: Day
  /** Set just after `clearedAt` when the learner brings the event back from a file they had kept. */
  restored?: number
}

/** One try at one step of a verse. Listening is not rated. */
export interface StepEvent extends EventBase {
  kind: 'step'
  verse: string
  step: Step
  rating?: Rating
  /** Words the learner marked as difficult. They come back for review. */
  words?: WordKey[]
}

/** One try at going on from the end of a verse into the next one. */
export interface JoinEvent extends EventBase {
  kind: 'join'
  /** The verse that ends. */
  after: string
  rating: Rating
}

/** One try at a word that was due for review. */
export interface ReviewEvent extends EventBase {
  kind: 'review'
  word: WordKey
  rating: Rating
}

/** A whole text read from start to finish. */
export interface ReadingEvent extends EventBase {
  kind: 'reading'
  text: string
}

/** One finished round of japa. */
export interface JapaEvent extends EventBase {
  kind: 'japa'
  /** What was repeated: "<verse id>/<name number>", or "<verse id>/line-<n>" counting from 1. */
  item: string
  /** How many times. */
  beads: number
}

/**
 * Something that is kept or no longer kept, such as a favourite or a playlist. The newest event with a name wins.
 * It is not practice, so it is left out of `ProgressEvent`.
 */
export interface KeepEvent extends EventBase {
  kind: 'keep'
  /** Such as "favourite/vsn-names-7". The names are described in `app/carry`. */
  name: string
  /** Nothing when it was taken off or deleted. */
  value: string | null
}

/** One finished round of questions on the letters of a script. */
export interface LettersEvent extends EventBase {
  kind: 'letters'
  script: string
  /** The lesson it finished, or nothing for letters that came back for review. */
  lesson?: string
  right: string[]
  missed: string[]
}

/** A promise to read a text. Only the newest one is being kept, whichever device it was made on. */
export interface VowEvent extends EventBase {
  kind: 'vow'
  text: string
  /** Once through in this many parts, one a day, or this many readings of the whole text. */
  way: 'parts' | 'readings'
  count: number
  /** Why, in the learner's own words. */
  intention?: string
}

/** One part of a vow that has been read. */
export interface PartEvent extends EventBase {
  kind: 'part'
  vow: string
  /** The last verse of the part. The verse is saved, not a number, so that the same part read on two devices counts once. */
  to: string
}

/** One person's part of a reading that a family or a group shared out. */
export interface SharedPartEvent extends EventBase {
  kind: 'shared-part'
  /** The first and the last verse. */
  from: string
  to: string
}

/** The learner stopped a vow before its end. */
export interface VowEndEvent extends EventBase {
  kind: 'vow-end'
  vow: string
}

export type ProgressEvent = StepEvent | JoinEvent | ReviewEvent | ReadingEvent | JapaEvent | LettersEvent | VowEvent | PartEvent | SharedPartEvent | VowEndEvent

/** An event written by a newer version of the app. It is kept and passed on, but not used. */
export interface UnknownEvent extends EventBase {
  kind: string
  [field: string]: unknown
}

export type SavedEvent = ProgressEvent | UnknownEvent

export type SettingValue = string | number | boolean | null

/** The latest change wins when two devices disagree. */
export interface Setting {
  value: SettingValue
  at: number
}

export interface SavedProgress {
  format: typeof FORMAT
  version: typeof VERSION
  /** When the learner last deleted their data, or 0. Anything older stays deleted on every device. */
  clearedAt: number
  events: SavedEvent[]
  settings: Record<string, Setting>
}

export function emptyProgress(): SavedProgress {
  return { format: FORMAT, version: VERSION, clearedAt: 0, events: [], settings: {} }
}

type Fields = Record<string, unknown>

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const isText = (value: unknown): value is string => typeof value === 'string' && value !== ''
const isTexts = (value: unknown): value is string[] => Array.isArray(value) && value.every(isText)
const isTime = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0
const isRating = (value: unknown): value is Rating => ratings.some((name) => name === value)

export function isDay(value: unknown): value is Day {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(`${value}T00:00:00Z`)
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value)
}

function isSavedEvent(event: unknown): event is SavedEvent {
  if (!isObject(event) || !isText(event.id) || !isTime(event.at) || !isDay(event.day) || !isText(event.kind)) return false
  if (event.restored !== undefined && !isTime(event.restored)) return false
  switch (event.kind) {
    case 'step':
      return (
        isText(event.verse) &&
        steps.some((name) => name === event.step) &&
        (event.step === 'hear' ? event.rating === undefined : isRating(event.rating)) &&
        (event.words === undefined || isTexts(event.words))
      )
    case 'join':
      return isText(event.after) && isRating(event.rating)
    case 'review':
      return isText(event.word) && isRating(event.rating)
    case 'reading':
      return isText(event.text)
    case 'japa':
      return isText(event.item) && typeof event.beads === 'number' && Number.isInteger(event.beads) && event.beads > 0
    case 'letters':
      return isText(event.script) && (event.lesson === undefined || isText(event.lesson)) && isTexts(event.right) && isTexts(event.missed)
    case 'vow':
      return (
        isText(event.text) &&
        (event.way === 'parts' || event.way === 'readings') &&
        typeof event.count === 'number' && Number.isInteger(event.count) && event.count > 0 &&
        (event.intention === undefined || isText(event.intention))
      )
    case 'part':
      return isText(event.vow) && isText(event.to)
    case 'shared-part':
      return isText(event.from) && isText(event.to)
    case 'vow-end':
      return isText(event.vow)
    default:
      return true
  }
}

const isSetting = (value: unknown): value is Setting & Fields =>
  isObject(value) &&
  isTime(value.at) &&
  (value.value === null || ['string', 'number', 'boolean'].includes(typeof value.value))

/** Thrown for a file or a record that cannot be read. The message is shown to the learner. */
export class FormatError extends Error {}

/** Checks data from a file or another device. It refuses the whole of it rather than dropping parts silently. */
export function parseProgress(data: unknown): SavedProgress {
  if (!isObject(data) || data.format !== FORMAT) throw new FormatError(t('This is not a Shloka Path progress file.'))
  if (typeof data.version !== 'number' || data.version < 1) throw new FormatError(t('This progress file is damaged.'))
  if (data.version > VERSION) {
    throw new FormatError(t('This progress file was made by a newer version of the app. Reload the app, then try again.'))
  }
  if (!isTime(data.clearedAt) || !Array.isArray(data.events) || !data.events.every(isSavedEvent) || !isObject(data.settings)) {
    throw new FormatError(t('This progress file is damaged.'))
  }
  const settings: [string, Setting][] = Object.entries(data.settings).map(([key, setting]) => {
    if (!isSetting(setting)) throw new FormatError(t('This progress file is damaged.'))
    return [key, { value: setting.value, at: setting.at }]
  })
  return { ...emptyProgress(), clearedAt: data.clearedAt, events: data.events, settings: Object.fromEntries(settings) }
}

const inOrder = (a: SavedEvent, b: SavedEvent) => a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)

const newer = (a: Setting | undefined, b: Setting): Setting =>
  !a || b.at > a.at || (b.at === a.at && JSON.stringify(b.value) > JSON.stringify(a.value)) ? b : a

const lastSaved = (event: SavedEvent) => Math.max(event.at, event.restored ?? 0)

/** Combines two histories. The result is the same whichever comes first. */
export function mergeProgress(a: SavedProgress, b: SavedProgress): SavedProgress {
  const clearedAt = Math.max(a.clearedAt, b.clearedAt)
  const events = new Map<string, SavedEvent>()
  for (const event of [...a.events, ...b.events]) {
    const other = events.get(event.id)
    if (lastSaved(event) > clearedAt && (!other || lastSaved(event) > lastSaved(other))) events.set(event.id, event)
  }
  const settings = new Map<string, Setting>()
  for (const [key, setting] of [...Object.entries(a.settings), ...Object.entries(b.settings)]) {
    if (setting.at > clearedAt) settings.set(key, newer(settings.get(key), setting))
  }
  return {
    ...emptyProgress(),
    clearedAt,
    events: [...events.values()].sort(inOrder),
    settings: Object.fromEntries([...settings].sort(([x], [y]) => (x < y ? -1 : 1))),
  }
}

/**
 * Adds a file the learner chose to import. Importing never deletes anything, and it brings back
 * what the file holds even if the learner has deleted their data since the file was made.
 */
export function importProgress(current: SavedProgress, file: SavedProgress): SavedProgress {
  const time = current.clearedAt + 1
  const events = file.events.map((event) =>
    lastSaved(event) > current.clearedAt ? event : { ...event, restored: time },
  )
  // What was kept in the file and taken off since is kept again. That takes a new event, because the newest one wins.
  const newest = new Map(current.events.filter(isKeepEvent).map((event) => [event.name, event]))
  for (const event of new Map(file.events.filter(isKeepEvent).map((event) => [event.name, event])).values()) {
    const removal = newest.get(event.name)
    if (event.value !== null && removal?.value === null && removal.at >= event.at) {
      events.push({ ...event, id: `${event.id}-${removal.at}`, at: removal.at + 1 })
    }
  }
  const settings = Object.entries(file.settings).map(([key, setting]): [string, Setting] =>
    [key, setting.at > current.clearedAt ? setting : { ...setting, at: time }],
  )
  return mergeProgress(current, { ...file, clearedAt: 0, events, settings: Object.fromEntries(settings) })
}

const isKeepEvent = (event: SavedEvent): event is UnknownEvent & { name: string } => event.kind === 'keep' && isText(event.name)

export function isKnown(event: SavedEvent): event is ProgressEvent {
  return ['step', 'join', 'review', 'reading', 'japa', 'letters', 'vow', 'part', 'shared-part', 'vow-end'].includes(event.kind)
}

/** Whether an event is practice, and not only a plan. */
export const isPractice = (event: SavedEvent): boolean => isKnown(event) && event.kind !== 'vow' && event.kind !== 'vow-end'
