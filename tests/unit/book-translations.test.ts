import { readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { bookTranslations, currentTranslations, englishOfBook } from '../../tools/book-translations'

const LETTERS: Record<string, RegExp> = { hi: /\p{Script=Devanagari}/u, or: /\p{Script=Oriya}/u }
const root = new URL('../../content/book-meanings/', import.meta.url)
const files = readdirSync(root).flatMap((language) => readdirSync(new URL(`${language}/`, root)).map((file) => [language, file.replace('.json', '')] as const))

test.for(files)('the meanings in %s of %s fit the book and are in one script', ([language, book]) => {
  const all = bookTranslations(language, book)
  const english = new Map(englishOfBook(book).map((verse) => [verse.address, verse.english]))
  for (const [address, [of, text]] of Object.entries(all)) {
    expect(english.has(address), `${book}/${address}`).toBe(true)
    expect(of, address).toMatch(/^[0-9a-z]+$/)
    expect(text.trim(), address).toBe(text)
    for (const letter of text.match(/\p{L}/gu) ?? []) expect(LETTERS[language]!.test(letter), `${address}: ${letter}`).toBe(true)
  }
})

test('every meaning of every book has an address of its own, also where a number stands twice', () => {
  const books = readdirSync('content/books', { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name)
  for (const book of books) expect(() => englishOfBook(book), book).not.toThrow()
  expect(englishOfBook('ramayana').filter(({ address }) => address.startsWith('1/28/21')).map(({ address }) => address)).toEqual(['1/28/21', '1/28/21-2'])
})

const COMPLETE = [['hi', 'devi-mahatmyam'], ['or', 'bhagavata'], ['or', 'devi-mahatmyam'], ['or', 'hanuman-chalisa'], ['or', 'lakshmi-purana'], ['or', 'mahabharata'], ['or', 'odia-bhagabata'], ['or', 'padma-purana'], ['or', 'ramayana'], ['or', 'ramcharitmanas'], ['or', 'salabega']] as const

test.for(COMPLETE)('every meaning is translated: %s of %s', ([language, book]) => {
  const done = currentTranslations(language, book)
  expect(englishOfBook(book).filter(({ address }) => !done[address]).map(({ address }) => address)).toEqual([])
})
