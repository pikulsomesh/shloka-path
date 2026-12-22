import { carryNow } from '../carry/carry'
import { FormatError } from '../progress/format'
import { progress } from '../progress/progress.svelte'
import { syncEnabled } from './config'
import { AccountGone, join, newMemory, NewerVersion, sameProgress, sync, type Memory, type Store } from './engine'
import type * as Firebase from './firebase'
import { t } from '../lib/labels'

/** About this device only. `uid` stays after signing out, to notice a different account next time. */
interface Remembered {
  uid: string
  signedIn: boolean
  /** Everything on this device has been combined with that account at least once. */
  joined: boolean
  clearToSend?: number
  /** The learner asked for the account to be deleted, and that has not finished. */
  deleting?: boolean
  memory?: Memory
  syncedAt?: number
}

const KEY = 'shloka-path-sync'
const SOON = 2_000
const RETRY = 60_000
const REGULARLY = 5 * 60_000
/** Someone who comes back to a page after this long may have used another device in between. */
const AWAY = 30_000

function remembered(): Remembered | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Remembered | null
    return saved ?? undefined
  } catch {
    return undefined
  }
}

function remember(value: Remembered): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(value))
  } catch {
    // Everything is compared again next time, which is slower but gives the same result.
  }
}

const codeOf = (error: unknown) => (error as { code?: string } | null)?.code ?? ''

function explain(error: unknown): string {
  if (error instanceof NewerVersion) return t('Your synced progress was saved by a newer version of the app. Reload the app to go on syncing.')
  if (error instanceof FormatError) return t('Your synced progress could not be read, so nothing was changed on this device.')
  if (error instanceof JoinFailed) return t('Sync could not start. Your progress is saved on this device. Check the connection, then sign in again.')
  const code = codeOf(error)
  if (code === 'permission-denied') return t('Your account refused the change. Check that the date and time on this device are right. The app will try again.')
  if (!navigator.onLine || code.includes('network') || code === 'unavailable') return t('No connection. Your progress is saved on this device and will sync later.')
  if (code === 'auth/popup-blocked') return t('The browser blocked Google’s window. Allow pop-ups for this site, then try again.')
  if (code === 'resource-exhausted') return t('Syncing has reached its free limit for today. Your progress is saved on this device and will sync later.')
  return t('Syncing did not work this time. Your progress is saved on this device, and the app will try again.')
}

/** Before anyone is signed in, nothing is synced or tried again later. */
function explainSignIn(error: unknown): string {
  if (codeOf(error) === 'auth/popup-blocked') return explain(error)
  return t('Signing in did not work. Your progress is saved on this device. Check the connection, and any blocker of ads or trackers, then try again.')
}

/** Signing in worked, but the first sync did not. */
class JoinFailed extends Error {}
/** Another tab signed out or changed account while this one was syncing. */
class Switched extends Error {}

const signedOut = () => t('You were signed out. Your progress is still on this device.')

const cancelled = (error: unknown) =>
  ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'].includes(codeOf(error))

class Sync {
  /** "off" has not contacted Google. "ready" is waiting for the learner to sign in. */
  state = $state<'off' | 'loading' | 'ready' | 'other-account' | 'on' | 'deleting'>('off')
  busy = $state(false)
  email = $state('')
  syncedAt = $state(0)
  message = $state('')

  /** Signed in, or signed in last time and still finding out. */
  get signedIn(): boolean {
    return this.state === 'on' || this.state === 'deleting' || (this.#expected && (this.state === 'off' || this.state === 'loading'))
  }

  readonly #expected = remembered()?.signedIn ?? false
  #firebase: typeof Firebase | undefined
  #user: Firebase.User | undefined
  #running: Promise<void> | undefined
  #again = false
  #timer: ReturnType<typeof setTimeout> | undefined
  #lastSaved: typeof progress.saved | undefined

  /** Carries on for a learner who signed in earlier. Nobody else's device contacts Google. */
  start(): void {
    if (syncEnabled && remembered()?.signedIn) void this.prepare()
  }

  /**
   * One tap to Google's window. The sign-in code is loaded first, and a browser that no longer counts the window as
   * coming from the tap refuses it. The learner then taps once more, with everything ready.
   */
  async connect(): Promise<void> {
    if (this.#canSignIn()) return this.signIn()
    await this.prepare()
    if (this.#canSignIn()) await this.signIn(t('Tap “Sign in with Google” once more to open Google’s window.'))
  }

  #canSignIn = () => this.state === 'ready'

  /** Loads the sign-in code, and finds out who signed in earlier. */
  async prepare(): Promise<void> {
    if (this.state !== 'off') return
    this.state = 'loading'
    this.message = ''
    try {
      await progress.open()
      if (!progress.store) throw new Error(t('This browser does not save progress.'))
      const firebase = await import('./firebase')
      this.#firebase = firebase
      progress.store.subscribe(() => void this.#localChange())
      addEventListener('online', () => this.#soon(0))
      document.addEventListener('visibilitychange', () => this.#soon(0))
      this.#watchReturn()
      setInterval(() => { if (document.visibilityState === 'visible') this.#soon(0) }, REGULARLY)
      await new Promise<void>((known) => firebase.watchUser((user) => {
        this.#restore(user)
        known()
      }))
    } catch {
      this.state = 'off'
      this.message = progress.store
        ? t('Sync could not be loaded. Check the connection, then try again.')
        : t('This browser is not letting the app save, so there is nothing to sync.')
      if (remembered()?.signedIn) addEventListener('online', () => void this.prepare(), { once: true })
    }
  }

  /** The sign-in saved in this browser, or its end, including when it changed in another tab. */
  #restore(user: Firebase.User | null) {
    if (this.#user && user?.uid !== this.#user.uid && (this.state === 'on' || this.state === 'deleting')) {
      return this.#stop(signedOut())
    }
    if (this.state !== 'loading') return
    const before = remembered()
    if (user && before?.signedIn && before.uid === user.uid) {
      this.#user = user
      this.email = user.email ?? ''
      this.syncedAt = before.syncedAt ?? 0
      this.state = before.deleting ? 'deleting' : 'on'
      this.#soon(0)
    } else {
      this.state = 'ready'
      if (before?.signedIn) this.message = signedOut()
    }
  }

  /** Google's window can be opened again at any time, because some phones never report that it was closed. */
  async signIn(blocked?: string): Promise<void> {
    this.message = ''
    let user: Firebase.User
    try {
      user = await this.#firebase!.signIn()
    } catch (error) {
      if (blocked && codeOf(error) === 'auth/popup-blocked') this.message = blocked
      else if (!cancelled(error)) this.message = explainSignIn(error)
      return
    }
    await this.#attempt(async () => {
      this.#user = user
      this.email = user.email ?? ''
      const before = remembered()
      const { events, settings } = await progress.store!.read()
      if (before?.uid === user.uid && before.deleting) this.state = 'deleting'
      else if (before && before.uid !== user.uid && (events.length || Object.keys(settings).length)) this.state = 'other-account'
      else await this.#join()
    })
  }

  /** The learner agreed to add what is on this device to a different account. */
  combine = () => this.#attempt(() => this.#join())

  async #join() {
    const user = this.#user!
    const before = remembered()
    const known = before?.uid === user.uid ? before : undefined
    const history = { joined: known?.joined ?? false, clearToSend: known?.clearToSend ?? 0 }
    // From here on this device may hold some of this account's progress, even if the connection drops.
    remember({ uid: user.uid, signedIn: false, ...history })
    try {
      const memory = await join(progress.store!, this.#firebase!.openCloud(user.uid), history)
      this.state = 'on'
      await this.#finished(user.uid, memory)
      // Sends anything that was practised while the first sync ran.
      this.#soon(SOON)
    } catch (error) {
      this.state = 'ready'
      throw error instanceof FormatError || error instanceof NewerVersion ? error : new JoinFailed()
    }
  }

  async signOut(): Promise<void> {
    await this.#attempt(async () => {
      clearTimeout(this.#timer)
      // Sends the last changes if that is quick. Otherwise they stay here for the next time.
      if (this.state === 'on') await Promise.race([this.#sendLast(), new Promise((done) => setTimeout(done, 5_000))])
      this.#stop('')
      await this.#firebase!.leave()
    })
  }

  /** A place that has only just moved is not in the saved progress yet, and a sync that is already running may have missed it. */
  async #sendLast() {
    await carryNow()
    await this.#running
    await this.#run()
  }

  async deleteAccount(): Promise<void> {
    const user = this.#user!
    this.message = ''
    try {
      await this.#firebase!.confirmUser(user)
    } catch (error) {
      if (!cancelled(error)) this.message = explain(error)
      return
    }
    await this.#attempt(async () => {
      clearTimeout(this.#timer)
      this.state = 'deleting'
      await this.#running
      remember({ uid: user.uid, signedIn: true, joined: false, deleting: true })
      await this.#firebase!.openCloud(user.uid).deleteEverything()
      await this.#firebase!.deleteSignIn(user)
      remember({ uid: user.uid, signedIn: false, joined: false })
      this.#stop(t('Your account and your synced progress were deleted. Your progress is still on this device.'))
    }, t('Your account is not fully deleted yet. Check the connection, then try again.'))
  }

  syncNow = async () => {
    await carryNow()
    // Said at once: a sync that was under way when the connection broke can take a while to fail.
    if (this.state === 'on' && navigator.onLine === false) this.message = explain(undefined)
    this.#soon(0)
  }

  /** On a computer the page can stay in view while the learner is on their phone, so coming back shows only as a touch. */
  #watchReturn() {
    let last = Date.now()
    const active = () => {
      const now = Date.now()
      if (now - last > AWAY) this.#soon(0)
      last = now
    }
    for (const type of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'focus']) addEventListener(type, active, { passive: true })
  }

  #stop(message: string) {
    clearTimeout(this.#timer)
    const before = remembered()
    // Another tab may have signed in to a different account since.
    if (before?.signedIn && before.uid === this.#user?.uid) {
      const { clearedAt } = progress.saved
      const unsent = this.state === 'on' && clearedAt > (before.memory?.clearedAt ?? 0)
      const { uid, joined, deleting } = before
      remember({ uid, joined, signedIn: false, ...(deleting && { deleting }), ...(unsent && { clearToSend: clearedAt }) })
    }
    this.#user = undefined
    this.email = ''
    this.message = message
    this.state = 'ready'
  }

  async #attempt(work: () => Promise<void>, failed?: string) {
    if (this.busy) return
    this.busy = true
    this.message = ''
    try {
      await work()
    } catch (error) {
      if (!cancelled(error)) this.message = failed ?? explain(error)
    } finally {
      this.busy = false
    }
  }

  async #localChange() {
    if (this.state !== 'on') return
    const saved = await progress.store!.read()
    if (!this.#lastSaved || !sameProgress(saved, this.#lastSaved)) this.#soon(this.#wait)
  }

  /** A page that is out of sight may be stopped at any moment. */
  get #wait() {
    return document.visibilityState === 'hidden' ? 0 : SOON
  }

  #soon(wait: number) {
    if (this.state !== 'on') return
    clearTimeout(this.#timer)
    this.#timer = setTimeout(() => void this.#run(), wait)
  }

  /** One sync at a time in this tab. Two tabs may overlap, which is safe. */
  #run(): Promise<void> {
    if (this.#running) {
      this.#again = true
      return this.#running
    }
    return (this.#running = this.#syncOnce().finally(() => {
      this.#running = undefined
      if (this.#again) this.#soon(this.#wait)
      this.#again = false
    }))
  }

  async #syncOnce() {
    const user = this.#user
    if (!user || this.state !== 'on') return
    const check = () => {
      const now = remembered()
      if (this.#user !== user || !now?.signedIn || now.uid !== user.uid || now.deleting) throw new Switched()
      return now
    }
    // All tabs share what is saved here, so it is only touched while this account is still the one in use.
    const saved = progress.store!
    const store: Store = {
      read: async () => { check(); return saved.read() },
      merge: async (other) => { check(); return saved.merge(other) },
      update: async (change) => { check(); return saved.update(change) },
    }
    try {
      // Google's code would try again for a long time before it says so.
      if (navigator.onLine === false) throw new Error('No connection.')
      const memory = await sync(store, this.#firebase!.openCloud(user.uid), check().memory ?? newMemory())
      check()
      await this.#finished(user.uid, memory)
    } catch (error) {
      if (this.#user !== user) return
      if (error instanceof Switched) return this.#stop(signedOut())
      if (error instanceof AccountGone) {
        this.#stop(t('This account was deleted. Your progress is still on this device.'))
        await this.#firebase!.leave()
        return
      }
      this.message = explain(error)
      this.#soon(RETRY)
    }
  }

  async #finished(uid: string, memory: Memory) {
    if (this.#user?.uid !== uid) return
    this.#lastSaved = await progress.store!.read()
    this.syncedAt = Date.now()
    this.message = ''
    remember({ uid, signedIn: true, joined: true, memory, syncedAt: this.syncedAt })
  }
}

export const syncing = new Sync()
