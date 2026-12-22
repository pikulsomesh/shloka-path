import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { BookInfo } from '../../content/books.types'
import { readChapter } from '../../tools/books/format'
import { detailedAt } from '../../app/books/detailed'
import { cleanLine, numberIn, parseXml, readChapterNode, type Node } from '../../tools/books/mahabharata'

const root = new URL('../../content/books/mahabharata/', import.meta.url)
const info: BookInfo = JSON.parse(readFileSync(new URL('book.json', root), 'utf8'))
const chapter = (id: string) => readChapter(readFileSync(new URL(`${id}.txt`, root), 'utf8'))
const read = (xml: string, number = 1) => readChapterNode(parseXml(`<div>${xml}</div>`).children[0] as Node, number)

test('all eighteen books are here, with every chapter of the source that has a text', () => {
  expect(info.divisions.map(({ id }) => readdirSync(new URL(`${id}/`, root)).length)).toEqual([260, 103, 313, 78, 196, 122, 200, 101, 66, 18, 27, 375, 274, 118, 41, 9, 3, 6])
  for (const lost of ['3/109', '3/110', '7/15', '7/137', '7/138']) {
    expect(existsSync(new URL(`${lost}.txt`, root)), lost).toBe(false)
    expect(info.divisions[Number(lost.split('/')[0]) - 1]!.note).toContain(lost.split('/')[1])
  }
})

test('each book is followed by the one that its closing line names', () => {
  expect(info.divisions.slice(13, 16).map(({ title }) => title)).toEqual(['Āśvamedhika Parva', 'Āśramavāsika Parva', 'Mausala Parva'])
  expect(chapter('15/1').at(-1)!.lines[0]).toContain('āśramavāsikaparvaṇi')
  expect(chapter('16/1').at(-1)!.lines[0]).toContain('mausalaparvaṇi')
})

test('the Gītā and the Viṣṇu Sahasranāma lead to the texts with word breaks', () => {
  const [bhishma, anushasana] = [info.divisions[5]!, info.divisions[12]!]
  expect(bhishma.chapters.filter(({ detailed }) => detailed).map(({ id, detailed }) => `${id} ${detailed}`)).toEqual(Array.from({ length: 18 }, (_, i) => `${i + 25} gita-${i + 1}`))
  expect(detailedAt(bhishma.chapters.find(({ id }) => id === '36')!)).toBe('#/read/gita-12-1')
  expect(detailedAt({ detailed: 'gita-19' })).toBeUndefined()
  expect(chapter('6/25').find(({ number }) => number === '1')!.lines[0]).toBe('dharmakṣetre kurukṣetre samavetā yuyutsavaḥ')
  expect(anushasana.chapters.find(({ detailed }) => detailed)).toMatchObject({ id: '254', detailed: 'vsn-names' })
  expect(chapter('13/254').some(({ lines }) => lines[0]!.includes('viśvaṃ viṣṇurvaṣaṭkāro'))).toBe(true)
})

test('verses come out with their speakers, and quarters of a longer metre are joined', () => {
  const { verses } = read(`
    <lg xml:id="vana-3-1-0"><l xml:id="vana-3-1-1x" rend="speak">वैशम्पायन उवाच । </l></lg>
    <lg xml:id="vana-3-1-1" type="anuṣṭubh"><l>एवं द्यूतजिताः पार्थाः कोपिताश्च दुरात्मभिः ।</l><l>धार्तराष्ट्रैः सहामात्यैर्निकृत्या द्विजसत्तम ॥</l></lg>
    <lg xml:id="vana-3-1-2"><l><seg n="a">वासांसि जीर्णानि यथा विहा- </seg><seg n="b">य नवानि गृह्णाति नरोऽपराणि ।</seg></l></lg>
    <p> इति श्रीमन्महाभारते अरण्यपर्वणि प्रथमोऽध्यायः ॥ 1 ॥ </p>`)
  expect(verses).toEqual([
    { number: '1', speaker: 'vaiśampāyana uvāca', lines: ['evaṃ dyūtajitāḥ pārthāḥ kopitāśca durātmabhiḥ', 'dhārtarāṣṭraiḥ sahāmātyairnikṛtyā dvijasattama'] },
    { number: '2', lines: ['vāsāṃsi jīrṇāni yathā vihāya navāni gṛhṇāti naro’parāṇi'] },
    { prose: true, lines: ['iti śrīmanmahābhārate araṇyaparvaṇi prathamo’dhyāyaḥ'] },
  ])
})

test('a verse that was not taken apart is divided at the numbers of the typists', () => {
  const { verses } = read('<lg xml:id="virata-4-63-38"><l>इत्युक्तो देवराजस्तु ॥ 4-63-39a[अश्वत्थामा ततोऽभ्येत्य ।</l><l>4-63-39b समेतान्सर्वपाण्डवान् ॥</l></lg>', 63)
  expect(verses.map(({ number, lines }) => [number, lines.length])).toEqual([['38', 1], ['39', 2]])
  expect(['4-63-39a', '109a', '1-64a-17x', '3-20213x', '7--24-22x'].map((mark, i) => numberIn(mark, [63, 173, 64, 202, 24][i]!))).toEqual(['39', '109', '17a', '13', '22'])
})

test('missing letters are reported and other marks of the print are taken out', () => {
  expect(read('<lg xml:id="a-1-1-8"><l>***न्त्येवं न विन्दामि ॥</l></lg>').broken).toEqual(['8'])
  expect(cleanLine('देवीं सरस्वतीं चैव(व्यासं) ततो')).toBe('देवीं सरस्वतीं चैव  ततो')
  expect(cleanLine('न शक्नुवन्ति ते (ये) सर्वे')).toBe('न शक्नुवन्ति ते सर्वे')
  expect(cleanLine('राजेनद््र षट््सु')).toBe('राजेन्द्र षट्सु')
})

test('five well-known parts have an English meaning for every verse, the same as in the file it was written in', () => {
  const span = (book: number, first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => `${book}/${first + i}`)
  const wanted = [...span(3, 49, 77), ...span(3, 294, 300), ...span(3, 312, 315), ...span(5, 33, 46)]
  expect(info.divisions.flatMap(({ id, chapters }) => chapters.filter(({ meanings }) => meanings).map((each) => `${id}/${each.id}`))).toEqual(wanted)
  for (const where of wanted) {
    const verses = chapter(where).filter(({ prose }) => !prose)
    const rows = readFileSync(new URL(`../../content/sources/mahabharata/meanings/${where.replace('/', '-')}.txt`, import.meta.url), 'utf8').trim().split('\n')
    expect(verses.map(({ meaning }) => meaning), where).toEqual(rows.map((row) => row.replace(/^\S+ = /, '')))
  }
})
