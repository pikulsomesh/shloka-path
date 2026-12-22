import { beforeEach, expect, it, vi } from 'vitest'
import { emptyProgress, type SavedEvent, type SavedProgress } from '../../../app/progress/format'
import { DAY, Device, event, FakeCloud, START } from './fakes'

type User = { uid: string; email: string } | null

/** Stands in for Google. All tabs of the browser share it. */
class FakeFirebase {
  watchers: ((user: User) => void)[] = []
  user: User = null
  /** The account that is chosen in Google's window. */
  next = 'A'
  clouds: Record<string, FakeCloud> = {}
  cloud = (uid: string) => (this.clouds[uid] ??= new FakeCloud())
  set = (user: User) => { this.user = user; for (const tell of this.watchers) tell(user) }
  api = {
    watchUser: (tell: (user: User) => void) => { this.watchers.push(tell); queueMicrotask(() => tell(this.user)) },
    signIn: async () => { this.set({ uid: this.next, email: `${this.next}@example.com` }); return this.user },
    leave: async () => this.set(null),
    confirmUser: async () => {},
    deleteSignIn: async () => this.set(null),
    openCloud: this.cloud,
  }
}

/** The progress saved in the browser, which all its tabs share. */
class Browser extends Device {
  callbacks: (() => void)[] = []
  subscribe = (callback: () => void) => { this.callbacks.push(callback) }
  change(work: () => void) { work(); for (const tell of this.callbacks) tell() }
}

const now = vi.hoisted(() => ({ progress: {} as object, firebase: {} as Record<string, (...args: unknown[]) => unknown> }))
vi.mock('../../../app/progress/progress.svelte', () => ({ get progress() { return now.progress } }))
vi.mock('../../../app/sync/firebase', () =>
  Object.fromEntries(['watchUser', 'signIn', 'leave', 'confirmUser', 'deleteSignIn', 'openCloud'].map((name) =>
    [name, (...args: unknown[]) => now.firebase[name]!(...args)])))

const carried = vi.hoisted(() => ({ now: async () => {} }))
vi.mock('../../../app/carry/carry', () => ({ carryNow: () => carried.now() }))

const KEY = 'shloka-path-sync'
let saved: Map<string, string>
let firebase: FakeFirebase
let browser: Browser

const wait = (time = 5_000) => vi.advanceTimersByTimeAsync(time)

function start(...events: SavedEvent[]) {
  browser = new Browser(...events)
  now.progress = { open: async () => {}, store: browser, get saved() { return browser.saved } }
}

/** Opens the app in a tab, or reloads it. */
async function open() {
  vi.resetModules()
  const { syncing } = await import('../../../app/sync/sync.svelte')
  syncing.start()
  await wait()
  return syncing
}

async function signedIn() {
  const tab = await open()
  await tab.prepare()
  await wait()
  await tab.signIn()
  await wait()
  expect(tab.state).toBe('on')
  return tab
}

beforeEach(() => {
  vi.useFakeTimers()
  saved = new Map()
  firebase = new FakeFirebase()
  now.firebase = firebase.api as unknown as typeof now.firebase
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  })
  vi.stubGlobal('addEventListener', () => {})
  vi.stubGlobal('document', { addEventListener() {}, visibilityState: 'visible' })
  vi.stubGlobal('navigator', { onLine: true })
})

it('goes on after a reload, and sends new practice by itself', async () => {
  start(event('a'))
  await signedIn()
  const tab = await open()
  expect([tab.state, tab.email]).toEqual(['on', 'A@example.com'])
  browser.change(() => browser.add(event('b')))
  await wait()
  expect(firebase.cloud('A').ids()).toEqual(['a', 'b'])
})

it('asks before giving a second account what a failed first sync left here', async () => {
  start(event('mine'))
  const others = new Device(event('from-A'))
  await others.join(firebase.cloud('A'))
  firebase.cloud('A').changeDay = async () => { throw Object.assign(new Error(), { code: 'unavailable' }) }
  const tab = await open()
  await tab.prepare()
  await wait()
  await tab.signIn()
  expect(tab.state).toBe('ready')
  expect(tab.message).toContain('Sync could not start')
  firebase.next = 'B'
  await tab.signIn()
  await wait()
  expect(tab.state).toBe('other-account')
  expect(firebase.cloud('B').ids()).toEqual([])
})

it('adds everything here to a second account once the learner agrees', async () => {
  start(event('old'))
  const others = new Device()
  await others.join(firebase.cloud('B'))
  others.clear(START + 5 * DAY)
  await others.sync(firebase.cloud('B'))
  const tab = await signedIn()
  await tab.signOut()
  firebase.next = 'B'
  await tab.signIn()
  expect(tab.state).toBe('other-account')
  await tab.combine()
  await wait()
  expect(firebase.cloud('B').ids()).toEqual(['old'])
})

it('deletes everywhere when data is deleted offline just before signing out', async () => {
  start(event('a'))
  const tab = await signedIn()
  const cloud = firebase.cloud('A')
  const { changeAccount } = cloud
  cloud.changeAccount = async () => { throw new Error('offline') }
  browser.change(() => browser.clear(START + 9 * DAY))
  await tab.signOut()
  cloud.changeAccount = changeAccount
  await tab.signIn()
  await wait()
  expect([tab.state, browser.ids(), cloud.ids()]).toEqual(['on', [], []])
})

it('sends a deletion before signing out when there is a connection', async () => {
  start(event('a'))
  const tab = await signedIn()
  browser.change(() => browser.clear(START + 9 * DAY))
  await tab.signOut()
  expect([tab.state, firebase.cloud('A').ids()]).toEqual(['ready', []])
})

it('sends the last place before signing out', async () => {
  start(event('a'))
  const tab = await signedIn()
  carried.now = async () => browser.change(() => browser.add(event('last place', START + DAY)))
  await tab.signOut()
  carried.now = async () => {}
  expect(firebase.cloud('A').ids()).toEqual(['a', 'last place'])
})

it.each(['records', 'sign-in'])('finishes deleting an account after the %s could not be deleted', async (part) => {
  start(event('a'))
  const tab = await signedIn()
  const cloud = firebase.cloud('A')
  const { deleteEverything } = cloud
  const { deleteSignIn } = firebase.api
  if (part === 'records') cloud.deleteEverything = async () => { cloud.account = undefined; throw new Error('offline') }
  else firebase.api.deleteSignIn = async () => { throw new Error('offline') }
  await tab.deleteAccount()
  expect([tab.state, tab.busy]).toEqual(['deleting', false])

  cloud.deleteEverything = deleteEverything
  firebase.api.deleteSignIn = deleteSignIn
  const again = await open()
  expect(again.state).toBe('deleting')
  await again.deleteAccount()
  expect([again.state, cloud.account, cloud.ids(), firebase.user]).toEqual(['ready', undefined, [], null])
  expect(again.message).toContain('were deleted')
  expect(browser.ids()).toEqual(['a'])
})

it('keeps accounts apart when another tab changes account', async () => {
  start(event('from-A'))
  const tab = await signedIn()
  const other: SavedProgress = { ...emptyProgress(), events: [event('from-B', START + DAY)] }
  browser.saved = other
  const theirs = JSON.stringify({ uid: 'B', signedIn: true, joined: true })
  saved.set(KEY, theirs)
  tab.syncNow()
  await wait()
  expect(tab.state).toBe('ready')
  expect(firebase.cloud('A').ids()).toEqual(['from-A'])
  expect(browser.saved).toEqual(other)
  expect(saved.get(KEY)).toBe(theirs)
})

it('stops when it is told that another tab changed account', async () => {
  start(event('from-A'))
  const tab = await signedIn()
  firebase.set({ uid: 'B', email: 'B@example.com' })
  expect([tab.state, tab.email]).toEqual(['ready', ''])
})

it('sends practice from while the first sync was running', async () => {
  start(event('a'))
  const cloud = firebase.cloud('A')
  cloud.interrupt = () => browser.change(() => browser.add(event('during', START + DAY)))
  await signedIn()
  expect(cloud.ids()).toEqual(['a', 'during'])
})

it('asks for a second tap when the browser blocks the window that follows loading', async () => {
  start()
  vi.resetModules()
  const { syncing } = await import('../../../app/sync/sync.svelte')
  const signIn = firebase.api.signIn
  let blocked = true
  firebase.api.signIn = async () => {
    if (blocked) throw Object.assign(new Error(), { code: 'auth/popup-blocked' })
    return signIn()
  }
  void syncing.connect()
  await wait()
  expect(syncing.state).toBe('ready')
  expect(syncing.message).toContain('once more')
  blocked = false
  void syncing.connect()
  await wait()
  expect(syncing.state).toBe('on')
  expect(syncing.signedIn).toBe(true)
})

it('shows someone as signed in while it is still finding out', async () => {
  await signedIn()
  vi.resetModules()
  const { syncing } = await import('../../../app/sync/sync.svelte')
  expect(syncing.state).toBe('off')
  expect(syncing.signedIn).toBe(true)
})
