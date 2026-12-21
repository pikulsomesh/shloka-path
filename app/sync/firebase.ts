import { initializeApp } from 'firebase/app'
import {
  browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, deleteUser, GoogleAuthProvider,
  indexedDBLocalPersistence, initializeAuth, onAuthStateChanged, reauthenticateWithPopup, signInWithCredential,
  signInWithPopup, signOut, type User,
} from 'firebase/auth'
import {
  collection, connectFirestoreEmulator, doc, getDocs, getFirestore, query, runTransaction, serverTimestamp, Timestamp,
  where, writeBatch, type DocumentReference, type QueryDocumentSnapshot,
} from 'firebase/firestore/lite'
import { VERSION, type SavedEvent } from '../progress/format'
import type { Cloud, CloudAccount } from './cloud'
import { firebaseConfig, useEmulator } from './config'

/** Everything that talks to Google. It is loaded only for learners who choose to sync. */
const app = initializeApp(useEmulator ? { ...firebaseConfig, projectId: 'demo-shloka-path' } : firebaseConfig)
const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  popupRedirectResolver: browserPopupRedirectResolver,
})
const db = getFirestore(app)
if (useEmulator) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8085)
}

const google = new GoogleAuthProvider()
google.setCustomParameters({ prompt: 'select_account' })

export type { User }

/** Stands in for Google's window in the emulator, which cannot be reached without a connection. */
const testAccount = () => {
  const name = localStorage.getItem('sync-test-account') ?? 'ada'
  return GoogleAuthProvider.credential(JSON.stringify({ sub: name, email: `${name}@example.com`, email_verified: true }))
}

export const watchUser = (callback: (user: User | null) => void) => onAuthStateChanged(auth, callback)

export async function signIn(): Promise<User> {
  const { user } = useEmulator ? await signInWithCredential(auth, testAccount()) : await signInWithPopup(auth, google)
  return user
}

export const leave = () => signOut(auth)

/** Google asks who is there again, so that nobody else can delete the account on a borrowed device. */
export async function confirmUser(user: User): Promise<void> {
  if (!useEmulator) await reauthenticateWithPopup(user, google)
}

export const deleteSignIn = (user: User) => deleteUser(user)

const BATCH = 400

export function openCloud(uid: string): Cloud {
  const account = doc(db, 'users', uid)
  const history = collection(account, 'history')

  // Each event is stored as text, so that events from a newer version pass through unchanged.
  const pack = (events: SavedEvent[]) => Object.fromEntries(events.map((event) => [`k${event.id}`, JSON.stringify(event)]))
  const unpack = (data: Record<string, unknown>) =>
    Object.values(data.attempts as Record<string, string>).map((text) => JSON.parse(text) as SavedEvent)

  const remove = async (refs: DocumentReference[]) => {
    for (let start = 0; start < refs.length; start += BATCH) {
      const batch = writeBatch(db)
      for (const ref of refs.slice(start, start + BATCH)) batch.delete(ref)
      await batch.commit()
    }
  }
  const refs = async () => (await getDocs(history)).docs.map((day: QueryDocumentSnapshot) => day.ref)

  return {
    join: () =>
      runTransaction(db, async (transaction) => {
        if ((await transaction.get(account)).exists()) return
        transaction.set(account, { schema: VERSION, clearedAt: 0, settings: {}, updatedAt: serverTimestamp() })
      }),

    changeAccount: (change) =>
      runTransaction(db, async (transaction) => {
        const saved = await transaction.get(account)
        if (!saved.exists()) return undefined
        const { schema, clearedAt, settings } = saved.data() as CloudAccount
        const before = { schema, clearedAt, settings: rename(settings, (key) => key.slice(1)) }
        const after = change(before)
        if (!sameAccount(before, after)) {
          transaction.set(account, { ...after, settings: rename(after.settings, (key) => `k${key}`), updatedAt: serverTimestamp() })
        }
        return after
      }),

    daysChangedSince: async (time) => {
      const found = await getDocs(time ? query(history, where('updatedAt', '>', Timestamp.fromMillis(time))) : history)
      return found.docs.map((day) => {
        const data = day.data()
        return { day: day.id, events: unpack(data), updatedAt: (data.updatedAt as Timestamp).toMillis() }
      })
    },

    changeDay: (day, change) =>
      runTransaction(db, async (transaction) => {
        const ref = doc(history, day)
        const saved = await transaction.get(ref)
        const events = change(saved.exists() ? unpack(saved.data()) : [])
        if (events.length) transaction.set(ref, { attempts: pack(events), updatedAt: serverTimestamp() })
        else if (saved.exists()) transaction.delete(ref)
        return events
      }),

    deleteEverything: async () => {
      // Without the account record no device can add anything, so nothing is left behind.
      await remove([account])
      await remove(await refs())
    },
  }
}

/** Firestore refuses some names, such as an empty one, so everything is saved with a letter in front. */
const rename = (settings: CloudAccount['settings'], change: (key: string) => string) =>
  Object.fromEntries(Object.entries(settings).map(([key, setting]) => [change(key), setting]))

/** Firestore returns fields in its own order. */
function sameAccount(a: CloudAccount, b: CloudAccount): boolean {
  const flat = ({ schema, clearedAt, settings }: CloudAccount) =>
    JSON.stringify([schema, clearedAt, Object.keys(settings).sort().map((key) => [key, settings[key]!.value, settings[key]!.at])])
  return flat(a) === flat(b)
}
