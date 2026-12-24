import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { BookInfo } from '../../content/books.types.ts'
import { readChapter } from '../../tools/books/format.ts'
import { couplets, ending, pages, rows, settle, skandha, withMeanings, withNumberedMeanings, write } from '../../tools/books/odia-wikisource.ts'

const letters = (text: string) => text.replace(/[^\u0b00-\u0b65\u0b70-\u0b7f]/g, '')
const book = (id: string): BookInfo => JSON.parse(readFileSync(`content/books/${id}/book.json`, 'utf8'))
const chapters = (id: string) =>
  book(id).divisions.map((division) => division.chapters.map((chapter) => readFileSync(`content/books/${id}/${division.id}/${chapter.id}.txt`, 'utf8')))

describe('the two Odia books', () => {
  it('reads the ends of lines, whatever bars and digits they have', () => {
    expect(ending('କ ଖ ॥ ୨୩')).toEqual({ text: 'କ ଖ', closed: true, number: '23' })
    expect(ending('କ ଖ ॥ ४० ॥')).toEqual({ text: 'କ ଖ', closed: true, number: '40' })
    expect(ending('କ ଖ ।')).toEqual({ text: 'କ ଖ', closed: false })
  })

  it('mends a wrong number, keeps a gap and never gives a number twice', () => {
    const report = { slips: [] as string[], jumps: [] as string[] }
    expect(settle([1, 2, 33, 4, 5, undefined, 7, 9, 10, 11, 11, 12], report)).toEqual(['1', '2', '3', '4', '5', '6', '7', '9', '10', '11', '11a', '12'])
    expect(report.slips).toHaveLength(1)
    expect(report.jumps).toHaveLength(2)
  })

  it('places a meaning under a couplet without a number, and stops when one is missing or has no couplet', () => {
    const blocks = [{ number: '1', lines: ['a'] }, { lines: ['b'] }, { lines: ['c'] }, { number: '2', lines: ['d'] }, { prose: true as const, lines: ['end'] }]
    expect(withNumberedMeanings(blocks, '1 A\n1+1 B\n1+2 C\n2 D', 'x').map((block) => block.meaning)).toEqual(['A', 'B', 'C', 'D', undefined])
    expect(() => withNumberedMeanings(blocks, '1 A\n1+1 B\n2 D', 'x')).toThrow('no meaning for 1+2;')
    expect(() => withNumberedMeanings(blocks, '1 A\n1+1 B\n1+2 C\n2 D\n2+2 E', 'x')).toThrow('no couplet for 2+2')
  })

  it('has a meaning for every verse, and the meanings of the opening stand under their own lines', () => {
    const blocks = [...chapters('odia-bhagabata').flat(), ...chapters('lakshmi-purana').flat()].flatMap((text) => text.trim().split('\n\n'))
    expect(blocks.filter((block) => !block.startsWith('>') && !/^= ./m.test(block))).toEqual([])
    const opening = chapters('odia-bhagabata')[0]![0]!.split('\n\n')
    expect(opening[0]).toMatch(/ବାସୁଦେବାୟ\n= Om, /)
    expect(opening.find((block) => block.startsWith('ଗୋବିନ୍ଦ ଗୋବିନ୍ଦ ଗୋବିନ୍ଦ'))).toContain('= Govinda, Govinda, Govinda!')
  })

  it('has every letter of the source, in order', () => {
    const [lakshmi, , , ...skandhas] = pages()
    const own = (text: string) => letters(text.replace(/^[=~].*$/gm, ''))
    expect(own(chapters('lakshmi-purana')[0]!.join('\n'))).toBe(letters(rows(lakshmi!.text).join('')))
    const books = chapters('odia-bhagabata')
    expect(books).toHaveLength(13)
    skandhas.forEach((page, b) => {
      const source = rows(page.text)
      const list = source.findIndex((row) => row.includes('ଅର୍ଥଦୀପିକା'))
      const wanted = letters((list < 0 ? source : source.slice(0, list)).filter((row) => !row.startsWith('=') || /ଉବାଚ/.test(row)).map((row) => row.replace(/ାା(?=\s|$)/g, '')).join(''))
      const got = own(books[b]!.join('\n'))
      // Only a stray mark after a number, and one misspelt "said", may differ.
      expect(Math.abs(got.length - wanted.length), `book ${b + 1}`).toBeLessThanOrEqual(1)
      if (![6, 10, 12].includes(b + 1)) expect(got === wanted, `book ${b + 1}`).toBe(true)
    })
  })

  it('has files that match the converter, and one number for each couplet of a chapter', () => {
    const [lakshmi, , , ...skandhas] = pages()
    const report = { slips: [], unnumbered: 0, jumps: [], oneHalf: [], odd: [] }
    const made = skandhas.map((page, b) => skandha(b + 1, rows(page.text), report).map(write))
    const saved = chapters('odia-bhagabata')
    expect(saved.map((division) => division.length)).toEqual([19, 10, 33, 31, 26, 19, 15, 23, 24, 96, 32, 13, 4])
    expect(made.flat().every((text, i) => text === saved.flat()[i]!.replace(/^= .*\n/gm, ''))).toBe(true)
    for (const text of [...saved.flat(), ...chapters('lakshmi-purana').flat()]) {
      const numbers = readChapter(text).flatMap((verse) => verse.number ?? [])
      expect(new Set(numbers).size).toBe(numbers.length)
    }
    for (const id of ['odia-bhagabata', 'lakshmi-purana'])
      for (const division of book(id).divisions) expect(readdirSync(`content/books/${id}/${division.id}`)).toHaveLength(division.chapters.length)
    expect(existsSync('content/books/odia-bhagabata/14')).toBe(false)
    expect(withMeanings(couplets(rows(lakshmi!.text)), readFileSync('content/sources/odia/lakshmi-meanings.txt', 'utf8')).filter((block) => block.meaning)).toHaveLength(529)
  })
})
