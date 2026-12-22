import { expect, test, vi } from 'vitest'
import { letterGroups } from '../../app/help/letters'
import { texts } from '../../app/lib/text'
import { judgeTaps, notesFor } from '../../app/sounds/beat'
import { inside, lineOf, meeting, wordExample } from '../../app/sounds/examples'
import { CHANGED } from '../../app/lib/local'
import { finished, readFinished } from '../../app/sounds/finished.svelte'
import { lessons } from '../../app/sounds/lessons'
import { syllablesOf } from '../../app/sounds/syllables'
import { weights } from '../../tools/newtext/metre'
import { joinAll } from '../../tools/sandhi'

const sahasranama = texts.find(({ id }) => id === 'vsn')!
const nameLines = sahasranama.verses.filter(({ section }) => section === 'names').flatMap(({ lines }) => lines.map(({ printed }) => printed))
const shape = (line: string) => syllablesOf(line).map(({ heavy }) => (heavy ? 'G' : 'L')).join('')
const parts = lessons.flatMap((lesson) => lesson.parts)

test('syllables weigh the same as in the check of the metre, for every verse line', () => {
  for (const { printed } of sahasranama.verses.filter(({ metre }) => metre !== 'prose').flatMap(({ lines }) => lines))
    expect(shape(printed), printed).toBe(weights(printed))
})

test('syllables are cut where they are chanted, and nothing is lost', () => {
  expect(syllablesOf('viṣṇuḥ').map(({ roman }) => roman)).toEqual(['viṣ', 'ṇuḥ'])
  expect(syllablesOf('kṣetrajño’kṣaraḥ').map(({ roman }) => roman)).toEqual(['kṣet', 'raj', 'ño’k', 'ṣa', 'raḥ'])
  expect(syllablesOf('bhavatprabhuḥ amṛtyuḥ').map(({ roman }) => roman)).toEqual(['bha', 'vat', 'pra', 'bhuḥ', 'a', 'mṛt', 'yuḥ'])
  for (const line of nameLines) expect(syllablesOf(line).map(({ roman }) => roman).join('')).toBe(line.replaceAll(' ', ''))
})

test('the counts in the lesson on the verse are right', () => {
  const regular = nameLines.map(shape).filter((line) => line.length === 16)
  expect(nameLines).toHaveLength(214)
  expect(regular).toHaveLength(212)
  expect(regular.filter((line) => line.slice(12, 15) === 'LGL')).toHaveLength(212)
  expect(regular.filter((line) => line.slice(4, 7) === 'LGG')).toHaveLength(179)
})

test('every example is in the text, with a meaning', () => {
  for (const { words = [] } of parts) for (const ref of words) expect(wordExample(ref).meaning, ref.form).toBeTruthy()
  for (const { line } of lessons) expect(lineOf(line.verse, line.line).line.printed).toBeTruthy()
})

test('every change is the one the sound rules give', () => {
  for (const { meetings = [], insides = [] } of parts) {
    for (const ref of meetings) {
      const change = meeting(ref)
      const joined = joinAll(change.parts)
      expect(change.result.replaceAll(' ', '')).toBe(joined.text.replaceAll(' ', ''))
      expect(change.rule ?? '').toBe(joined.changes.join('; '))
    }
    for (const ref of insides) expect(inside(ref).rule, ref.form).toBeTruthy()
  }
})

test('letters come from the key on Help, and names in questions from the text', () => {
  const key = new Set(letterGroups.flatMap(({ letters }) => letters.map(({ letter }) => letter)))
  for (const { letters = [] } of parts) for (const letter of letters) expect(key.has(letter), letter).toBe(true)
  const forms = new Set(sahasranama.verses.flatMap(({ lines }) => lines.flatMap(({ words }) => words.map(({ form }) => form))))
  for (const { questions } of lessons)
    for (const { options, answer, sanskrit } of questions) {
      expect(options[answer]).toBeTruthy()
      if (sanskrit && !options[answer]!.includes('+')) expect(forms.has(options[answer]!), options[answer]).toBe(true)
    }
  for (const { weigh = [] } of parts) for (const word of weigh) expect(forms.has(word), word).toBe(true)
})

test('a heavy syllable lasts two beats', () => {
  expect(notesFor([{ heavy: false }, { heavy: true }, { heavy: false }], 0.5).map(({ at, seconds }) => [at, seconds])).toEqual([[0, 0.5], [0.5, 1], [1.5, 0.5]])
})

/** The moments of taps that last the given milliseconds each. */
const tapsFor = (lengths: number[]) => lengths.map((_, i) => 1000 + lengths.slice(0, i).reduce((sum, length) => sum + length, 0))
const verseSyllables = (n: number) => lineOf(`vsn-names-${n}`, 0).verse.lines.flatMap(({ printed }) => syllablesOf(printed))

test('taps that keep the beat pass at any pace, in every verse offered, with breaths and an unsteady hand', () => {
  for (let n = 1; n <= 107; n++) {
    if (n === 54 || n === 92) continue
    const syllables = verseSyllables(n)
    expect(syllables, `verse ${n}`).toHaveLength(32)
    // The light syllables set the pace, so there must be several to go by.
    expect(syllables.filter(({ heavy }, i) => !heavy && i % 8 < 7).length, `verse ${n}`).toBeGreaterThanOrEqual(4)
    for (const beat of [150, 400, 900]) {
      const lengths = syllables.map(({ heavy }, i) => (i % 8 === 7 ? beat * 5 : beat * (heavy ? 2 : 1) * [0.9, 1.1, 1][i % 3]!))
      expect(judgeTaps(syllables, tapsFor(lengths)), `verse ${n}`).toEqual({ verdicts: Array(32).fill(undefined), even: false })
    }
  }
})

test('one rushed heavy syllable and one drawn-out light one are found where they are', () => {
  const syllables = verseSyllables(1)
  const lengths: number[] = syllables.map(({ heavy }) => (heavy ? 600 : 300))
  const heavy = syllables.findIndex((one, i) => one.heavy && i > 8 && i % 8 < 7)
  const light = syllables.findIndex((one, i) => !one.heavy && i > 16 && i % 8 < 7)
  lengths[heavy] = 330
  lengths[light] = 650
  const { verdicts, even } = judgeTaps(syllables, tapsFor(lengths))
  expect(verdicts.flatMap((verdict, i) => (verdict ? [[i, verdict]] : []))).toEqual([[heavy, 'rushed'], [light, 'held']])
  expect(even).toBe(false)
})

test('even tapping is called even, and the last syllable of a quarter is never judged', () => {
  const syllables = verseSyllables(1)
  const { verdicts, even } = judgeTaps(syllables, tapsFor(syllables.map(() => 300)))
  expect(even).toBe(true)
  expect(verdicts).toEqual(syllables.map(({ heavy }, i) => (heavy && i % 8 < 7 ? 'rushed' : undefined)))
})

test('damaged records start the course again', () => {
  expect(readFinished('["breath", 3]')).toEqual(['breath'])
  for (const text of [null, '{', '{}', 'null']) expect(readFinished(text)).toEqual([])
})

test('a finished lesson is announced, so that it can follow the learner to other devices', () => {
  const told: string[] = []
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value) })
  vi.stubGlobal('dispatchEvent', (event: Event) => told.push(event.type))
  finished.add('vowels')
  vi.unstubAllGlobals()
  expect(told).toEqual([CHANGED])
})
