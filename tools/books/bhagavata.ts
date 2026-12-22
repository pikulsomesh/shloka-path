// Writes the Śrīmad Bhāgavatam in content/books/bhagavata from the pages saved from Sanskrit Wikisource.
//
//   node tools/books/bhagavata.ts <pages.jsonl.gz>
//
// It prints what it left out or read differently, and how the text compares with the second copy on the same site,
// which has seven of the twelve books.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { countSyllables, toDevanagari, toRoman } from '../../app/lib/sanskrit.ts'
import type { BookInfo } from '../../content/books.types.ts'
import type { BookVerse } from './format.ts'
import { chapterText, plainText, romanLine } from './wikisource.ts'

const OUT = new URL('../../content/books/bhagavata/', import.meta.url)
/** The traditional number of chapters in each of the twelve books: 335 in all. */
export const CHAPTERS = [19, 10, 33, 31, 26, 19, 15, 24, 24, 90, 31, 13]

const arabic = (text: string) => text.replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))

/** Typing slips that leave no doubt about the word that was meant. */
const mend = (text: string): string =>
  text
    .replace(/[\u200b-\u200f\ufeff\u00ad\u093a\u093c\u25cc]/g, '')
    .replace(/ॆ/g, 'े')
    .replace(/ॊ/g, 'ो')
    .replace(/श्र्र/g, 'श्र')
    .replace(/श्रृ/g, 'शृ')
    .replace(/(^|\s)क्शे/g, '$1क्षे')
    .replace(/ध्याऽयः/g, 'ऽध्यायः')
    .replace(/([ऀ-ॿ]):/g, '$1ः') // a colon typed for the visarga
    .replace(/([ा-ौ])\1/g, '$1')
    .replace(/््/g, '्')
    .replace(/ऽ[ \t]+(?=[क-ह])/g, 'ऽ') // the mark for a lost a stands before its word
    .replace(/(\S)[-–](?=[ऀ-ॿ])/g, '$1') // a word broken at the end of a printed row

/**
 * Some pages have a space after every "dr" and its vowel, also inside a word, such as "indre ṇa" for indreṇa.
 * This joins the places where the next letters cannot stand as a word of their own.
 */
const joinBroken = (line: string): string =>
  line
    .replace(/(ndri) (?=y)/g, '$1')
    .replace(/(dr(?:au|[aāiīuūeo])) (?=[ṣṇṅḥ]|śc|mb|rh)/g, '$1')
    .replace(/((?:^| )(?:upa)?dr[aāo]) (?=[kvṣ])/g, '$1')
    .replace(/(adrā|nidrā) (?=kṣam|kṣaṇ|pahṛ|vapa)/g, '$1')
    .replace(/(dr[aāiūe]) (?=(?:sya|syārthe|s|ka[mṃ]|kān|meṇa|jā|mataḥ|miti|mā|puṃ|haṇaṃ|vatkruddho)(?: |$)|stri|hādeva|jorāga|jaḥpra|mabhipra|pamani|ranādh|thavāji)/g, '$1')
    .replace(/(nidra) (?=yā(?: |$))/g, '$1')
    .replace(/(bhadra) (?=kāly|kālī)/g, '$1')

/**
 * Puts the meanings and word breaks of the old file into the new one, so that they outlive a new run of this program.
 * Breaks stay only with a line that has not changed. Both are written by tools/books/study.ts and dcs-breaks.ts.
 */
export function keepStudy(chapter: string, old: string): string {
  const breaks = new Map<string, string>()
  const meanings = new Map<string, string>()
  for (const block of old.split(/\n\s*\n/)) {
    const rows = block.trim().split('\n')
    for (const [r, row] of rows.entries()) {
      if (row.startsWith('+ ')) breaks.set(rows[r - 1]!, row)
      if (row.startsWith('= ')) meanings.set(rows[0]!, row)
    }
  }
  const blocks = chapter.trim().split(/\n\s*\n/).map((block) => {
    const rows = block.split('\n')
    const meaning = /^\d/.test(rows[0]!) && meanings.get(rows[0]!)
    return [...rows.flatMap((row) => [row, ...(breaks.has(row) ? [breaks.get(row)!] : [])]), ...(meaning ? [meaning] : [])].join('\n')
  })
  return `${blocks.join('\n\n')}\n`
}

/** The lines that are corrected, from content/sources/bhagavata/corrections.tsv: chapter and verse, printed, corrected, why. */
export function readCorrections(file: string): Map<string, string> {
  const rows = file.trim().split('\n').map((row) => row.split('\t'))
  for (const row of rows) if (row.length !== 4) throw new Error(`Not a correction: ${row.join(' | ')}`)
  return new Map(rows.map(([at, printed, corrected]) => [`${at} ${printed}`, corrected!]))
}

const SPEAKER = /(uvāca|ovāca|ūcuḥ|ocuḥ|ūcatuḥ|ocatuḥ)$/
const CLOSING = /^(iti|ityaṃ?) śr[īi] ?m ?ad ?bhāga/

export function readPage(wiki: string): { verses: BookVerse[]; closing: string; problems: string[] } {
  const problems: string[] = []
  const verses: BookVerse[] = []
  const inside = wiki.replace(/^[\s\S]*?<poem>/, '').replace(/^==[^=\n]*==\s*$[\s\S]*/m, '').replace(/^\[\[[a-z]{2}:.*$/gm, '').replace(/\[https?:[^\]]*टिप्पणी[^\]]*\]/g, '')
  // Notes on the metre stand in brackets, in Marathi. A number in brackets is a verse number.
  const body = arabic(mend(plainText(inside).replace(/\(([^)]*)\)/g, (_, note: string) => (/^\s*[०-९\d]+\s*$/.test(note) ? note : ' '))))
    .replace(/तुलनीय .*/g, '') // a pointer to another book
    .replace(/\d+\.\s*\d+\.\s*(\d+)/g, '$1') // "05.24.001"
    .replace(/(\d+)\.\d(?!\d)/g, '$1') // "46.5", a third line of verse 46
    .replace(/(\d) ॥ (\d) ॥/g, '$1$2 ॥') // "2 ॥ 6" for 26
  let open: BookVerse = { lines: [] }
  let closing = ''
  const add = (text: string) => {
    const { roman, unknown } = romanLine(text)
    if (unknown.length) problems.push(`could not read ${unknown.join(' ')} in ${text.trim()}`)
    if (!roman || roman === '’') return
    if (toRoman(toDevanagari(roman)) !== roman) problems.push(`does not survive a change of script: ${roman}`)
    open.lines.push(joinBroken(roman))
  }
  const close = (number?: string) => {
    if (number && !open.lines.length) problems.push(`number ${number} without a verse`)
    if (open.lines.length) {
      open.lines = pairQuarters(open.lines)
      verses.push({ ...(number ? { number } : {}), ...open })
      open = { lines: [] }
    }
  }
  for (const row of body.split('\n')) {
    if (!/[ऄ-ह\d]/.test(row)) continue
    const { roman } = romanLine(row)
    if (closing) {
      // The closing line can go on in the next rows, up to the word for "chapter".
      if (!/dhyāyaḥ/.test(closing)) closing += ` ${roman}`
      else if (/^atha/.test(roman)) break // One page holds its chapter several times.
      else if (roman && !/^hariḥ/.test(roman)) problems.push(`left out after the end: ${roman.slice(0, 90)}`)
      continue
    }
    if (CLOSING.test(roman)) {
      close()
      closing = roman
      continue
    }
    if (/^ath.{0,45}dhyāyaḥ$/.test(roman)) continue
    if (/^(śrīmadbhāgavata ?mahāpurāṇ|\S+ skandhaḥ( \S+dhyāyaḥ)?$)/.test(roman)) continue
    // Two pages have such a summary under the speaker's name.
    if (!verses.length && !open.lines.length && /^\S+(varṇanam|vivaraṇam)$/.test(roman)) continue
    const short = countSyllables(roman) <= 13
    // Some pages begin with a summary by a modern editor. It is not part of the text.
    const summary = !verses.length && (open.lines.length === 1 || open.lines.some((line) => countSyllables(line) !== 16))
    if (SPEAKER.test(roman) && (short || !verses.length) && !/\d/.test(row)) {
      if (summary || !short) problems.push(`left out before the start: ${open.lines.join(' ')} ${short ? '' : roman}`)
      if (summary) open = { lines: [] }
      close()
      const words = roman.replace(/^śrī /, 'śrī').split(' ')
      const name = words.slice(/^(uvāca|ūcuḥ|hovāca)$/.test(words.at(-1)!) ? -2 : -1).join(' ').replace('vanuv', 'vānuv').replace('āvihotra', 'āvirhotra')
      open.speaker = open.speaker ? `${open.speaker} ${name}` : name
      continue
    }
    for (const [, words, number] of row.matchAll(/([^।॥|\d]*)(\d+)?[।॥|\s]*/g)) {
      if (words?.trim()) add(words)
      if (number) close(String(Number(number)))
    }
  }
  close()
  return { verses: mendNumbers(verses, problems), closing, problems }
}

/** Slips in the printed numbers. The order of the verses is never changed. */
function mendNumbers(all: BookVerse[], problems: string[]): BookVerse[] {
  const verses: BookVerse[] = []
  const at = (v: number) => Number(all[v]?.number)
  for (let v = 0; v < all.length; v++) {
    const verse = all[v]!
    const last = Number(verses.at(-1)?.number?.split('-').at(-1) ?? 0)
    const number = Number(verse.number)
    if (number === last + 1) verses.push(verse)
    else if (at(v + 1) === last + 2) {
      // The next verse goes on as if there were no slip.
      problems.push(`number ${verse.number} read as ${last + 1}`)
      verses.push({ ...verse, number: String(last + 1) })
    } else if (!verse.speaker && (number === last || (last > 0 && Math.floor(number / 10) === last))) {
      // A further line of the same verse. Its number is printed again, or with a 5 after it.
      verses.at(-1)!.lines.push(...verse.lines)
    } else if (number === last + 2) {
      const again = all.findIndex((other, i) => i > v && i < v + 10 && other.number === all[i - 1]!.number)
      if (again > 0) {
        problems.push(`numbers ${number} to ${at(again - 1)} read as one less`)
        for (let i = v; i < again; i++) all[i]!.number = String(at(i) - 1)
        verses.push(verse)
      } else if (verse.lines.length >= 4 && verse.lines.length % 2 === 0) {
        // Two verses under one number.
        const { speaker, lines } = verse
        verses.push({ number: String(last + 1), ...(speaker ? { speaker } : {}), lines: lines.slice(0, lines.length / 2) }, { number: verse.number!, lines: lines.slice(lines.length / 2) })
        problems.push(`verses ${last + 1} and ${number} stood under one number`)
      } else if (verse.lines.length === 3) {
        verses.push({ ...verse, number: `${last + 1}-${number}` })
        problems.push(`verses ${last + 1} and ${number} are three lines under one number`)
      } else {
        problems.push(`number ${last + 1} is not there`)
        verses.push(verse)
      }
    } else {
      problems.push(`number ${verse.number ?? 'missing'} after ${last}`)
      verses.push(verse)
    }
  }
  return verses
}

/** Longer metres are often printed a quarter to a row. Two quarters make a line here, as in the other rows. */
function pairQuarters(rows: string[]): string[] {
  const lines: string[] = []
  for (let i = 0; i < rows.length; i++) {
    const [a, b] = [countSyllables(rows[i]!), countSyllables(rows[i + 1] ?? '')]
    // The longest metres can even be broken inside a quarter, such as 12 + 7 syllables.
    const broken = [17, 19, 21].includes(a + b) && a >= 7 && b >= 7
    if (broken) lines.push(`${rows[i]} ${rows[++i]}`)
    else if (a >= 7 && a < 16 && b >= 7 && b < 16 && Math.abs(a - b) <= 2) lines.push(`${rows[i]} ${rows[++i]}`)
    else lines.push(rows[i]!)
  }
  return lines
}

/** Names that readers know a chapter or a group of chapters by. The other chapters have no title in the source. */
const TITLES: Record<string, string> = {
  '2/9': 'Catuḥślokī Bhāgavata', '3/13': 'Varāha', '3/25': 'Kapila Gītā', '4/8': 'Dhruva', '4/9': 'Dhruva', '4/24': 'Rudra Gītā',
  '6/1': 'Ajāmila', '6/2': 'Ajāmila', '6/8': 'Nārāyaṇa Kavaca', '7/5': 'Prahlāda', '7/8': 'Narasiṃha', '7/9': 'Prahlāda Stuti',
  '8/2': 'Gajendra Mokṣa', '8/3': 'Gajendra Mokṣa', '8/4': 'Gajendra Mokṣa', '8/7': 'Samudra Manthana', '8/18': 'Vāmana', '8/24': 'Matsya',
  '9/4': 'Ambarīṣa', '9/5': 'Ambarīṣa', '9/10': 'Rāma', '9/11': 'Rāma', '10/3': 'Kṛṣṇa Janma', '10/9': 'Dāmodara', '10/14': 'Brahma Stuti',
  '10/16': 'Kāliya', '10/21': 'Veṇu Gīta', '10/24': 'Govardhana', '10/25': 'Govardhana', '10/29': 'Rāsa Pañcādhyāyī 1', '10/30': 'Rāsa Pañcādhyāyī 2',
  '10/31': 'Rāsa Pañcādhyāyī 3, Gopī Gīta', '10/32': 'Rāsa Pañcādhyāyī 4', '10/33': 'Rāsa Pañcādhyāyī 5', '10/35': 'Yugala Gīta', '10/47': 'Bhramara Gīta',
  '10/53': 'Rukmiṇī', '10/80': 'Sudāmā', '10/81': 'Sudāmā', '10/87': 'Veda Stuti', '11/7': 'Avadhūta Gītā', '11/13': 'Haṃsa Gītā', '11/23': 'Bhikṣu Gītā', '11/26': 'Aila Gīta',
}
const SMALL_GAPS: Record<string, string> = {
  '10/89': 'The source prints the same words for verses 55 and 56, so the real verse 56 may be missing.',
  '4/21': 'The source skips the number 45. We could not tell whether a verse is missing.',
  '8/7': 'The source skips the number 5. We could not tell whether a verse is missing.',
  '11/11': 'The source skips the number 13. We could not tell whether a verse is missing.',
}

const STATE = 'The whole Sanskrit text, with a first English meaning for every verse and word breaks for most lines. No person has checked the text, the meanings or the breaks yet.'

function bookInfo(): BookInfo {
  return {
    id: 'bhagavata',
    title: 'Śrīmad Bhāgavatam',
    about: 'The stories of Viṣṇu and Kṛṣṇa in twelve books, also called the Bhāgavata Purāṇa',
    order: 5,
    language: 'sa',
    source: 'Sanskrit Wikisource, where volunteers typed it. Saved in December 2026',
    licence: 'CC BY-SA 4.0',
    edition: 'All twelve books, with 335 chapters. Wikisource does not name the printed edition it was typed from, so wording and verse numbers can differ from your book.',
    breaks: 'Many of the breaks in Books 1 to 4 and 11 are from the Digital Corpus of Sanskrit. The others were made by an AI, and a program checked that the words join into the printed line. A line with a typing mistake has no breaks.',
    meanings: true,
    state: STATE,
    gaps: [
      'Every chapter is here. The source has typing mistakes. We corrected those that leave no doubt, and the lines still in doubt are listed in the app’s public files (docs/bhagavata-doubts.md).',
      'In many verses the source writes words apart that are recited joined, such as “yato’nvayāditarataḥ cārtheṣu”. A line can then have a syllable too many.',
      'Where two verses stood under one number, or a number was misprinted, a program put the numbers in order again.',
      'The English meanings were made from the Sanskrit by an AI. No person has checked them.',
      'The short summaries that the website puts above some chapters are left out.',
    ],
    divisionName: 'Book',
    divisions: CHAPTERS.map((chapters, b) => ({
      id: String(b + 1),
      title: `Book ${b + 1}`,
      ...(b === 9 ? { note: 'The life of Kṛṣṇa. Chapters 1 to 49 are its first half and 50 to 90 its second.' } : {}),
      chapters: Array.from({ length: chapters }, (_, c) => {
        const key = `${b + 1}/${c + 1}`
        return { id: String(c + 1), ...(TITLES[key] ? { title: TITLES[key] } : {}), ...(SMALL_GAPS[key] ? { note: SMALL_GAPS[key] } : {}) }
      }),
    })),
  }
}

if (process.argv[1]?.endsWith('bhagavata.ts')) {
  const pages: { title: string; text: string; rev: number; time: string; user?: string }[] = gunzipSync(readFileSync(process.argv[2]!)).toString().trim().split('\n').map((row) => JSON.parse(row))
  const find = (pattern: RegExp) => {
    const found = new Map<string, string>()
    for (const { title, text } of pages) {
      const [, book, chapter] = arabic(title).match(pattern) ?? []
      const key = `${Number(book)}/${Number(chapter)}`
      if (chapter && !/^\s*#/.test(text) && text.length > (found.get(key)?.length ?? 300)) found.set(key, text)
    }
    return found
  }
  const first = find(/^श्रीमद्भागवतपुराणम्\/स्कन्[धद]ः (\d+)\/(?:.*\/)?अध्यायः (\d+)$/)
  const second = find(/^श्रीमद्भागवत महापुराण\/स्कंध (\d+)\/अध्यायः (\d+)$/)
  // The first copy of these chapters is full of typing mistakes, and the second is clean.
  for (const key of ['1/15', '7/2']) first.set(key, second.get(key)!)
  const corrections = readCorrections(readFileSync(new URL('../../content/sources/bhagavata/corrections.tsv', import.meta.url), 'utf8'))
  const lengths: Record<number, number> = {}
  const speakers: Record<string, number> = {}
  for (const [b, chapters] of CHAPTERS.entries()) {
    let count = 0
    const jumps: string[] = []
    for (let chapter = 1; chapter <= chapters; chapter++) {
      const key = `${b + 1}/${chapter}`
      const { verses, closing, problems } = readPage(first.get(key)!)
      for (const problem of problems) console.log(`${key}: ${problem}`)
      if (!closing) console.log(`${key}: no closing line`)
      let last = 0
      for (const { number, speaker, lines } of verses) {
        for (const line of lines) if (countSyllables(line) < 11 && !/uvāca/.test(line)) console.log(`${key}, ${number}: short line: ${line}`)
        if (speaker) speakers[speaker] = (speakers[speaker] ?? 0) + 1
        if (Number(number?.split('-')[0]) !== last + 1) jumps.push(`${chapter}:${last}>${number ?? '-'}`)
        last = Number(number?.split('-').at(-1) ?? last)
        for (const line of lines) lengths[countSyllables(line)] = (lengths[countSyllables(line)] ?? 0) + 1
      }
      count += verses.length
      const other = second.get(key) && readPage(second.get(key)!)
      if (other && other.verses.at(-1)?.number !== verses.at(-1)?.number) console.log(`${key}: ends at ${verses.at(-1)?.number}, the second copy at ${other.verses.at(-1)?.number}`)
      for (const verse of verses)
        verse.lines = verse.lines.flatMap((line) => {
          const at = `${key}/${verse.number} ${line}`
          const corrected = corrections.get(at)
          if (corrected === undefined) return [line]
          corrections.delete(at)
          return corrected ? [corrected] : [] // Nothing in place of a line: it is not part of the verse.
        })
      if (closing) verses.push({ prose: true, lines: [closing] })
      mkdirSync(new URL(`${b + 1}/`, OUT), { recursive: true })
      const at = new URL(`${key}.txt`, OUT)
      writeFileSync(at, keepStudy(chapterText(verses), existsSync(at) ? readFileSync(at, 'utf8') : ''))
    }
    console.log(`\n${b + 1}: ${count} verses, jumps ${jumps.length}: ${jumps.join(' ')}`)
  }
  if (corrections.size) throw new Error(`No such line: ${[...corrections.keys()].join('\n')}`)
  console.log('\nlengths', JSON.stringify(lengths), '\nspeakers', JSON.stringify(speakers))
  // Every page used, with the version that was read. An address in place of a name is a person who gave none.
  const nameless = /^(\d+\.){3}\d+$|:|^~/
  const used = new Set([...first].filter(([key]) => key.includes('/')).map(([, text]) => text))
  const rows = pages.filter(({ text }) => used.has(text)).map(({ title, rev, time, user }) => [title, rev, time, !user || nameless.test(user) ? 'an editor without a name' : user].join('\t'))
  if (rows.length !== 335) throw new Error(`${rows.length} pages were used, not 335`)
  mkdirSync(new URL('../../content/sources/bhagavata/', import.meta.url), { recursive: true })
  writeFileSync(new URL('../../content/sources/bhagavata/pages.tsv', import.meta.url), rows.join('\n') + '\n')
  writeFileSync(new URL('book.json', OUT), JSON.stringify(bookInfo(), null, 2) + '\n')
}
