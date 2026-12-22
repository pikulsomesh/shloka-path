import { expect, test } from 'vitest'
import file from '../../content/questions/vsn.json'
import { makeRound, ROUND, type QuestionFile } from '../../app/names/questions'
import { names } from '../../app/lib/text'

const questions = file as QuestionFile
const { kinds } = questions
const kindOf = new Map(kinds.flatMap(({ id, names }) => names.map((n) => [n, id] as const)))

/** The same numbers each time, so that a failure can be repeated. */
function steady(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}

test('every name to ask about exists and has one kind', () => {
  expect(new Set(kinds.map(({ id }) => id)).size).toBe(kinds.length)
  expect(kindOf.size).toBe(kinds.flatMap((kind) => kind.names).length)
  for (const { id, names: numbers } of kinds) {
    expect(numbers, `${id}: in order`).toEqual([...numbers].sort((a, b) => a - b))
    for (const n of numbers) expect(names[n - 1]?.n, id).toBe(n)
  }
})

test('names that look or mean the same are of one kind', () => {
  const plain = (text: string) => text.toLowerCase().replace(/^(the|of|he who is|having) /, '')
  for (const [n, kind] of kindOf)
    for (const [other, otherKind] of kindOf) {
      if (kind === otherKind) continue
      expect(names[n - 1]!.roman, `${n} and ${other}`).not.toBe(names[other - 1]!.roman)
      expect(plain(names[n - 1]!.meaning), `${n} and ${other}`).not.toBe(plain(names[other - 1]!.meaning))
    }
})

test('a name is left out when copies of the text differ on it, or its meaning gives the name away', () => {
  for (const n of kindOf.keys()) {
    const { meaning, roman, other } = names[n - 1]!
    expect(other, `${n}`).toBeUndefined()
    expect(meaning.toLowerCase().normalize('NFC').startsWith(roman.replace(/ḥ$/, '').normalize('NFC')), `${n}`).toBe(false)
  }
})

test('a round has five names, and three choices of different kinds for each', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const round = makeRound(questions, names, [], new Set(), steady(seed))
    expect(round).toHaveLength(ROUND)
    expect(new Set(round.map(({ answer }) => kindOf.get(answer.n))).size).toBe(ROUND)
    for (const { answer, options } of round) {
      expect(options).toContain(answer)
      expect(new Set(options.map(({ n }) => kindOf.get(n))).size).toBe(3)
    }
  }
})

test('missed names come back first, and others are new until all have been asked', () => {
  const missed = [41, 287]
  const asked = new Set([...kindOf.keys()].filter((n) => ![90, 86, 87].includes(n)))
  const round = makeRound(questions, names, missed, asked, steady(7)).map(({ answer }) => answer.n)
  expect(round.sort((a, b) => a - b)).toEqual([41, 86, 87, 90, 287])
  expect(makeRound(questions, names, [], new Set(kindOf.keys()), steady(7))).toHaveLength(ROUND)
})

test('the kinds stay marked as unreviewed until Somesh approves them', () => {
  expect(questions.review).toBe('unreviewed')
})
