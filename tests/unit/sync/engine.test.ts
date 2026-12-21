import { describe, expect, it } from 'vitest'
import type { SavedEvent } from '../../../app/progress/format'
import { AccountGone, fingerprint, NewerVersion } from '../../../app/sync/engine'
import { copy, DAY, Device, event, FakeCloud, START } from './fakes'

async function pair() {
  const cloud = new FakeCloud()
  const phone = new Device(event('p1'), event('p2', START + DAY))
  const laptop = new Device(event('l1'))
  await phone.join(cloud)
  await laptop.join(cloud)
  await phone.sync(cloud)
  return { cloud, phone, laptop }
}

describe('sync', () => {
  it('combines what both devices had before signing in', async () => {
    const { cloud, phone, laptop } = await pair()
    expect(phone.ids()).toEqual(['l1', 'p1', 'p2'])
    expect(laptop.saved).toEqual(phone.saved)
    expect(cloud.ids()).toEqual(phone.ids())
  })

  it('combines offline work on both, on the same day', async () => {
    const { cloud, phone, laptop } = await pair()
    phone.add(event('p3', START + 2 * DAY))
    laptop.add(event('l2', START + 2 * DAY + 1))
    await phone.sync(cloud)
    await laptop.sync(cloud)
    await phone.sync(cloud)
    expect(phone.ids()).toEqual(['l1', 'l2', 'p1', 'p2', 'p3'])
    expect(laptop.saved).toEqual(phone.saved)
  })

  it('writes nothing when nothing changed', async () => {
    const { cloud, phone, laptop } = await pair()
    await laptop.sync(cloud)
    const before = [cloud.writes, phone.merges, laptop.merges]
    await phone.sync(cloud)
    await laptop.sync(cloud)
    expect([cloud.writes, phone.merges, laptop.merges]).toEqual(before)
  })

  it('keeps what another device adds at the very moment of writing', async () => {
    const { cloud, phone } = await pair()
    const day = '2026-10-01'
    phone.add(event('p3'))
    cloud.interrupt = () => cloud.put(day, [...cloud.days.get(day)!.events, event('l9')])
    await phone.sync(cloud)
    expect(cloud.ids()).toEqual(['l1', 'l9', 'p1', 'p2', 'p3'])
    expect(phone.ids()).toEqual(cloud.ids())
  })

  it('uses the newer setting', async () => {
    const { cloud, phone, laptop } = await pair()
    phone.set('script', 'roman', 10)
    laptop.set('script', 'devanagari', 20)
    await laptop.sync(cloud)
    await phone.sync(cloud)
    await laptop.sync(cloud)
    expect(phone.saved.settings.script!.value).toBe('devanagari')
    expect(laptop.saved).toEqual(phone.saved)
  })

  it('deletes everywhere, also from a device that was offline, and keeps later practice', async () => {
    const { cloud, phone, laptop } = await pair()
    laptop.add(event('offline', START + 3 * DAY))
    phone.clear(START + 5 * DAY)
    await phone.sync(cloud)
    expect(cloud.days.size).toBe(0)
    laptop.add(event('later', START + 6 * DAY))
    await laptop.sync(cloud)
    await phone.sync(cloud)
    expect(cloud.ids()).toEqual(['later'])
    expect(phone.ids()).toEqual(['later'])
    expect(laptop.saved).toEqual(phone.saved)
  })

  it('passes on events restored from a file after a deletion', async () => {
    const { cloud, phone, laptop } = await pair()
    const file = copy(phone.saved)
    phone.clear(START + 5 * DAY)
    await phone.sync(cloud)
    await laptop.sync(cloud)
    expect(laptop.ids()).toEqual([])
    await phone.importFile(file)
    await phone.sync(cloud)
    await laptop.sync(cloud)
    expect(laptop.ids()).toEqual(['l1', 'p1', 'p2'])
  })

  it.each([true, false])('does not send on a deletion made while signed out (synced before: %s)', async (joined) => {
    const { cloud, phone, laptop } = await pair()
    phone.add(event('unsent'))
    laptop.clear(START + 5 * DAY)
    await laptop.join(cloud, joined)
    await phone.sync(cloud)
    await laptop.sync(cloud)
    expect(laptop.ids()).toEqual(['l1', 'p1', 'p2', 'unsent'])
    expect(phone.saved).toEqual(laptop.saved)
  })

  it('sends on a deletion made just before signing out', async () => {
    const { cloud, phone, laptop } = await pair()
    laptop.clear(START + 5 * DAY)
    await laptop.join(cloud, true, START + 5 * DAY)
    await phone.sync(cloud)
    expect([laptop.ids(), phone.ids(), cloud.ids()]).toEqual([[], [], []])
  })

  it('keeps practice that was never synced when the account’s data was deleted after it', async () => {
    const { cloud, phone } = await pair()
    phone.clear(START + 5 * DAY)
    await phone.sync(cloud)
    const tablet = new Device(event('t1'))
    await tablet.join(cloud)
    await phone.sync(cloud)
    expect([tablet.ids(), phone.ids()]).toEqual([['t1'], ['t1']])
  })

  it('does not bring back deleted practice on a device that had synced it', async () => {
    const { cloud, phone, laptop } = await pair()
    phone.clear(START + 5 * DAY)
    await phone.sync(cloud)
    await laptop.join(cloud, true)
    expect(laptop.ids()).toEqual([])
  })

  it('recovers when data was deleted while the clock was a year ahead', async () => {
    const { cloud, phone } = await pair()
    phone.clear(Date.now() + 365 * DAY)
    await phone.sync(cloud)
    expect(cloud.account!.clearedAt).toBeLessThanOrEqual(Date.now())
    expect(cloud.ids()).toEqual([])
  })

  it('stops without changing anything when the account is gone', async () => {
    const { cloud, phone } = await pair()
    await cloud.deleteEverything()
    phone.add(event('p3'))
    await expect(phone.sync(cloud)).rejects.toThrow(AccountGone)
    expect(phone.ids()).toHaveLength(4)
    expect(cloud.account).toBeUndefined()
    expect(cloud.days.size).toBe(0)
  })

  it('leaves everything alone when a newer app version wrote the synced copy', async () => {
    const { cloud, phone } = await pair()
    cloud.account!.schema = 2
    const before = copy(cloud.account)
    await expect(phone.sync(cloud)).rejects.toThrow(NewerVersion)
    expect(cloud.account).toEqual(before)
  })

  it('refuses damaged data and keeps what is on the device', async () => {
    const { cloud, phone } = await pair()
    cloud.put('2026-10-09', [{ id: 'bad' } as SavedEvent])
    const before = copy(phone.saved)
    await expect(phone.sync(cloud)).rejects.toThrow()
    expect(phone.saved).toEqual(before)
  })

  it('can be cut short at any write and finish later', async () => {
    const { cloud, phone, laptop } = await pair()
    for (let i = 0; i < 20; i++) phone.add(event(`many${i}`, START + i * DAY))
    let left = 7
    const change = cloud.changeDay.bind(cloud)
    cloud.changeDay = async (...args) => { if (left-- <= 0) throw new Error('offline'); return change(...args) }
    await expect(phone.sync(cloud)).rejects.toThrow('offline')
    cloud.changeDay = change
    await phone.sync(cloud)
    await laptop.sync(cloud)
    expect(laptop.saved).toEqual(phone.saved)
    expect(cloud.ids()).toHaveLength(23)
  })

  it('ends the same on three devices, whatever order things happen in', async () => {
    let seed = 7
    const random = (below: number) => (seed = (seed * 48271) % 2147483647) % below
    for (let round = 0; round < 60; round++) {
      const cloud = new FakeCloud()
      const devices = [new Device(), new Device(), new Device()]
      for (const device of devices) await device.join(cloud)
      let now = START
      for (let step = 0; step < 40; step++) {
        const device = devices[random(3)]!
        now += random(DAY / 2)
        const action = random(12)
        if (action < 6) device.add(event(`${round}-${step}`, now))
        else if (action === 6) device.set('script', String(step), now)
        else if (action === 7) device.clear(now)
        else await device.sync(cloud)
      }
      for (let i = 0; i < 2; i++) for (const device of devices) await device.sync(cloud)
      expect(devices[1]!.saved).toEqual(devices[0]!.saved)
      expect(devices[2]!.saved).toEqual(devices[0]!.saved)
      expect(cloud.ids()).toEqual(devices[0]!.ids())
    }
  })
})

it('gives a day the same summary in any order, and a new one when an event is restored', () => {
  const [a, b] = [event('a'), event('b')]
  expect(fingerprint([a, b])).toBe(fingerprint([b, a]))
  expect(fingerprint([a])).not.toBe(fingerprint([b]))
  expect(fingerprint([{ ...a, restored: 5 }])).not.toBe(fingerprint([a]))
})
