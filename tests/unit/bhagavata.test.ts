import { existsSync, readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { chapterName } from '../../app/books/names'
import { CHAPTERS, readPage } from '../../tools/books/bhagavata'

const page = (text: string) => readPage(`{{header}}\n<poem>\n${text}\n</poem>`).verses

test('the Bhagavatam has all of its 335 chapters', () => {
  expect(CHAPTERS.reduce((sum, n) => sum + n)).toBe(335)
  for (const [b, count] of CHAPTERS.entries()) {
    const folder = new URL(`../../content/books/bhagavata/${b + 1}/`, import.meta.url)
    expect(existsSync(folder) && readdirSync(folder).length, `book ${b + 1}`).toBe(count)
  }
})

test('a page gives verses with their speaker, without the notes on the metre', () => {
  expect(page('श्रीशुक उवाच ।\n(अनुष्टुप्)\nवरीयान् एष ते प्रश्नः कृतो लोकहितं नृप ।\nआत्मवित् सम्मतः पुंसां श्रोतव्यादिषु यः परः ॥ १ ॥')).toEqual([
    { number: '1', speaker: 'śrīśuka uvāca', lines: ['varīyān eṣa te praśnaḥ kṛto lokahitaṃ nṛpa', 'ātmavit sammataḥ puṃsāṃ śrotavyādiṣu yaḥ paraḥ'] },
  ])
})

test('two verses under one number are taken apart, and a word broken after "dr" is joined', () => {
  const line = 'सजूरिन्द्रे ण पञ्चाशद्देवास्ते मरुतोऽभवन् ।\n'
  const verses = page(`${line}${line}१ ॥\n${line}${line}${line}${line}३ ॥\n`)
  expect(verses.map(({ number }) => number)).toEqual(['1', '2', '3'])
  expect(verses[0]!.lines[0]).toMatch(/^sajūrindreṇa /)
})

test('a chapter of a numbered part is named so that the two numbers stay apart', () => {
  const chapters = ['5', '29'].map((id) => ({ id }))
  const named = (title: string, id: string) => chapterName({ id }, { id: '1', title, chapters })
  expect(named('Book 10', '29')).toBe('Book 10, chapter 29')
  expect(named('Bāla Kāṇḍa', '5')).toBe('Bāla Kāṇḍa 5')
})
