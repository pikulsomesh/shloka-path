// Work list and import for the meanings of the long books in other languages.
//   node tools/book-translations.ts todo hi [book] > todo.tsv   what is missing, or whose English has changed
//   node tools/book-translations.ts add hi done.tsv             puts translations in, and drops those whose English is gone
// Columns of the first: book, address, Sanskrit, English. Of the second: book, address, translation.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import type { BookMeanings } from '../app/books/meanings.svelte.ts'
import { nameOfBlock } from '../app/books/name-of-block.ts'
import { fingerprint } from '../app/meanings/fingerprint.ts'
import type { BookInfo } from '../content/books.types.ts'
import { readChapter } from './books/format.ts'

const root = 'content/book-meanings'

/** Every English meaning in a book, in reading order. */
export function englishOfBook(book: string): { address: string; sanskrit: string; english: string }[] {
  const folder = `content/books/${book}`
  const { divisions } = JSON.parse(readFileSync(`${folder}/book.json`, 'utf8')) as BookInfo
  const seen = new Set<string>()
  return divisions.flatMap(({ id: division, chapters }) => chapters.flatMap(({ id: chapter }) =>
    readChapter(readFileSync(`${folder}/${division}/${chapter}.txt`, 'utf8')).flatMap(({ speaker, lines, meaning }, i, blocks) => {
      if (!meaning) return []
      const address = `${division}/${chapter}/${nameOfBlock(blocks, i)}`
      if (seen.has(address)) throw new Error(`Two verses at ${book}/${address}`)
      seen.add(address)
      return [{ address, sanskrit: [speaker, ...lines].filter(Boolean).join(' / '), english: meaning }]
    })))
}

const pathOf = (language: string, book: string) => `${root}/${language}/${book}.json`
export const bookTranslations = (language: string, book: string): BookMeanings =>
  existsSync(pathOf(language, book)) ? (JSON.parse(readFileSync(pathOf(language, book), 'utf8')) as BookMeanings) : {}
const bookIds = () => readdirSync('content/books', { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name)

function add(language: string, file: string) {
  const given = new Map<string, Map<string, string>>()
  for (const row of readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
    const [book, address, translation, ...rest] = row.split('\t')
    if (!translation || rest.length) throw new Error(`Not three columns: ${row}`)
    given.set(book!, (given.get(book!) ?? new Map()).set(address!, translation.trim()))
  }
  mkdirSync(`${root}/${language}`, { recursive: true })
  for (const [book, translations] of given) {
    const before = bookTranslations(language, book)
    const rows = englishOfBook(book).flatMap(({ address, english }) => {
      const of = fingerprint(english)
      const old = before[address]
      const translation = translations.get(address) ?? (old?.[0] === of ? old[1] : undefined)
      translations.delete(address)
      return translation ? [`${JSON.stringify(address)}:${JSON.stringify([of, translation])}`] : []
    })
    if (translations.size) throw new Error(`No such verse with a meaning in ${book}: ${[...translations.keys()].slice(0, 5).join(', ')}`)
    // One verse on a line, so that changes are easy to see.
    writeFileSync(pathOf(language, book), `{\n${rows.join(',\n')}\n}\n`)
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [command, language, last] = process.argv.slice(2)
  if (command === 'add' && language && last) add(language, last)
  else if (command === 'todo' && language) {
    for (const book of last ? [last] : bookIds()) {
      const done = bookTranslations(language, book)
      for (const { address, sanskrit, english } of englishOfBook(book))
        if (done[address]?.[0] !== fingerprint(english)) console.log([book, address, sanskrit, english].join('\t'))
    }
  } else throw new Error('Use: node tools/book-translations.ts todo <language> [book], or add <language> <file>')
}
