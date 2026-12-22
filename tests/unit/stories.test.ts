import { expect, test } from 'vitest'
import { loadStories } from '../../app/stories/stories'
import { names, texts } from '../../app/lib/text'
import simple from '../../content/simple/vsn.json'

const { stories } = await loadStories()

test('each story has its own address, names that exist, a source and a text', () => {
  expect(new Set(stories.map(({ id }) => id)).size).toBe(stories.length)
  for (const { id, title, names: own, text, source } of stories) {
    expect(id).toMatch(/^[a-z-]+$/)
    expect(title, id).toBeTruthy()
    expect(own.length, id).toBeGreaterThan(0)
    for (const n of own) expect(names[n - 1]?.n, `${id}, name ${n}`).toBe(n)
    expect(text.length, id).toBeGreaterThan(1)
    expect(source.work, id).toMatch(/Purāṇa|Mahābhārata|Rāmāyaṇa/)
    expect(source.place, id).toMatch(/^(Told in )?Book \d+, /)
    for (const part of text) expect(part, id).toMatch(/^\S.*\S$/)
  }
})

test('every verse of names has a simple meaning, and nothing else has one', () => {
  const verses = texts.find(({ id }) => id === 'vsn')!.verses.filter(({ id }) => id.startsWith('vsn-names-'))
  expect(Object.keys(simple.verses).sort()).toEqual(verses.map(({ id }) => id).sort())
})

test('simple meanings keep to short sentences', () => {
  for (const [id, text] of Object.entries(simple.verses))
    for (const sentence of text.split(/(?<=[.?!])\s/)) expect(sentence.split(' ').length, `${id}: ${sentence}`).toBeLessThanOrEqual(20)
})
