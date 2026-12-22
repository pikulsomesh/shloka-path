import { canChant } from '../../app/device-voice/can-chant'
import { describe, expect, it } from 'vitest'
import { join, level, melodyOf, piecesOf, plan, RATE, STEPS, trim, unpack, type Bank } from '../../app/device-voice/engine'
import { chimes, divide, melodyFor, toVoice } from '../../app/device-voice/text'
import { countSyllables } from '../../app/lib/sanskrit'
import { texts } from '../../app/lib/text'

describe('the text for the voice', () => {
  // What sanskrit-tts-web itself writes for these lines. All 1,504 lines of the app agreed with it on 2026-12-22.
  it.each([
    ['nārāyaṇaṃ namaskṛtya naraṃ caiva narottamam', 'ನಾರಾಯಣನ್ ನಮಸ್ಕೃತ್ಯ ನರಞ್ ಚೈವ ನರೋತ್ತಮಮ್'],
    ['devīṃ sarasvatīṃ vyāsaṃ tato jayamudīrayet', 'ದೇವೀಮ್ ಸರಸ್ವತೀಮ್ ವ್ಯಾಸನ್ ತತೋ ಜಯಮುದೀರಯೇತ್'],
  ])('%s', (printed, voice) => expect(toVoice(printed)).toBe(voice))

  it('joins a breath to the next word as a reciter does', () => {
    const same = (a: string, b: string) => expect(toVoice(a)).toBe(toVoice(b))
    same('rāmaḥ gacchati', 'rāmo gacchati')
    same('rāmaḥ atra', 'rāmo ’tra')
    same('rāmaḥ iti', 'rāma iti')
    same('saḥ gacchati', 'sa gacchati')
    same('hariḥ atra', 'harir atra')
    same('hariḥ ramate', 'harī ramate')
    same('rāmaḥ tatra', 'rāmastatra')
    same('rāmaḥ', 'rāmaha')
    same('hariḥ', 'harihi')
    same('viṣṇuḥ kṣamate', 'viṣṇuhu kṣamate')
  })

  it('leaves out numbers, daṇḍas and hyphens', () => {
    expect(toVoice('śrī-rāma rāma । 12 ॥')).toBe(toVoice('śrīrāma rāma'))
  })
})

describe('cutting a line', () => {
  it('cuts where the quarters meet', () => {
    expect(divide('nārāyaṇaṃ namaskṛtya naraṃ caiva narottamam', 9)).toEqual(['nārāyaṇaṃ namaskṛtya', 'naraṃ caiva narottamam'])
  })
  it('leaves a line whole when a word runs across the middle', () => {
    expect(divide('dharmakṣetrekurukṣetresamavetāyuyutsavaḥ', 9)).toHaveLength(1)
  })
  it('cuts long prose into parts that the voice can manage, and loses nothing', () => {
    const prose = Array(12).fill('tathā bruvāṇaṃ dharmarājaṃ kṛṣṇaḥ prativacanam abravīt').join(' ')
    const parts = divide(prose, 24)
    expect(parts.join(' ')).toBe(prose)
    expect(Math.max(...parts.map(countSyllables))).toBeLessThanOrEqual(24)
  })
})

describe('the melody', () => {
  it('follows the metre, then the length of the lines', () => {
    expect(melodyFor('malini', [])).toBe('mālinī')
    expect(melodyFor('mandakranta', [])).toBe('vasantatilakā')
    const line = 'nārāyaṇaṃ namaskṛtya naraṃ caiva narottamam'
    expect(melodyFor(undefined, [line, line])).toBe('anuṣṭubh')
    expect(melodyFor(undefined, [line, `${line} ca`])).toBe('anuṣṭubh')
    expect(melodyFor('unknown', ['saṃjaya uvāca kṛṣṇaḥ prativacanam idam abravīt'])).toBe('gadya')
  })
  it('has a melody of its own for a pair that comes three times', () => {
    expect(chimes('jaya jaya jaya kṛṣṇa')).toBe(true)
    expect(chimes('jaya jaya kṛṣṇa')).toBe(false)
    expect(melodyOf('jaya jaya jaya', 'malini', [])).toBe('prime_jaya')
  })
  it('knows every line of every Sanskrit text', () => {
    const known = new Set(['anuṣṭubh', 'vasantatilakā', 'upajāti', 'indravajrā', 'vaṃśastha', 'rathoddhatā', 'śālinī', 'indravaṃśā', 'drutavilambita', 'bhujaṅgaprayāta', 'mālinī', 'śārdūlavikrīḍita', 'sragdharā', 'gadya', 'prime_jaya'])
    for (const { verses, language } of texts) {
      if (language !== 'sa') continue
      for (const { lines, metre } of verses) {
        const printed = lines.map((line) => line.printed)
        for (const line of printed) {
          expect(known).toContain(melodyOf(line, metre, printed))
          expect(toVoice(line)).toMatch(/^[\u0c80-\u0cff ]+$/)
        }
      }
    }
  })
})

describe('the sound', () => {
  const note = (seconds: number, loudness: number) => Float32Array.from({ length: seconds * RATE }, (_, i) => loudness * Math.sin((2 * Math.PI * 220 * i) / RATE))
  const spread = (sound: Float32Array) => Math.max(...sound)

  it('unpacks sixteen-bit numbers', () => {
    const packed = new Uint16Array(100)
    packed.set([0x3c00, 0xc000, 0x3555, 0x0001, 0])
    const [one, minusTwo, third, tiny, none] = unpack(packed.buffer, 0, 1)
    expect([one, minusTwo, none]).toEqual([1, -2, 0])
    expect(third).toBeCloseTo(1 / 3, 3)
    expect(tiny).toBeCloseTo(2 ** -24, 10)
  })
  it('moves from noise to sound in rising steps', () => {
    for (const { times, guided } of Object.values(STEPS)) {
      expect(times[0]).toBe(0)
      expect(times.at(-1)).toBe(1)
      expect(times).toEqual(times.toSorted((a, b) => a - b))
      expect(guided).toBeLessThan(times.length - 1)
    }
  })
  it('is as loud as the reference and never breaks up', () => {
    expect(spread(level(note(1, 0.05), 0.07))).toBeCloseTo(0.1, 1)
    expect(spread(level(note(1, 0.9), 5))).toBeLessThanOrEqual(1)
  })
  it('loses the silence at both ends', () => {
    const sound = new Float32Array(3 * RATE)
    sound.set(note(1, 0.3), RATE)
    const { length } = trim(sound, { hiss: false, bare: false })
    expect(length / RATE).toBeGreaterThan(1)
    expect(length / RATE).toBeLessThan(1.15)
  })
  it('puts a short breath between the halves', () => {
    const half = { sound: note(1, 0.3), bare: false }
    expect(join([half, half]).length).toBe(2 * RATE + Math.round(0.16 * RATE))
    expect(join([half]).length).toBe(RATE)
  })
  it('plans room for the words after the reference', () => {
    const melody = { mel_frames: 444, ref_audio_len: 443, ref_len_sec: 4.7289, sec_per_syll: 0.326, ref_rms: 0.119, ref_tokens: Array(46).fill(5), byte_offset: 0 }
    const bank: Bank = { entries: { anuṣṭubh: melody }, primes: {}, vocab_char_map: { ನ: 7 }, y0_seed60: { byte_offset: 0, frames: 2048 } }
    const bytes = new ArrayBuffer(2048 * 200)
    const [piece] = piecesOf('nārāyaṇaṃ namaskṛtya naraṃ caiva narottamam', 'anuṣṭubh', false)
    const full = plan(bank, bytes, 'anuṣṭubh', piece!, 'full')
    expect(full.start).toBe(443)
    expect(full.frames).toBe(Math.floor(((4.7289 + 16 * 0.326) * RATE) / 256))
    expect(full.letters.slice(45, 48)).toEqual(BigInt64Array.of(6n, 8n, 1n))
    const short = plan(bank, bytes, 'anuṣṭubh', piece!, 'short')
    expect(short.start).toBe(162)
    expect(short.frames).toBeLessThan(full.frames)
  })
})

test('the voice leaves out Vedic texts, whichever shelf they stand on, and other languages', () => {
  for (const id of ['purusha-suktam', 'narayana-suktam', 'medha-suktam', 'sri-rudram', 'isha-upanishad', 'ganapati-atharvashirsha', 'shanti-mantras', 'mantra-pushpam']) {
    expect(canChant(`book/${id}`, 'sa'), id).toBe(false)
  }
  expect(canChant('book/padma-purana', 'sa')).toBe(true)
  expect(canChant('text/gita', 'sa')).toBe(true)
  expect(canChant('book/lakshmi-purana', 'or')).toBe(false)
})
