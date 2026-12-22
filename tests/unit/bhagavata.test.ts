import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { chapterName } from '../../app/books/names'
import { CHAPTERS, keepStudy, readPage } from '../../tools/books/bhagavata'
import { readChapter } from '../../tools/books/format'
import { addStudy, breakRow, readDraft } from '../../tools/books/study'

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

const root = new URL('../../content/books/bhagavata/', import.meta.url)

test('a chapter has a meaning for every verse or for none', () => {
  let ready = 0
  for (const [b, count] of CHAPTERS.entries())
    for (let c = 1; c <= count; c++) {
      const numbered = readChapter(readFileSync(new URL(`${b + 1}/${c}.txt`, root), 'utf8')).filter(({ number }) => number)
      const done = numbered.filter(({ meaning }) => meaning).length
      expect([0, numbered.length], `${b + 1}/${c}`).toContain(done)
      if (done) ready++
    }
  expect(ready).toBeGreaterThanOrEqual(36)
})

test('words get into a chapter only when they join into the printed line', () => {
  expect(breakRow('śirasi dhehi naḥ śrīkaragraham', 'śirasi dhehi naḥ śrī+kara+graham')).toBe('+ śirasi dhehi naḥ śrīkara-graham | śirasi dhehi naḥ śrī+kara+graham')
  // The source left the two words in the middle unjoined.
  expect(breakRow('nṛpaḥ uvāca tat', 'nṛpaḥ uvāca tat')).toMatch(/\| nṛpaḥ uvāca tat$/)
  expect(() => breakRow('na khalu gopīkānandano bhavān', 'na khalu gopikā+nandanaḥ bhavān')).toThrow('the words give')
})

test('a draft puts in its meanings, and a new run of the converter keeps them', () => {
  const chapter = '1\nna khalu gopikānandano bhavān\n\n> iti\n'
  const { text, problems } = addStudy(chapter, readDraft('1\n+ na khalu gopikā+nandanaḥ bhavān\n= You are not only the son of a gopī.\n# a note'))
  expect(problems).toEqual([])
  expect(readChapter(text)[0]).toMatchObject({ meaning: 'You are not only the son of a gopī.', breaks: { 0: { words: 'na khalu gopikā+nandanaḥ bhavān' } } })
  expect(keepStudy(chapter, text)).toBe(text)
})
