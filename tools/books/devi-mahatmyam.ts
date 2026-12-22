// Makes content/books/devi-mahatmyam from the saved Wikisource pages: node tools/books/devi-mahatmyam.ts
// Typing slips are listed in content/corrections/devi-mahatmyam.json and corrected here, so the saved pages stay as they were.
// Word breaks and meanings come from content/drafts/devi-mahatmyam. Nothing in the chapter files is edited by hand.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { addBreaks } from './add-breaks.ts'
import { chapterText, convertPage, plainText } from './wikisource.ts'

const FIRST = 81 // The Devi Mahatmyam is chapters 81 to 93 of the Markandeya Purana.
const root = new URL('../../', import.meta.url)
const { pages } = JSON.parse(readFileSync(new URL('content/sources/devi-mahatmyam/pages.json', root), 'utf8')) as { pages: { text: string }[] }
interface Correction { chapter: number, verse: string, source: string, printed: string }
const corrections: Correction[] = JSON.parse(readFileSync(new URL('content/corrections/devi-mahatmyam.json', root), 'utf8'))

const DIGITS = '०१२३४५६७८९'
const digits = (text: string) => text.replace(/[०-९]/g, (digit) => String(DIGITS.indexOf(digit)))

const chapters: string[][] = [[]]
for (const { text } of pages)
  for (const raw of digits(plainText(text)).split('\n')) {
    const row = raw.trim()
    // Headings, numbers of chapters, links and notes. The text itself has either bars or no digits.
    if (!/[ऄ-ह]/.test(row) || /ध्यायः ?- ?\d+|टिप्पण|अग्रिमः|देवीमाहात्म्यम्$/.test(row)) continue
    chapters.at(-1)!.push(row)
    if (/^इति श्रीमार्कण्डेय/.test(row)) chapters.push([])
  }
if (chapters.pop()!.some((row) => /॥/.test(row)) || chapters.length !== 13) throw new Error(`Found ${chapters.length} chapters`)

const problems: string[] = []
const used = new Set<Correction>()
chapters.forEach((rows, c) => {
  const chapter = c + 1
  let text = rows
    .join('\n')
    .replace(new RegExp(`${FIRST + c} ?\\. ?(?=\\d)`, 'g'), '')
    // A quarter verse on a row of its own goes together with the next one.
    .replace(/-\n(?=[ऄ-ह])/g, '')
    .replace(/([रयल]्)\n(?=[ऄ-ह])/g, '$1')
    .replace(/्\n(?=[अ-औ])/g, '्\u0001')
    .replace(/(?<![।॥\d]\s*|उवाच|वाच|ऊचुः)\n(?!इति श्रीमार्क)/g, ' ')
    .replace(/-/g, '')
    // The page leaves a space after the visarga inside a word.
    .replace(/(दुः|निः) (?=ख|श्वास|शेष|सह|स्व[नप]|सृत)|(च्चैः) (?=श्रव)|(कौशाम्भः) (?=क्षरिके)|(न्तः) (?=स्मिता)/g, '$1$2$3$4')
  const vowels: Record<string, string> = { अ: '', आ: 'ा', इ: 'ि', ई: 'ी', उ: 'ु', ऊ: 'ू', ऋ: 'ृ', ए: 'े', ऐ: 'ै', ओ: 'ो', औ: 'ौ' }
  text = text.replace(/्\u0001([अ-औ])/g, (_, vowel: string) => vowels[vowel]!)
  // Each verse ends with its number, so a correction is looked for between the number before it and its own.
  for (const correction of corrections.filter((entry) => entry.chapter === chapter)) {
    const end = correction.verse === 'end' ? text.length : text.search(new RegExp(`॥ ?${correction.verse} ?॥`))
    const start = correction.verse === 'end' ? text.lastIndexOf('॥') : text.lastIndexOf('॥', end - 1) + 1
    const part = text.slice(start, end)
    if (end < 0 || part.split(correction.source).length !== 2) throw new Error(`${chapter}.${correction.verse}: "${correction.source}" is not there once in: ${part}`)
    text = text.slice(0, start) + part.replace(correction.source, correction.printed) + text.slice(end)
    used.add(correction)
  }
  const { verses, problems: found } = convertPage(text)
  problems.push(...found.map((problem) => `${chapter}: ${problem}`))
  // Chapter 10 ends with half a verse that has no number.
  const numbers = verses.filter(({ prose, lines, number }) => !prose && lines.length && !(chapter === 10 && !number)).map(({ number }) => number)
  numbers.forEach((number, n) => {
    const before = Number(numbers[n - 1] ?? 0)
    const left = corrections.some((entry) => entry.chapter === chapter && !entry.printed && entry.verse === String(before + 1))
    if (Number(number) !== before + 1 && !(left && Number(number) === before + 2)) problems.push(`${chapter}: verse ${before + 1} is followed by the number ${number}`)
  })
  const folder = new URL('content/books/devi-mahatmyam/1/', root)
  mkdirSync(folder, { recursive: true })
  const draft = readFileSync(new URL(`content/drafts/devi-mahatmyam/${chapter}.txt`, root), 'utf8')
  const { text: whole, problems: breaks } = addBreaks(chapterText(verses), draft)
  problems.push(...breaks.map((problem) => `${chapter}: ${problem}`))
  writeFileSync(new URL(`${chapter}.txt`, folder), whole)
  console.log(chapter, numbers.length, 'verses')
})
if (used.size !== corrections.length) throw new Error('A correction names a chapter that does not exist')
if (problems.length) {
  console.error(problems.join('\n'))
  process.exitCode = 1
}
