import { describe, expect, test } from 'vitest'
import { readVoice, VoiceFileError, writeVoice } from '../../app/voice/file'
import { cutVerses, louder, snap, stretches } from '../../app/voice/shape'

const RATE = 1000

/** Sound and silence by turns, in seconds: sound first. */
function chant(...seconds: number[]): Float32Array {
  const parts = seconds.map((length, i) => new Float32Array(Math.round(length * RATE)).map((_, n) => (i % 2 ? 0 : 0.5 * Math.sin(n))))
  return Float32Array.from(parts.flatMap((part) => [...part]))
}

describe('finding the lines of a recording', () => {
  test('a late or early tap is moved to the breath, and silence around a line is left out', () => {
    const samples = chant(0, 1, 3, 0.4, 3, 1).slice()
    for (const tap of [4.2, 4.6, 4.9]) {
      const [first, second] = stretches(samples, [tap], RATE)!
      expect(first!.from).toBeCloseTo(0.88, 1)
      // Both ends of the cut are inside the breath, which lasts from 4 to 4.4.
      expect(first!.to).toBeGreaterThan(4.05)
      expect(second!.from).toBeLessThan(4.36)
      expect(first!.to).toBeLessThanOrEqual(second!.from)
      expect(second!.to).toBeCloseTo(7.6, 1)
    }
  })

  test('a line with no sound in it is not accepted', () => {
    expect(stretches(chant(3, 3), [4], RATE)).toBeUndefined()
    expect(stretches(new Float32Array(3000), [], RATE)).toBeUndefined()
    expect(stretches(new Float32Array(0), [], RATE)).toBeUndefined()
  })

  test('cuts a long recording into whole verses only', () => {
    // Three lines, each of two seconds with a pause of 0.4 after it.
    const samples = chant(2, 0.4, 2, 0.4, 2, 0.4)
    expect(snap(samples, 2.6, RATE)).toBeCloseTo(2.2, 0)
    const cut = cutVerses(samples, [0, 2.5, 4.9, 7.1], [2, 1, 2], RATE)
    expect(cut.map(({ taps }) => taps.length)).toEqual([1, 0])
    expect(cut[0]!.samples.length / RATE).toBeCloseTo(4.6, 0)
    expect(stretches(cut[0]!.samples, cut[0]!.taps, RATE)).toHaveLength(2)
    expect(cutVerses(samples, [0, 2.5], [2], RATE)).toEqual([])
  })

  test('makes a soft recording louder without distorting it', () => {
    expect(Math.max(...louder(Float32Array.of(0.1, -0.3)))).toBeCloseTo(0.3)
    expect(Math.min(...louder(Float32Array.of(0.1, -0.3)))).toBeCloseTo(-0.9)
    expect([...louder(new Float32Array(2))]).toEqual([0, 0])
  })
})

describe('a voice in a file', () => {
  const voice = {
    name: 'Mā',
    verses: [
      { verse: 'a', lines: [{ from: 0, to: 1.5 }], sound: Int16Array.of(1, -2, 3) },
      { verse: 'b', lines: [{ from: 0, to: 1 }, { from: 1, to: 2 }], sound: Int16Array.of(-32768, 32767) },
    ],
  }

  test('comes back as it was', async () => {
    expect(await readVoice(writeVoice(voice))).toEqual(voice)
  })

  test('is refused when it is something else or cut short', async () => {
    const file = writeVoice(voice)
    for (const wrong of [new Blob(['hello']), new Blob(['{"some": "progress file"}']), file.slice(0, file.size - 1), file.slice(0, 20)]) {
      await expect(readVoice(wrong)).rejects.toThrow(VoiceFileError)
    }
  })
})
