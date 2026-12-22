import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { countSyllables } from '../../app/lib/sanskrit'
import { addBreaks } from '../../tools/books/add-breaks'
import { readChapter } from '../../tools/books/format'

const file = (path: string) => readFileSync(new URL(`../../content/${path}`, import.meta.url), 'utf8')
const printed = (n: number) => file(`books/devi-mahatmyam/1/${n}.txt`)
const chapter = (n: number) => readChapter(printed(n))

/** Verses whose metre or length is unusual in the source as well. Anything else is a slip. */
const UNUSUAL = ['1.71', '2.1']

test('every half verse of the Devi Mahatmyam has a length its metre allows', () => {
  const wrong: string[] = []
  for (let n = 1; n <= 13; n++)
    for (const { number, prose, lines } of chapter(n))
      if (!prose && !UNUSUAL.includes(`${n}.${number}`))
        for (const line of lines) if (![16, 22, 24, 28].includes(countSyllables(line))) wrong.push(`${n}.${number}: ${line}`)
  expect(wrong).toEqual([])
})

test('only the verse that the source leaves out is missing from the Devi Mahatmyam', () => {
  const missing: string[] = []
  const last = [78, 70, 44, 38, 79, 20, 26, 61, 39, 27, 51, 38, 17]
  last.forEach((count, c) => {
    const numbers = new Set(chapter(c + 1).map(({ number }) => number))
    for (let v = 1; v <= count; v++) if (!numbers.has(String(v))) missing.push(`${c + 1}.${v}`)
  })
  expect(missing).toEqual(['9.10'])
})

test('every line of the Devi Mahatmyam has word breaks and every verse a meaning', () => {
  for (let n = 1; n <= 13; n++) {
    const bare = printed(n).trim().split(/\n\s*\n/).map((block) => block.split('\n')).filter((rows) => !rows[0]!.startsWith('> '))
      .filter((rows) => {
        const lines = rows.filter((row) => !/^(\d|[@~+=] )/.test(row))
        return rows.filter((row) => row.startsWith('+ ')).length !== lines.length || !rows.some((row) => row.startsWith('= '))
      })
    expect(bare.map((rows) => `${n}.${rows[0]}`)).toEqual([])
  }
})

test('the words of the Devi Mahatmyam join into the printed lines, and the chapters are up to date with their drafts', () => {
  for (let n = 1; n <= 13; n++) expect(addBreaks(printed(n), file(`drafts/devi-mahatmyam/${n}.txt`))).toEqual({ text: printed(n), problems: [] })
})
