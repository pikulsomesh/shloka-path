import { beforeEach, expect, it, vi } from 'vitest'
import { carry } from '../../../app/carry/carry'
import { readBrowser } from '../../../app/carry/browser'
import { emptyProgress, importProgress, mergeProgress, type SavedProgress } from '../../../app/progress/format'
import { withoutRemoved } from '../../../app/carry/reconcile'
import type { PlayList } from '../../../app/player/lists'
import { loadPreferences, savePreferences } from '../../../app/player/preferences'

/** One browser, with its storage and its saved progress. */
class Device {
  storage = new Map<string, string>()
  saved: SavedProgress = emptyProgress()
  read = async () => this.saved
  setSetting = async (key: string, value: string | number | boolean | null) => {
    this.saved = mergeProgress(this.saved, { ...emptyProgress(), settings: { [key]: { value, at: ++clock } } })
  }
  keep = async (name: string, value: string | null, after = 0) => {
    const event = { id: `e${++clock}`, at: Math.max(clock, after + 1), day: '2026-12-22', kind: 'keep', name, value }
    this.saved = mergeProgress(this.saved, { ...emptyProgress(), events: [event] })
  }
  /** Does something in this browser, then brings its saved progress up to date. */
  async use(work: () => void = () => {}, everything = true) {
    use(this)
    work()
    await carry(this, everything)
  }
  favourites = () => Object.entries(this.kept()).filter(([, { favourite }]) => favourite).map(([id]) => id).sort()
  kept = () => JSON.parse(this.storage.get('shloka-path-saved') ?? '{}') as Record<string, { at: number; favourite?: boolean; note?: string }>
}

let clock = 0
let phone: Device
let mac: Device

function use({ storage }: Device) {
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
  })
}

async function sync() {
  phone.saved = mac.saved = mergeProgress(phone.saved, mac.saved)
  await phone.use()
  await mac.use()
  phone.saved = mac.saved = mergeProgress(phone.saved, mac.saved)
}

const keepVerses = (kept: object) => () => localStorage.setItem('shloka-path-saved', JSON.stringify(kept))
const list = (id: string, name: string): PlayList => ({ id, name, parts: [{ from: 'a', to: 'b' }], how: { speed: 0.75, repeats: 3, pause: 'half', loop: false } })
const setLists = (...lists: PlayList[]) => () => savePreferences({ ...loadPreferences(), lists })
const lists = (device: Device) => { use(device); return loadPreferences().lists }

beforeEach(() => {
  clock = 0
  phone = new Device()
  mac = new Device()
  vi.stubGlobal('dispatchEvent', () => true)
  vi.stubGlobal('StorageEvent', Event)
})

it('combines the favourites of two devices, and a removal reaches both', async () => {
  await phone.use(keepVerses({ v1: { at: 1, favourite: true } }))
  await mac.use(keepVerses({ v2: { at: 2, favourite: true } }))
  await sync()
  expect(phone.favourites()).toEqual(['v1', 'v2'])
  expect(mac.favourites()).toEqual(['v1', 'v2'])
  await mac.use(keepVerses({ v2: { at: 2, favourite: true } }))
  await sync()
  expect(phone.favourites()).toEqual(['v2'])
  expect(phone.saved).toEqual(mac.saved)
})

it('never puts a note in the saved progress, and keeps it when the favourite is removed elsewhere', async () => {
  await phone.use(keepVerses({ v1: { at: 1, favourite: true, note: 'private words' }, v2: { at: 1, note: 'only a note' } }))
  await sync()
  expect(JSON.stringify(phone.saved)).not.toMatch(/private words|only a note|v2/)
  expect(mac.kept()).toEqual({ v1: { at: 1, favourite: true } })
  await mac.use(keepVerses({}))
  await sync()
  expect(phone.kept()).toMatchObject({ v1: { favourite: false, note: 'private words' }, v2: { note: 'only a note' } })
})

it('carries playlists, with their changes and deletions, and leaves playback choices alone', async () => {
  await mac.use(() => savePreferences({ ...loadPreferences(), speed: 0.6 }))
  await phone.use(setLists(list('own-1', 'Morning'), list('own-2', 'Evening')))
  await sync()
  expect(lists(mac)).toEqual([list('own-1', 'Morning'), list('own-2', 'Evening')])
  expect(loadPreferences().speed).toBe(0.6)
  await mac.use(setLists(list('own-1', 'Dawn')))
  await sync()
  expect(lists(phone)).toEqual([list('own-1', 'Dawn')])
  expect(loadPreferences().speed).toBe(1)
})

it('carries places and Ekadashi choices, and settles', async () => {
  await phone.use(() => {
    localStorage.setItem('shloka-path-reading-place', '{"id":"vsn-names-42","top":300}')
    localStorage.setItem('shloka-path-ekadashi-place', 'vsn-names-9')
    localStorage.setItem('shloka-path-ekadashi-view', 'printed')
    localStorage.setItem('shloka-path-ekadashi-keeps', 'vaishnava')
    savePreferences({ ...loadPreferences(), places: { vsn: 'vsn-names-5', gita: 'g1' } })
  })
  await sync()
  use(mac)
  expect(Object.fromEntries(readBrowser())).toEqual({
    readingPlace: 'vsn-names-42', ekadashiPlace: 'vsn-names-9', ekadashiView: 'printed', ekadashiKeeps: 'vaishnava',
    'listening/vsn': 'vsn-names-5', 'listening/gita': 'g1',
  })
  const before = structuredClone(mac.saved)
  await sync()
  expect(mac.saved).toEqual(before)
})

it('combines finished lessons', async () => {
  await phone.use(() => localStorage.setItem('shloka-path-sounds', '["vowels"]'))
  await mac.use(() => localStorage.setItem('shloka-path-sounds', '["rhythm"]'))
  await sync()
  expect(JSON.parse(phone.storage.get('shloka-path-sounds')!).sort()).toEqual(['rhythm', 'vowels'])
  expect(JSON.parse(mac.storage.get('shloka-path-sounds')!).sort()).toEqual(['rhythm', 'vowels'])
})

const setPlaces = (places: Record<string, string>) => () => savePreferences({ ...loadPreferences(), places })
const places = (device: Device) => { use(device); return loadPreferences().places }

it('keeps the listening place in each text when two devices sync for the first time', async () => {
  await phone.use(setPlaces({ vsn: 'vsn-names-5' }))
  await mac.use(setPlaces({ gita: 'g1' }))
  await sync()
  await sync()
  expect(places(phone)).toEqual({ vsn: 'vsn-names-5', gita: 'g1' })
  expect(places(mac)).toEqual({ vsn: 'vsn-names-5', gita: 'g1' })
  const before = structuredClone(mac.saved)
  await sync()
  expect(mac.saved).toEqual(before)
})

it('keeps both listening places when each device moved on in a different text, and forgets a finished one', async () => {
  await phone.use(setPlaces({ vsn: 'vsn-names-5', gita: 'g1', lalita: 'l1' }))
  await sync()
  await phone.use(setPlaces({ vsn: 'vsn-names-9', gita: 'g1' }))
  await mac.use(setPlaces({ vsn: 'vsn-names-5', gita: 'g7', lalita: 'l1' }))
  await sync()
  await sync()
  expect(places(phone)).toEqual({ vsn: 'vsn-names-9', gita: 'g7' })
  expect(places(mac)).toEqual({ vsn: 'vsn-names-9', gita: 'g7' })
})

it('brings back a playlist from a file after it was deleted', async () => {
  await phone.use(setLists(list('own-1', 'Morning')))
  const file = withoutRemoved(phone.saved)
  await phone.use(setLists())
  expect(lists(phone)).toEqual([])
  phone.saved = importProgress(phone.saved, file)
  const once = phone.saved
  expect(importProgress(once, file)).toEqual(once)
  await phone.use()
  expect(lists(phone)).toEqual([list('own-1', 'Morning')])
  await phone.use(setLists())
  phone.saved = importProgress(phone.saved, file)
  await phone.use()
  expect(lists(phone)).toEqual([list('own-1', 'Morning')])
})

it('leaves a playlist that changed since the file was made', async () => {
  await phone.use(setLists(list('own-1', 'Morning')))
  const file = withoutRemoved(phone.saved)
  await phone.use(setLists(list('own-1', 'Dawn')))
  phone.saved = importProgress(phone.saved, file)
  await phone.use()
  expect(lists(phone)).toEqual([list('own-1', 'Dawn')])
})

it('sends a moving place only now and then', async () => {
  await phone.use(() => localStorage.setItem('shloka-path-reading-place', '{"id":"v3","top":0}'), false)
  expect(phone.saved.settings).toEqual({})
  await phone.use()
  expect(phone.saved.settings.readingPlace?.value).toBe('v3')
})

it('removes everything here after it was deleted on another device', async () => {
  await phone.use(keepVerses({ v1: { at: 1, favourite: true } }))
  await sync()
  mac.saved = { ...emptyProgress(), clearedAt: ++clock }
  await sync()
  expect(phone.favourites()).toEqual([])
  expect(phone.saved.events).toEqual([])
})

it('skips what it cannot read without sending anything back', async () => {
  await phone.keep('list/own-1', 'not JSON')
  await phone.keep('theme/x', 'from a newer version')
  await phone.keep('favourite/v1', 'soon')
  const before = structuredClone(phone.saved)
  await phone.use()
  await phone.use()
  expect(phone.saved).toEqual(before)
  expect(lists(phone)).toEqual([])
})
