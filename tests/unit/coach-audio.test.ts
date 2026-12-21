import { describe, expect, it } from 'vitest'
import {
  checkTake, fromInt16, isClipped, level, loudest, MAX_SECONDS, padSilence, peak, SAMPLE_RATE, toInt16, toWav,
} from '../../app/coach/audio.ts'

function tone(seconds: number, loud = 0.5) {
  return Float32Array.from({ length: Math.round(seconds * SAMPLE_RATE) }, (_, i) =>
    loud * Math.sin((2 * Math.PI * 440 * i) / SAMPLE_RATE))
}

describe('padSilence', () => {
  it('adds 0.3 s at both ends and keeps the sound', () => {
    const out = padSilence(new Float32Array([0.5, -0.5]))
    expect(out.length).toBe(4800 + 2 + 4800)
    expect(out[4799]).toBe(0)
    expect([...out.subarray(4800, 4802)]).toEqual([0.5, -0.5])
    expect(out[4802]).toBe(0)
  })
})

describe('loudness', () => {
  it('measures RMS and peak', () => {
    expect(level(tone(1))).toBeCloseTo(0.5 / Math.SQRT2, 4)
    expect(level(new Float32Array())).toBe(0)
    expect(peak(new Float32Array([0.25, -0.75]))).toBe(0.75)
  })
  it('finds a voice between long pauses', () => {
    const pcm = new Float32Array(10 * SAMPLE_RATE)
    pcm.set(tone(0.5), 5 * SAMPLE_RATE)
    expect(loudest(pcm)).toBeCloseTo(0.5 / Math.SQRT2, 3)
  })
})

describe('Int16 and WAV', () => {
  it('goes there and back, and holds values beyond the limits', () => {
    const back = fromInt16(toInt16(new Float32Array([0, 0.5, -1, 1, 2, -2])))
    expect([...back]).toEqual([0, 0.5, -1, 32767 / 32768, 32767 / 32768, -1])
  })
  it('writes a correct header and samples', () => {
    const wav = toWav(new Float32Array([0, 0.5, -0.5]))
    const view = new DataView(wav.buffer)
    const text = (a: number, b: number) => String.fromCharCode(...wav.subarray(a, b))
    expect(wav.length).toBe(50)
    expect([text(0, 4), text(8, 16), text(36, 40)]).toEqual(['RIFF', 'WAVEfmt ', 'data'])
    expect(view.getUint32(4, true)).toBe(42)
    expect(view.getUint16(20, true)).toBe(1)
    expect(view.getUint16(22, true)).toBe(1)
    expect(view.getUint32(24, true)).toBe(16000)
    expect(view.getUint32(28, true)).toBe(32000)
    expect(view.getUint16(34, true)).toBe(16)
    expect(view.getUint32(40, true)).toBe(6)
    expect([44, 46, 48].map((at) => view.getInt16(at, true))).toEqual([0, 16384, -16384])
    expect(new DataView(toWav(tone(0.1), 48000).buffer).getUint32(24, true)).toBe(48000)
  })
})

describe('checkTake', () => {
  it('accepts a normal and a quiet half verse', () => {
    expect(checkTake(tone(6))).toEqual({ ok: true, warnings: [] })
    expect(checkTake(tone(6, 0.01))).toEqual({ ok: true, warnings: [] })
    expect(checkTake(tone(MAX_SECONDS))).toEqual({ ok: true, warnings: [] })
  })
  it('refuses short, long, silent and damaged takes', () => {
    expect(checkTake(new Float32Array())).toEqual({ ok: false, reason: 'too-short' })
    expect(checkTake(tone(0.5))).toEqual({ ok: false, reason: 'too-short' })
    expect(checkTake(tone(31))).toEqual({ ok: false, reason: 'too-long' })
    expect(checkTake(new Float32Array(5 * SAMPLE_RATE))).toEqual({ ok: false, reason: 'silent' })
    expect(checkTake(tone(5).fill(NaN, 100, 200))).toEqual({ ok: false, reason: 'damaged' })
  })
  it('only warns about clipping', () => {
    const loud = tone(5, 2).map((x) => Math.max(-1, Math.min(1, x)))
    expect(isClipped(loud)).toBe(true)
    expect(checkTake(loud)).toEqual({ ok: true, warnings: ['clipped'] })
  })
  it('ignores a single click', () => {
    const pcm = tone(5)
    pcm[100] = 1
    expect(isClipped(pcm)).toBe(false)
  })
})
