import { describe, expect, test, vi } from 'vitest'
import { bell, BELL_SECONDS, RATE, sittingTrack } from '../../../app/japa/bell'
import { choices, lengths, readSitting, versesOf } from '../../../app/japa/sitting.svelte'

vi.mock('../../../app/lib/this-device.svelte', () => ({ thisDevice: { now: { system: 'android' } } }))

const loudest = (samples: Iterable<number>) => {
  let most = 0
  for (const sample of samples) most = Math.max(most, Math.abs(sample))
  return most
}

describe('the bell', () => {
  test('is soft, fades away, and starts and ends without a click', () => {
    const samples = bell()
    expect(loudest(samples)).toBeGreaterThan(0.2)
    expect(loudest(samples)).toBeLessThan(0.6)
    expect(loudest(samples.slice(-2 * RATE))).toBeLessThan(loudest(samples) / 10)
    expect(Math.abs(samples[0]!)).toBeLessThan(0.001)
    expect(Math.abs(samples.at(-1)!)).toBeLessThan(0.001)
  })
})

describe('a sitting', () => {
  test('is a bell, silence to the minute, and the same bell', async () => {
    const file = await sittingTrack(5).arrayBuffer()
    const view = new DataView(file)
    expect(view.getUint32(4, true)).toBe(file.byteLength - 8)
    expect(view.getUint32(40, true)).toBe(file.byteLength - 44)
    const samples = new Int16Array(file, 44)
    expect(samples.length).toBe((5 * 60 + BELL_SECONDS) * RATE)
    const ring = BELL_SECONDS * RATE
    expect(loudest(samples.subarray(0, ring))).toBeGreaterThan(5000)
    expect(loudest(samples.subarray(ring, 5 * 60 * RATE))).toBe(0)
    expect(samples.subarray(5 * 60 * RATE)).toEqual(samples.subarray(0, ring))
  })

  test('every verse is in the texts and has a meaning', () => {
    for (const choice of choices) {
      const verses = versesOf(choice)
      expect(verses.map(({ id }) => id)).toEqual(choice)
      for (const { id, meaning } of verses) expect(meaning, id).toBeTruthy()
    }
  })

  test('damaged or unknown choices start again', () => {
    const first = { verse: 'vsn-dhyana-3', minutes: 10 }
    for (const text of [null, '', 'null', '7', '{', '{"verse":"nothing","minutes":0}', '{"verse":4,"minutes":"10"}']) expect(readSitting(text)).toEqual(first)
    expect(readSitting('{"verse":"lsn-dhyana-1","minutes":30}')).toEqual({ verse: 'lsn-dhyana-1', minutes: 30 })
    expect(lengths).toContain(first.minutes)
  })
})
