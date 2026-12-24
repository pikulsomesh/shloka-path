import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { findVerse } from '../../app/lib/text'
import { toDevanagari, toRoman } from '../../app/lib/sanskrit'
import type { BookInfo } from '../../content/books.types'
import { readChapter } from '../../tools/books/format'
import { books } from '../../app/books/list'
import { packBook, packMeanings } from '../../tools/books/pack'
import { addMeanings } from '../../tools/books/padma-purana'

const root = new URL('../../content/books/', import.meta.url)
const read = (path: string) => readFileSync(new URL(path, root), 'utf8')
const ids = readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)

test('a chapter file gives verses, speakers and prose', () => {
  expect(readChapter('1\n@ sūta uvāca\nekā\ndvitīyā\n\n> iti\n\ntṛtīyā\n')).toEqual([
    { number: '1', speaker: 'sūta uvāca', lines: ['ekā', 'dvitīyā'] },
    { prose: true, lines: ['iti'] },
    { lines: ['tṛtīyā'] },
  ])
})

test('chapters are packed into files that stay within one division', () => {
  const chapters = ['1', '2', '3'].map((id) => ({ id }))
  const info = { id: 'x', divisions: [{ id: 'a', title: 'A', chapters }, { id: 'b', title: 'B', chapters }] } as unknown as BookInfo
  const long = `1\n${'a'.repeat(120_000)}\n`
  const { index, files } = packBook(info, (division) => (division === 'a' ? long : '1\na\n'))
  expect(Object.keys(files)).toEqual(['a-01', 'a-02', 'a-03', 'b-01'])
  expect(Object.keys(files['b-01']!)).toEqual(['b/1', 'b/2', 'b/3'])
  expect(index.divisions[1]!.chapters[2]).toEqual({ id: '3', file: 'b-01', verses: 1 })
})

test('translated meanings are packed in files that match those of the chapters', () => {
  const files = { 'a-01': { 'a/1': [], 'a/2': [] }, 'a-02': { 'a/3': [] }, 'b-01': { 'b/1': [] } }
  expect(packMeanings(files, { 'a/1/1': 'one', 'a/2/x0': 'two', 'b/1/5-2': 'three' })).toEqual({ 'a-01': { 'a/1/1': 'one', 'a/2/x0': 'two' }, 'b-01': { 'b/1/5-2': 'three' } })
})

test('a part offered by itself is on the list with its own size and address', () => {
  const whole = books.find(({ id, division }) => id === 'ramayana' && !division)!
  const part = books.find(({ id, division }) => id === 'ramayana' && division === '5')!
  expect(part).toMatchObject({ title: 'Sundara Kāṇḍa', href: '#/book/ramayana/5' })
  expect(whole.href).toBe('#/book/ramayana')
  expect(part.chapters).toBeLessThan(whole.chapters)
  expect(part.bytes).toBeLessThan(whole.bytes)
})

test.for(ids)('%s names its source, licence and edition, and lists every chapter file once', (id) => {
  const info: BookInfo = JSON.parse(read(`${id}/book.json`))
  expect(info.source && info.licence && info.edition && info.title && info.about).toBeTruthy()
  expect(info.source).not.toMatch(/sanskritdocuments/i)
  const listed = info.divisions.flatMap((division) => division.chapters.map((chapter) => `${division.id}/${chapter.id}`))
  expect(new Set(listed).size).toBe(listed.length)
  const files = readdirSync(new URL(`${id}/`, root), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((folder) => readdirSync(new URL(`${id}/${folder.name}/`, root)).map((file) => `${folder.name}/${file.replace(/\.txt$/, '')}`))
  expect(files.toSorted()).toEqual(listed.toSorted())
  for (const { detailed } of info.divisions.flatMap((division) => division.chapters))
    // The Mahābhārata names all chapters of the Gītā. Their links appear as soon as each chapter is in the app.
    if (detailed && !(id === 'mahabharata' && /^gita-([1-9]|1[0-8])$/.test(detailed))) expect(findVerse(`${detailed}-1`), detailed).toBeTruthy()
})

const isSanskrit = (id: string) => ((JSON.parse(read(`${id}/book.json`)) as BookInfo).language ?? 'sa') === 'sa'

test.for(ids.filter(isSanskrit))('%s holds clean text that survives a change of script', (id) => {
  const info: BookInfo = JSON.parse(read(`${id}/book.json`))
  const wrong: string[] = []
  for (const division of info.divisions)
    for (const chapter of division.chapters) {
      const where = `${division.id}/${chapter.id}`
      const verses = readChapter(read(`${id}/${where}.txt`))
      if (!verses.length) wrong.push(`${where} is empty`)
      for (const { number, speaker, lines } of verses)
        for (const line of [...(speaker ? [speaker] : []), ...lines])
          if (!/^\S+( \S+)*$/.test(line) || /[^aāiīuūṛṝḷeokgṅcjñṭḍṇtdnpbmyrlvśṣshṃḥḻ\ua8f3’ \u0310\u0951\u0952\u1cda]/.test(line) || line !== line.normalize('NFC') || toRoman(toDevanagari(line)) !== line)
            wrong.push(`${where}, verse ${number ?? '?'}: ${line}`)
    }
  expect(wrong.slice(0, 20)).toEqual([])
})

test('the meanings of a Padma Purāṇa chapter stay with their verses', () => {
  const verses = [{ number: '1', lines: ['a'] }, { lines: ['b'] }, { number: '2', lines: ['c'] }, { prose: true as const, lines: ['iti'] }]
  expect(addMeanings(verses, '1 = One.\n1+ = Between.\n2 = Two.\n', '6-1').map(({ meaning }) => meaning)).toEqual(['One.', 'Between.', 'Two.', undefined])
  expect(() => addMeanings(verses, '1 = One.\n2 = Two.\n', '6-1')).toThrow('verse 1+')
  expect(() => addMeanings(verses, '1 = One.\n1+ = Between.\n2 = Two.\n3 = Three.\n', '6-1')).toThrow('left over')
})
