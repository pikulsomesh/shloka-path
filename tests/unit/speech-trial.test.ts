import { expect, test } from 'vitest'
import clips from '../../tools/speech-trial/clips.json'
import { applyMistakes, candidates, isVowel, toSounds } from '../../tools/speech-trial/alter.ts'
import type { TrialClip } from '../../tools/speech-trial/make-clips.ts'
import { measure, rate } from '../../tools/speech-trial/measure.ts'
import type { Verdict } from '../../tools/speech-trial/measure.ts'

const trial = clips as TrialClip[]
const syllables = (line: string) => toSounds(line).filter(isVowel).length

test('splits a line into sounds without losing any', () => {
  expect(toSounds('śaurirdhā')).toEqual(['ś', 'au', 'r', 'i', 'r', 'dh', 'ā'])
  for (const c of trial) expect(toSounds(c.printed).join('')).toBe(c.printed)
})

test('plants the mistake it names, on the syllable it names', () => {
  const line = 'rathāṅgapāṇirakṣobhyaḥ sarvapraharaṇāyudhaḥ'
  const pick = (type: string, syllable: number) => {
    const found = candidates(line).find((c) => c.type === type && c.syllables[0] === syllable)
    return found && applyMistakes(line, [found])
  }
  expect(pick('short-for-long', 3)).toBe('rathāṅgapaṇirakṣobhyaḥ sarvapraharaṇāyudhaḥ')
  expect(pick('dropped-syllable', 13)).toBe('rathāṅgapāṇirakṣobhyaḥ sarvapraharayudhaḥ')
  expect(pick('swapped-syllables', 3)).toBe('rathāṅgaṇipārakṣobhyaḥ sarvapraharaṇāyudhaḥ')
  expect(pick('missing-visarga', 7)).toBe('rathāṅgapāṇirakṣobhya sarvapraharaṇāyudhaḥ')
  expect(pick('lost-aspiration', 15)).toBe('rathāṅgapāṇirakṣobhyaḥ sarvapraharaṇāyudaḥ')
})

test('the trial list is sound', () => {
  expect(new Set(trial.map((c) => c.id)).size).toBe(trial.length)
  const held = new Set(trial.filter((c) => c.set === 'held-out').map((c) => c.verse))
  expect(trial.some((c) => c.set === 'tune' && held.has(c.verse))).toBe(false)
  for (const c of trial) {
    expect(syllables(c.printed)).toBe(16)
    const dropped = c.mistakes.filter((m) => m.type === 'dropped-syllable').length
    expect(syllables(c.spoken)).toBe(16 - dropped)
    expect(c.spoken === c.printed).toBe(c.mistakes.length === 0)
  }
})

test('counts verdicts, leaving out the neighbours of a mistake', () => {
  const base = { verse: 'v', line: 0, set: 'tune' as const, printed: '', spoken: '' }
  const list: TrialClip[] = [
    { ...base, id: 'a', mistakes: [] },
    { ...base, id: 'b', mistakes: [{ type: 'missing-visarga', syllables: [2], from: 'ḥ', to: '' }] },
  ]
  const marks = new Map<string, Verdict[]>([
    ['a', ['good', 'good', 'good', 'practise', 'unclear']],
    ['b', ['good', 'practise', 'unclear', 'practise', 'good']],
  ])
  const result = measure(list, marks)
  expect(result.correctMarkedWrong).toMatchObject({ hits: 1, of: 7 })
  expect(result.correctUnclear).toMatchObject({ hits: 1, of: 7 })
  expect(result.caught).toMatchObject({ hits: 0, of: 1 })
  expect(result.caughtOrUnclear).toMatchObject({ hits: 1, of: 1 })
})

test('gives a range that is wide for small counts', () => {
  const r = rate(5, 10)
  expect(r.low).toBeCloseTo(0.237, 2)
  expect(r.high).toBeCloseTo(0.763, 2)
})
