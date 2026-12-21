import { readFileSync } from 'node:fs'
import { assertFails, assertSucceeds, initializeTestEnvironment, type RulesTestEnvironment } from '@firebase/rules-unit-testing'
import {
  collection, collectionGroup, deleteDoc, deleteField, doc, documentId, getDoc, getDocs, query, serverTimestamp, setDoc,
  Timestamp, updateDoc, where, writeBatch,
} from 'firebase/firestore'
import { afterAll, beforeAll, beforeEach, describe, it } from 'vitest'

type Db = ReturnType<ReturnType<RulesTestEnvironment['unauthenticatedContext']>['firestore']>
type Data = Record<string, unknown>

const ACCOUNT = 'users/ada'
const DAY = 'users/ada/history/2026-03-01'
const NEW_DAY = 'users/ada/history/2026-03-02'
const CLEARED = 1000
const MINUTE = 60_000

const account = (change: Data = {}): Data => ({ schema: 1, clearedAt: CLEARED, settings: {}, updatedAt: serverTimestamp(), ...change })
const day = (change: Data = {}): Data => ({ attempts: { 'attempt-1': 'one' }, updatedAt: serverTimestamp(), ...change })
const without = (data: Data, field: string): Data => Object.fromEntries(Object.entries(data).filter(([key]) => key !== field))
const entries = (count: number) => Object.fromEntries(Array.from({ length: count }, (_, i) => [`k${i}`, 'x']))

let env: RulesTestEnvironment
let ada: Db
let bob: Db
let signedOut: Db

/** Change the database with the rules switched off. */
const arrange = (change: (db: Db) => Promise<unknown>) =>
  env.withSecurityRulesDisabled(async (context) => { await change(context.firestore()) })

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-shloka-path',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  })
  ada = env.authenticatedContext('ada').firestore()
  bob = env.authenticatedContext('bob').firestore()
  signedOut = env.unauthenticatedContext().firestore()
})

// Everyone starts with an account, so that a refusal is never only because one is missing.
beforeEach(async () => {
  await env.clearFirestore()
  await arrange(async (db) => {
    await setDoc(doc(db, ACCOUNT), account())
    await setDoc(doc(db, DAY), day())
    await setDoc(doc(db, 'users/bob'), account())
  })
})

afterAll(() => env?.cleanup())

describe('who can use a record', () => {
  const actions: [string, (db: Db) => Promise<unknown>][] = [
    ['read the account', (db) => getDoc(doc(db, ACCOUNT))],
    ['change the account', (db) => setDoc(doc(db, ACCOUNT), account({ settings: { theme: 'dark' } }))],
    ['delete the account', (db) => deleteDoc(doc(db, ACCOUNT))],
    ['read a day', (db) => getDoc(doc(db, DAY))],
    ['list the days', (db) => getDocs(collection(db, 'users/ada/history'))],
    ['add a day', (db) => setDoc(doc(db, NEW_DAY), day())],
    ['change a day', (db) => setDoc(doc(db, DAY), day({ attempts: { 'attempt-2': 'two' } }))],
    ['delete a day', (db) => deleteDoc(doc(db, DAY))],
  ]

  describe.each(actions)('%s', (_, act) => {
    it('works for the owner', () => assertSucceeds(act(ada)))
    it('is refused for someone else', () => assertFails(act(bob)))
    it('is refused when signed out', () => assertFails(act(signedOut)))
  })

  it('lets only the owner create the account', async () => {
    await arrange((db) => deleteDoc(doc(db, ACCOUNT)))
    await assertFails(setDoc(doc(bob, ACCOUNT), account()))
    await assertFails(setDoc(doc(signedOut, ACCOUNT), account()))
    await assertSucceeds(setDoc(doc(ada, ACCOUNT), account()))
  })

  it('lets the owner find out that they have no account yet', async () => {
    await arrange((db) => deleteDoc(doc(db, ACCOUNT)))
    await assertSucceeds(getDoc(doc(ada, ACCOUNT)))
  })
})

describe('what nobody can reach', () => {
  const refused: [string, (db: Db) => Promise<unknown>][] = [
    ['listing all accounts', (db) => getDocs(collection(db, 'users'))],
    ['listing accounts, even only your own', (db) => getDocs(query(collection(db, 'users'), where(documentId(), '==', 'ada')))],
    ['listing the days of everyone', (db) => getDocs(collectionGroup(db, 'history'))],
    ['reading an unknown collection', (db) => getDoc(doc(db, 'other/ada'))],
    ['listing an unknown collection', (db) => getDocs(collection(db, 'other'))],
    ['writing to an unknown collection', (db) => setDoc(doc(db, 'other/ada'), account())],
    ['reading an unknown collection inside the account', (db) => getDoc(doc(db, 'users/ada/other/2026-03-01'))],
    ['writing to an unknown collection inside the account', (db) => setDoc(doc(db, 'users/ada/other/2026-03-01'), day())],
    ['reading below a day', (db) => getDoc(doc(db, `${DAY}/history/2026-03-01`))],
    ['writing below a day', (db) => setDoc(doc(db, `${DAY}/history/2026-03-01`), day())],
  ]

  it.each(refused)('refuses %s', async (_, act) => {
    await assertFails(act(ada))
    await assertFails(act(signedOut))
  })
})

describe('what an account may hold', () => {
  const allowed: [string, () => Data][] = [
    ['100 settings', () => account({ settings: entries(100) })],
    ['a clearing time of now', () => account({ clearedAt: Date.now() })],
    ['a clearing time from a clock that is a little fast', () => account({ clearedAt: Date.now() + 3 * MINUTE })],
    ['a later schema', () => account({ schema: 2 })],
  ]
  const refused: [string, () => Data][] = [
    ...['schema', 'clearedAt', 'settings', 'updatedAt'].map((field): [string, () => Data] =>
      [`no ${field}`, () => without(account(), field)]),
    ['an email address', () => account({ email: 'ada@example.com' })],
    ['a schema that is text', () => account({ schema: '1' })],
    ['a schema that is not whole', () => account({ schema: 1.5 })],
    ['a schema below 1', () => account({ schema: 0 })],
    ['a clearing time that is text', () => account({ clearedAt: '2000' })],
    ['a clearing time that is not whole', () => account({ clearedAt: CLEARED + 0.5 })],
    ['a clearing time that is a timestamp', () => account({ clearedAt: serverTimestamp() })],
    ['a clearing time in the future', () => account({ clearedAt: Date.now() + 10 * MINUTE })],
    ['a clearing time below 0', () => account({ clearedAt: -1 })],
    ['settings that are a list', () => account({ settings: [] })],
    ['settings that are text', () => account({ settings: 'dark' })],
    ['101 settings', () => account({ settings: entries(101) })],
    ['an update time chosen by the device', () => account({ updatedAt: Timestamp.fromMillis(Date.now() - MINUTE) })],
    ['an update time that is a number', () => account({ updatedAt: Date.now() })],
  ]

  // A new account and a changed one have separate rules, so each case runs against both.
  describe.each(['new', 'changed'])('%s', (kind) => {
    beforeEach(async () => { if (kind === 'new') await arrange((db) => deleteDoc(doc(db, ACCOUNT))) })
    it.each(allowed)('allows %s', (_, data) => assertSucceeds(setDoc(doc(ada, ACCOUNT), data())))
    it.each(refused)('refuses %s', (_, data) => assertFails(setDoc(doc(ada, ACCOUNT), data())))
  })

  it('lets the clearing time stay or go forward, never back', async () => {
    await assertFails(setDoc(doc(ada, ACCOUNT), account({ clearedAt: CLEARED - 1 })))
    await assertSucceeds(setDoc(doc(ada, ACCOUNT), account({ clearedAt: CLEARED })))
    await assertSucceeds(setDoc(doc(ada, ACCOUNT), account({ clearedAt: CLEARED + 1 })))
    await assertFails(setDoc(doc(ada, ACCOUNT), account({ clearedAt: CLEARED })))
  })

  it('checks the whole account when only part of it is written', async () => {
    await assertSucceeds(setDoc(doc(ada, ACCOUNT), { settings: { theme: 'dark' }, updatedAt: serverTimestamp() }, { merge: true }))
    await assertFails(setDoc(doc(ada, ACCOUNT), { settings: { theme: 'light' } }, { merge: true }))
    await assertFails(setDoc(doc(ada, ACCOUNT), { email: 'ada@example.com', updatedAt: serverTimestamp() }, { merge: true }))
    await assertFails(updateDoc(doc(ada, ACCOUNT), { settings: deleteField(), updatedAt: serverTimestamp() }))
  })
})

describe('what a day may hold', () => {
  const allowed: [string, () => Data][] = [
    ['no attempts', () => day({ attempts: {} })],
    ['5000 attempts', () => day({ attempts: entries(5000) })],
  ]
  const refused: [string, () => Data][] = [
    ['no attempts field', () => without(day(), 'attempts')],
    ['no updatedAt', () => without(day(), 'updatedAt')],
    ['an extra field', () => day({ email: 'ada@example.com' })],
    ['attempts that are a list', () => day({ attempts: ['one'] })],
    ['attempts that are text', () => day({ attempts: 'one' })],
    ['5001 attempts', () => day({ attempts: entries(5001) })],
    ['an update time chosen by the device', () => day({ updatedAt: Timestamp.fromMillis(Date.now() - MINUTE) })],
    ['an update time that is a number', () => day({ updatedAt: Date.now() })],
  ]

  describe.each([['new', NEW_DAY], ['changed', DAY]])('%s', (_, path) => {
    it.each(allowed)('allows %s', (_, data) => assertSucceeds(setDoc(doc(ada, path), data())))
    it.each(refused)('refuses %s', (_, data) => assertFails(setDoc(doc(ada, path), data())))
  })

  it.each(['today', '2026-3-1', '20260301', '2026-03-011', 'x2026-03-01', '2026-03-01x', '2026-03-0a'])(
    'refuses a day called %s', async (id) => {
      const path = `users/ada/history/${id}`
      await assertFails(setDoc(doc(ada, path), day()))
      await arrange((db) => setDoc(doc(db, path), day()))
      await assertFails(setDoc(doc(ada, path), day()))
    })
})

describe('adding attempts to a day', () => {
  const add = (path: string, id: string, change: Data = { updatedAt: serverTimestamp() }) =>
    setDoc(doc(ada, path), { attempts: { [id]: 'two' }, ...change }, { merge: true })

  it('works on a new day and on one that has attempts', async () => {
    await assertSucceeds(add(NEW_DAY, 'attempt-2'))
    await assertSucceeds(add(DAY, 'attempt-2'))
  })

  it('needs a fresh update time', () => assertFails(add(DAY, 'attempt-2', {})))

  it('counts the attempts that are already there', async () => {
    await arrange((db) => setDoc(doc(db, DAY), day({ attempts: entries(5000) })))
    await assertSucceeds(add(DAY, 'k1'))
    await assertFails(add(DAY, 'one-more'))
  })
})

describe('after the account is deleted', () => {
  beforeEach(() => arrange((db) => deleteDoc(doc(db, ACCOUNT))))

  it('refuses to add or change a day', async () => {
    await assertFails(setDoc(doc(ada, NEW_DAY), day()))
    await assertFails(setDoc(doc(ada, DAY), day()))
    await assertFails(setDoc(doc(ada, DAY), day(), { merge: true }))
  })

  it('allows a new account and its first day together', async () => {
    const batch = writeBatch(ada)
    batch.set(doc(ada, ACCOUNT), account())
    batch.set(doc(ada, NEW_DAY), day())
    await assertSucceeds(batch.commit())
  })

  it('still lets the owner read and delete the days that are left', async () => {
    await assertSucceeds(getDocs(collection(ada, 'users/ada/history')))
    await assertSucceeds(deleteDoc(doc(ada, DAY)))
  })
})

it('lets the owner delete the days and the account together', async () => {
  const batch = writeBatch(ada)
  batch.delete(doc(ada, DAY))
  batch.delete(doc(ada, ACCOUNT))
  await assertSucceeds(batch.commit())
})

it('refuses to delete the account and leave a new day behind', async () => {
  const batch = writeBatch(ada)
  batch.delete(doc(ada, ACCOUNT))
  batch.set(doc(ada, NEW_DAY), day())
  await assertFails(batch.commit())
})
