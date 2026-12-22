import { KEEPS, savedKeeps, saveKeeps } from '../ekadashi-day/keeps'
import { PLACE as EKADASHI_PLACE, savedPlace, savedView, savePlace, saveView, VIEW } from '../ekadashi/saved'
import { ARRIVED } from '../lib/local'
import { KEY as PLAYER, listsIn, loadPreferences, placesIn, savePreferences } from '../player/preferences'
import { KEY as READING_PLACE, keepPlace, lastPlace } from '../reader/place'
import { change, KEY as SAVED, readKept } from '../saved/format'
import type { Entries, Single } from './reconcile'

/** Names are "favourite/<verse id>", "list/<list id>" and "lesson/<lesson id>", and the rest are in `single`. */
const FAVOURITE = 'favourite/'
const LIST = 'list/'
const LESSON = 'lesson/'
/** Finished lessons on sounds and letters. */
const LESSONS = 'shloka-path-sounds'

const sorted = (record: Record<string, string>) => Object.fromEntries(Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1)))

function parsed(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

function readLessons(): string[] {
  const saved = parsed(localStorage.getItem(LESSONS) ?? '[]')
  return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []
}

/** Everything in this browser that follows the learner. Throws if storage is blocked. */
export function readBrowser(): Entries {
  const found = new Map<string, string>()
  // Notes are private, so they are left out.
  for (const [id, { at, favourite }] of Object.entries(readKept(localStorage.getItem(SAVED)))) {
    if (favourite) found.set(FAVOURITE + id, String(at))
  }
  const { lists, places } = loadPreferences()
  for (const { id, ...list } of lists) found.set(LIST + id, JSON.stringify(list))
  for (const id of readLessons()) found.set(LESSON + id, 'finished')
  if (Object.keys(places).length) found.set('listeningPlaces' satisfies Single, JSON.stringify(sorted(places)))
  const choices: Partial<Record<Single, string | null>> = {
    readingPlace: lastPlace()?.id,
    ekadashiPlace: savedPlace(),
    // The usual choice is not saved, so that it never replaces one made on another device.
    ekadashiView: savedView() === 'easy' ? null : savedView(),
    ekadashiKeeps: savedKeeps() === 'both' ? null : savedKeeps(),
  }
  for (const [name, value] of Object.entries(choices)) if (value) found.set(name, value)
  return found
}

/** Writes changes from another device, and tells the pages that are open. Anything this version cannot read is skipped. */
export function writeBrowser(changes: ReadonlyMap<string, string | null>): void {
  const keys = new Set<string>()
  let kept = readKept(localStorage.getItem(SAVED))
  let { lists, places } = loadPreferences()
  let lessons = readLessons()
  for (const [name, value] of changes) {
    if (name.startsWith(FAVOURITE)) {
      const id = name.slice(FAVOURITE.length)
      const at = Number(value)
      if (!id || !Number.isFinite(at)) continue
      kept = change(kept, id, { favourite: value !== null }, at)
      if (value !== null && kept[id]) kept = { ...kept, [id]: { ...kept[id], at } }
      keys.add(SAVED)
    } else if (name.startsWith(LIST)) {
      const id = name.slice(LIST.length)
      const [list] = value === null ? [] : listsIn([{ ...(parsed(value) as object), id }])
      if (value !== null && !list) continue
      // Ids hold the time a list was made, so every device shows them in the same order.
      lists = [...lists.filter((other) => other.id !== id), ...(list ? [list] : [])].sort((a, b) => (a.id < b.id ? -1 : 1))
      keys.add(PLAYER)
    } else if (name.startsWith(LESSON)) {
      const id = name.slice(LESSON.length)
      lessons = [...lessons.filter((other) => other !== id), ...(value === null ? [] : [id])]
      keys.add(LESSONS)
    } else if (name === 'listeningPlaces') {
      places = value === null ? {} : placesIn(parsed(value))
      keys.add(PLAYER)
    } else if (name === 'readingPlace') {
      keepPlace(value)
      keys.add(READING_PLACE)
    } else if (name === 'ekadashiPlace') {
      savePlace(value)
      keys.add(EKADASHI_PLACE)
    } else if (name === 'ekadashiView' && (value === null || value === 'printed')) {
      saveView(value ?? 'easy')
      keys.add(VIEW)
    } else if (name === 'ekadashiKeeps' && (value === null || value === 'smarta' || value === 'vaishnava')) {
      saveKeeps(value ?? 'both')
      keys.add(KEEPS)
    }
  }
  if (keys.has(SAVED)) localStorage.setItem(SAVED, JSON.stringify(kept))
  if (keys.has(PLAYER)) savePreferences({ ...loadPreferences(), lists, places })
  if (keys.has(LESSONS)) localStorage.setItem(LESSONS, JSON.stringify(lessons))
  // Pages already listen for changes from other tabs, which arrive in the same way.
  for (const key of keys) dispatchEvent(new StorageEvent('storage', { key }))
  if (keys.size) dispatchEvent(new CustomEvent(ARRIVED, { detail: [...keys] }))
}
