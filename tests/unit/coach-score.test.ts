import { expect, test } from 'vitest'
import { padSilence } from '../../app/coach/audio.ts'
import { scoreLine } from '../../app/coach/score.ts'
import { readSounds, syllables, written } from '../../app/coach/sounds.ts'
import type { ModelOutput } from '../../app/coach/types.ts'
import { toDevanagari } from '../../app/lib/sanskrit.ts'
import part from '../../content/texts/vsn/20-names-001-010.json'
import { vocab } from '../browser/speech-model/index.ts'

const line = 'viśvaṃ viṣṇurvaṣaṭkāro bhūtabhavyabhavatprabhuḥ'
const lines = part.verses.flatMap((verse) => verse.lines.map((l) => l.printed))

/** Model output for a clear voice that says exactly this text. */
function said(text: string, blur: [letter: string, other: string] | null = null): ModelOutput {
  const letters = [...toDevanagari(text).replaceAll(' ', '')]
  const rows = [0, 0, 0, ...letters.flatMap((letter) => [vocab.indexOf(letter), 0]), 0, 0, 0]
  const data = new Float32Array(rows.length * vocab.length)
  for (const [t, id] of rows.entries()) {
    data[t * vocab.length + id] = 12
    if (blur && id === vocab.indexOf(blur[0])) data[t * vocab.length + vocab.indexOf(blur[1])] = 12.4
  }
  return { data, frames: rows.length, classes: vocab.length }
}
const wrong = (expected: string, heard: string) => {
  const result = scoreLine(expected, said(heard), vocab)
  expect(result.status).toBe('scored')
  return result.syllables.filter((s) => s.verdict !== 'good').map((s) => `${s.text} ${s.verdict} ${s.heard}`)
}
const same = (a: string, b: string) => expect(readSounds(a).map((s) => s.sound), `${a} = ${b}`).toEqual(readSounds(b).map((s) => s.sound))

test('splits every line into its 16 syllables without losing a letter', () => {
  for (const text of lines) {
    const sounds = readSounds(text)
    const parts = syllables(sounds).map(({ start, end }) => written(sounds.slice(start, end)))
    expect(parts, text).toHaveLength(16)
    expect(parts.join('')).toBe(text.replace(/[ ’]/g, ''))
  }
})

test('treats equal spellings as equal', () => {
  for (const text of lines) same(text, toDevanagari(text))
  same('saṃbhavo', 'sambhavo')
  same('maṃgalaṃ param', 'maṅgalam paraṃ')
  same('śivaḥ sthāṇuḥ', 'śivassthāṇuḥ')
  same('tattvaṃ', 'tatvam')
  same('dharmmaḥ', 'dharmaḥ')
  same('gacchati', 'gachati')
  same('Yōgō’kṣaraḥ', 'yogokṣaraḥ')
  same('ॐ', 'oṃ')
})

test('passes a line that was said correctly', () => {
  for (const text of lines) expect(wrong(text, text), text).toEqual([])
})

test('does not mind how ḥ and ṛ are voiced', () => {
  expect(wrong(line, line.replace(/ḥ$/, 'hu'))).toEqual([])
  expect(wrong('hṛṣīkeśaḥ padmanābho', 'hriṣīkeśaḥ padmanābho')).toEqual([])
})

test('finds each kind of mistake, and blames only the syllable it is in', () => {
  expect(wrong(line, line.replace('kāro', 'karo'))).toEqual(['kā practise ka'])
  expect(wrong(line, line.replace('viṣṇur', 'viṣṇu'))).toEqual(['ṇur practise ṇu'])
  expect(wrong(line, line.replace('vaṣaṭ', 'vaśaṭ'))).toEqual(['ṣaṭ practise śaṭ'])
  expect(wrong(line, line.replace('bhūta', 'bhū'))).toEqual(['ta practise '])
  expect(wrong(line, line.replace('vaṣaṭ', 'ṣavaṭ'))).toEqual(['va practise ṣa', 'ṣaṭ practise vaṭ'])
  expect(wrong('acyutaḥ puruṣaḥ sākṣī', 'acyutaḥ puruṣa sākṣī')).toEqual(['ṣaḥ practise ṣa'])
})

test('reports syllables that were added', () => {
  const result = scoreLine(line, said(line.replace('bhavya', 'bhavabhavya')), vocab)
  expect(result.syllables.every((s) => s.verdict === 'good')).toBe(true)
  expect(result.extras).toEqual([{ after: 9, heard: 'bhava' }])
})

test('says unclear when the sound could be either', () => {
  const result = scoreLine('keśavaḥ puruṣottamaḥ', said('keśavaḥ puruṣottamaḥ', ['ष', 'श']), vocab)
  expect(result.syllables.find((s) => s.text === 'ṣot')!.verdict).toBe('unclear')
})

test('gives no verdict when the recording is of something else, or of nothing', () => {
  for (const heard of ['rājā dilīpo jagati', '']) {
    const result = scoreLine(line, said(heard), vocab)
    expect(result.status).toBe('no-match')
    expect(result.syllables).toHaveLength(16)
    expect(result.syllables.every((s) => s.verdict === 'unclear')).toBe(true)
  }
})

test('adds the silence that the model needs', () => {
  expect(padSilence(new Float32Array(16000))).toHaveLength(16000 + 2 * 4800)
})
