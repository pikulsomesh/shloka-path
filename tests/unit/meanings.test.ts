import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { namesOf, texts } from '../../app/lib/text'
import nameData from '../../content/texts/vsn/names.data.json'
import type { Meanings } from '../../content/types'

const folder = new URL('../../content/meanings/en/', import.meta.url)
const read = (id: string) => JSON.parse(readFileSync(new URL(`${id}.json`, folder), 'utf8')) as Meanings

test.for(texts)('$id: every verse has a meaning and an explanation', ({ id, verses }) => {
  expect(existsSync(new URL(`${id}.json`, folder)), `content/meanings/en/${id}.json is missing`).toBe(true)
  const written = read(id)
  for (const verse of verses) {
    expect(verse.meaning || written.verses[verse.id]?.meaning, `the meaning of ${verse.id}`).toBeTruthy()
    expect(written.verses[verse.id]?.explanation, `the explanation of ${verse.id}`).toBeTruthy()
  }
  const ids = new Set(verses.map((verse) => verse.id))
  expect(Object.keys(written.verses).filter((key) => !ids.has(key)), 'verses that do not exist').toEqual([])
})

test.for(texts)('$id: every word that is not a name has a meaning', ({ verses }) => {
  const without = verses.flatMap((verse) =>
    verse.lines.flatMap((line) => line.words.filter((word) => !word.name && !word.meaning).map((word) => `${verse.id}: ${word.form}`)),
  )
  expect(without).toEqual([])
})

test.for(['vsn', 'lsn'])('%s: every one of the thousand names is explained', (id) => {
  const written = read(id).names!
  expect(Object.keys(written).map(Number)).toEqual(namesOf(id).map((name) => name.n))
  for (const [n, { explanation }] of Object.entries(written)) expect(explanation, n).toBeTruthy()
})

test('where the open data has another word, the explanation of the name says so', () => {
  const written = read('vsn').names!
  const silent = nameData.filter((name) => 'other' in name && !written[name.n]?.uncertain).map((name) => name.n)
  expect(silent).toEqual([])
})

test('where the division of a Lalitā name is in doubt, its explanation says so', () => {
  const written = read('lsn').names!
  const doubtful = texts.find(({ id }) => id === 'lsn')!.verses.flatMap((verse) => verse.lines.flatMap((line) => line.words)).filter((word) => word.name && word.confidence !== 'high')
  expect(doubtful.length).toBeGreaterThan(30)
  expect(doubtful.filter(({ name }) => !written[name!]?.uncertain).map(({ name }) => name)).toEqual([])
})

test('no meaning is empty or holds stray marks', () => {
  for (const file of readdirSync(folder)) {
    const { verses, names: own = {} } = read(file.replace('.json', ''))
    for (const [key, entry] of [...Object.entries(verses), ...Object.entries(own)])
      for (const text of Object.values(entry)) expect(text, `${file}, ${key}`).toMatch(/^\S(.*\S)?$/)
  }
})
