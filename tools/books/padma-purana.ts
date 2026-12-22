// Writes the Padma Purāṇa in content/books/padma-purana from the pages saved from Sanskrit Wikisource.
//
//   node tools/books/padma-purana.ts <pages.jsonl.gz>
//
// It prints what looks wrong in the source: gaps in the verse numbers, chapters whose length differs from the count in
// the source's own table of contents, and signs it could not read. Nothing is filled in. The note of each chapter in
// book.json comes from the same findings.
//
// The English meanings are written by hand in content/sources/padma-purana/meanings/<part>-<chapter>.txt.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { BookInfo, Chapter } from '../../content/books.types.ts'
import { countSyllables, toDevanagari, toRoman } from '../../app/lib/sanskrit.ts'
import type { BookVerse } from './format.ts'
import { chapterText, plainText, romanLine } from './wikisource.ts'

interface Page { title: string; rev: number; time: string; user: string; text: string }

const OUT = new URL('../../content/books/padma-purana/', import.meta.url)
const KHANDAS = [
  ['सृष्टिखण्डम्', 'Sṛṣṭi Khaṇḍa'],
  ['भूमिखण्डः', 'Bhūmi Khaṇḍa'],
  ['स्वर्गखण्डः', 'Svarga Khaṇḍa'],
  ['ब्रह्मखण्डः', 'Brahma Khaṇḍa'],
  ['पातालखण्डः', 'Pātāla Khaṇḍa'],
  ['उत्तरखण्डः', 'Uttara Khaṇḍa'],
  ['क्रियाखण्डः', 'Kriyā Khaṇḍa'],
] as const

const arabic = (text: string) => text.replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))
const SPEAKER = /(^|\s)\S*([uo]vāca|ūcuḥ|ūcatuḥ|ūcuśca|uvācuḥ)$/
/** The closing words of a chapter, which name the book. */
const COLOPHON = /^(oṃ )?(tatsad)?i?tiṃ?\s?(śrī|pādme|padma|mahāpurāṇe|uttarakhaṇḍe|śrīmad)/

/** The chapter itself: what stands in the poem, and the closing line under it. Pictures, links and notes are left out. */
export function chapterBody(wiki: string): string {
  const end = wiki.lastIndexOf('</poem>')
  const after = wiki.slice(end + '</poem>'.length).split(/^\s*=|\{\{|\[\[|\[http|<ref/m)[0]!
  return plainText(`${wiki.slice(0, end)}\n${after}`.replace(/\[?\[https?:[^\]]*\]\]?/g, '').replace(/^=+.*=+\s*$/gm, ''))
}

export function readPage(wiki: string): { verses: BookVerse[]; problems: string[] } {
  const problems: string[] = []
  const verses: BookVerse[] = []
  let open: BookVerse = { lines: [] }
  const close = (number?: string) => {
    // Longer metres are printed a quarter to a line. Two quarters make a line here, as in the rest of the book.
    const { lines } = open
    if (!open.prose && lines.length > 2 && lines.length % 2 === 0 && lines.every((line) => countSyllables(line) < 15)) open.lines = lines.flatMap((line, i) => (i % 2 ? [] : [`${line} ${lines[i + 1]}`]))
    if (number) open.number = number
    if (open.lines.length || open.speaker) verses.push(open)
    open = { lines: [] }
  }
  for (const row of arabic(chapterBody(wiki)).split('\n')) {
    // A heading with the number of the chapter, which the app shows already.
    if (!verses.length && !open.lines.length && /ध्यायः\s*[\d.]*\s*$/.test(row) && !/इति/.test(row)) continue
    if (!/[ऄ-हॐॠ]/.test(row)) {
      // A number that stands in a row of its own.
      const alone = /^[\s।॥|]*(?:\d+\.)*(\d+)[\s।॥|]*$/.exec(row)
      if (alone && open.lines.length && !open.prose) close(alone[1])
      continue
    }
    for (const [, words, , number] of row.matchAll(/([^।॥|\d]+)([।॥|\s]*)(\d[\d.]*)?[।॥|\s]*/g)) {
      const { roman, unknown } = romanLine(words!)
      if (unknown.length) problems.push(`could not read ${unknown.join(' ')} in ${words!.trim()}`)
      if (roman && roman !== '’') {
        if (toRoman(toDevanagari(roman)) !== roman) problems.push(`does not survive a change of script: ${roman}`)
        if (!open.prose && COLOPHON.test(roman) && /khaṇḍ|purāṇ|adhyāy|’dhyāy|saṃhit/.test(roman)) {
          close()
          open.prose = true
        } else if (!open.prose && SPEAKER.test(roman) && countSyllables(roman) <= 14) {
          if (open.lines.length) close()
          const speaker = roman.replace(/([aā])(uvāca|ūcuḥ|ūcatuḥ)$/, '$1 $2')
          open.speaker = open.speaker ? `${open.speaker} ${speaker}` : speaker
          continue
        }
        open.lines.push(roman)
      }
      if (number && !open.prose && open.lines.length) close(number.split('.').filter(Boolean).at(-1)) // Some are written as khaṇḍa.chapter.verse.
    }
  }
  close()
  return { verses, problems }
}

/** The number of verses that the source's table of contents gives for each chapter: the last number of its entry. */
export function statedCounts(contents: string): Map<number, number> {
  const text = `\n${arabic(plainText(contents))}`
  const starts = [...text.matchAll(/\n\s*(\d+)\s*[-–.।]/g)]
  const counts = new Map<number, number>()
  let chapter = 0
  for (const [i, start] of starts.entries()) {
    // Some entries have lost their number, so up to two can be passed over. The one before a gap is not counted then.
    if (Number(start[1]) <= chapter || Number(start[1]) > chapter + 3) continue
    chapter = Number(start[1])
    const next = starts.slice(i + 1).find(([, n]) => Number(n) === chapter + 1)
    const count = next && text.slice(start.index + start[0].length, next.index).match(/\d+/g)?.at(-1)
    if (count) counts.set(chapter, Number(count))
  }
  return counts
}

/** The longest run of numbers that only goes up, as places in the list. */
function rising(values: number[]): number[] {
  const best = values.map((value, i) => {
    let before = -1
    return { value, i, before, length: 1 }
  })
  for (const here of best) for (const earlier of best.slice(0, here.i)) if (earlier.value < here.value && earlier.length >= here.length) Object.assign(here, { before: earlier.i, length: earlier.length + 1 })
  let at = best.reduce((most, one) => (one.length > most.length ? one : most), best[0]!).i
  const out: number[] = []
  for (; at >= 0; at = best[at]!.before) out.unshift(at)
  return out
}

/**
 * Puts right the numbers that were mistyped, such as 912 between 191 and 193. The numbers that go up are trusted, and one
 * between them is changed only where exactly that many are missing. Otherwise it is dropped, because it would be a guess.
 */
export function mendNumbers(verses: BookVerse[]): string[] {
  const mended: string[] = []
  const numbered = verses.filter(({ number }) => number)
  const values = numbered.map(({ number }) => Number(number))
  const right = rising(values)
  for (const [r, place] of [...right, values.length].entries()) {
    const from = r ? right[r - 1]! : -1
    const low = r ? values[from]! : 0
    const wrong = numbered.slice(from + 1, place)
    const fits = place === values.length || values[place]! - low - 1 === wrong.length
    for (const [w, verse] of wrong.entries()) {
      mended.push(`${verse.number} read as ${fits ? low + w + 1 : 'no number'}`)
      if (fits) verse.number = String(low + w + 1)
      else delete verse.number
    }
  }
  return mended
}

/** Two verses in one, where the number of the first was left out. */
export function splitDoubles(verses: BookVerse[]): BookVerse[] {
  let last = 0
  return verses.flatMap((verse) => {
    if (!verse.number) return [verse]
    const step = Number(verse.number) - last
    last = Number(verse.number)
    if (step < 2 || verse.lines.length !== step * 2) return [verse]
    return Array.from({ length: step }, (_, i): BookVerse => ({ number: String(last - step + 1 + i), ...(i || !verse.speaker ? {} : { speaker: verse.speaker }), lines: verse.lines.slice(i * 2, i * 2 + 2) }))
  })
}

/** The name that the closing line gives the chapter: the words before "nāma", in the form they have by themselves. */
export function titleIn(verses: BookVerse[]): string | undefined {
  const line = verses.find(({ prose }) => prose)?.lines.join(' ')
  const before = line && /^(.*?)(?:ṃ|n)?\s?nāma/.exec(line)?.[1]
  const name = before?.split(/(?:khaṇḍe|purāṇe|saṃhitāyām|saṃhitāyāṃ|saṃvāde|samvāde|māhātmye|khyāne|carite)\s*/).at(-1)?.trim()
  if (!name || /dhyāy|^iti/.test(name) || /e$/.test(name)) return undefined
  const whole = name.replace(/o$/, 'aḥ').replace(/r$/, 'ḥ').replace(/a$/, 'am')
  return whole[0]!.toUpperCase() + whole.slice(1)
}

/** Where the verse numbers do not go on by one. */
export function jumps(verses: BookVerse[]): string[] {
  const out: string[] = []
  let last = 0
  for (const { number } of verses) {
    if (!number) continue
    if (Number(number) !== last + 1) out.push(`${last} to ${number}`)
    last = Number(number)
  }
  return out
}

/**
 * Joins the meanings to the verses. Each row of the file is "12 = What it means". A verse without a number is named after
 * the one before it: "12+", then "12++". Every verse must have its meaning, in order, so that none can slip.
 */
export function addMeanings(verses: BookVerse[], file: string, name: string): BookVerse[] {
  const rows = file.trim().split('\n').map((row) => row.match(/^(\S+) = (.+)$/) ?? [row])
  let at = 0
  let label = ''
  const out = verses.map((verse) => {
    if (verse.prose || !verse.lines.length) return verse
    label = verse.number ?? `${label}+`
    const [row, found, meaning] = rows[at++] ?? []
    if (found !== label || !meaning) throw new Error(`${name}: verse ${label} has no meaning of its own, but there is "${row ?? 'nothing'}"`)
    return { ...verse, meaning }
  })
  if (at !== rows.length) throw new Error(`${name}: ${rows.length - at} meanings are left over`)
  return out
}

const list = (parts: string[]) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`)

if (import.meta.main) {
  const pages: Page[] = gunzipSync(readFileSync(process.argv[2]!)).toString('utf8').trim().split('\n').map((line) => JSON.parse(line))
  const byTitle = new Map(pages.map((page) => [page.title, page]))
  let total = 0
  let slips = 0
  let counted = 0
  let agree = 0
  let words = 0
  const used: Page[] = []
  const cut: string[] = []
  const divisions = KHANDAS.map(([sanskrit, roman], k) => {
    const id = String(k + 1)
    const root = `पद्मपुराणम्/खण्डः ${String.fromCharCode(0x967 + k)} (${sanskrit})/`
    const stated = statedCounts(byTitle.get(`${root}विषयानुक्रमणिका`)!.text)
    const found = new Map<number, Page>()
    // One chapter has two pages. The one that was worked on last is taken.
    for (const page of pages.filter(({ title, text }) => title.startsWith(`${root}अध्यायः `) && !/^\s*#/.test(text)).sort((a, b) => a.time.localeCompare(b.time))) found.set(Number(arabic(page.title.split(' ').at(-1)!)), page)
    rmSync(new URL(`${id}/`, OUT), { recursive: true, force: true })
    mkdirSync(new URL(`${id}/`, OUT), { recursive: true })
    const chapters = [...found].sort(([a], [b]) => a - b).map(([number, page]): Chapter => {
      used.push(page)
      const { verses: read, problems } = readPage(page.text)
      const mended = mendNumbers(read)
      const meanings = new URL(`../../content/sources/padma-purana/meanings/${id}-${number}.txt`, import.meta.url)
      const explained = existsSync(meanings)
      const verses = explained ? addMeanings(splitDoubles(read), readFileSync(meanings, 'utf8'), `${id}-${number}`) : splitDoubles(read)
      slips += mended.length
      writeFileSync(new URL(`${id}/${number}.txt`, OUT), chapterText(verses))
      const last = Number(verses.findLast(({ number: n }) => n)?.number)
      const count = stated.get(number)
      total += verses.filter(({ prose, lines }) => !prose && lines.length).length
      words += problems.length
      if (count) counted++
      if (count === last) agree++
      const gaps = jumps(verses)
      const notes: string[] = []
      const ended = verses.some(({ prose }) => prose)
      if (!ended && count && count > last) {
        notes.push(`The source breaks off at verse ${last}. Its table of contents counts ${count} verses, so the end of the chapter is missing.`)
        cut.push(`${roman} ${number}`)
      } else if (!ended) notes.push('The closing line of this chapter is missing in the source.')
      if (gaps.length) notes.push(`The verse numbers in the source go from ${list(gaps)}, so lines may be missing there.`)
      if (ended && count && count > last && count - last < 10) notes.push(`The table of contents of the source counts ${count} verses here, and the text has ${last}.`)
      if (problems.length) notes.push('A sign in the source could not be read and was left out.')
      for (const problem of [...problems, ...gaps, ...(count && count !== last ? [`contents ${count}, text ${last}`] : [])]) console.log(`${id}/${number} ${problem}`)
      const title = titleIn(verses)
      return { id: String(number), ...(title ? { title } : {}), ...(notes.length ? { note: notes.join(' ') } : {}), ...(id === '6' && number === 40 ? { detailed: 'padma-purana-6-40' } : {}), ...(explained ? { meanings: true as const } : {}) }
    })
    return { id, title: roman, chapters }
  })
  const chapters = divisions.flatMap((division) => division.chapters)
  const newest = used.map(({ time }) => time).sort().at(-1)!.slice(0, 10)
  const info: BookInfo = {
    id: 'padma-purana',
    title: 'Padma Purāṇa',
    about: 'One of the eighteen great Purāṇas, in seven parts',
    order: 1,
    source: 'Sanskrit Wikisource, where above all the user Puranastudy added it',
    licence: 'CC BY-SA 4.0',
    edition: `The text as it stands on Sanskrit Wikisource, in seven parts with ${chapters.length} chapters. Its pages were last changed between 2015 and ${newest.slice(0, 4)}, and were read on 22 December 2026. Notes at the end of the first and the last part say that the text was typed from an edition by Khemraj Shri Krishna Das, 1984, for the Vedic Literature Collection of Maharishi University of Management. We have not compared it with that book. Other versions of the Purāṇa have five or six parts, in another order, so a chapter number from another book may not match.`,
    state: 'The whole text is here in Sanskrit. The chapters on the 26 Ekādaśīs of the year, 38 to 63 of the Uttara Khaṇḍa, also have English meanings, written by Claude. The other chapters have none yet, and word breaks are only in chapter 40. No person has checked the text or the meanings yet.',
    gaps: [
      `The end of ${cut.length} chapters is missing in the source: ${list(cut)}.`,
      `The text was compared with the number of verses in the source’s own table of contents. ${agree} of the ${counted} chapters that could be compared agree, and most of the others differ by a few verses or by a slip in the table.`,
      'Typing slips of the source are still in the text. Only signs, spacing, doubled letters such as rtt, and mistyped verse numbers were made regular.',
      'The names of the chapters come from their closing lines. Chapters without a name have none there.',
    ],
    divisionName: 'part',
    divisions,
  }
  // Which revision of which page was used, so that anyone can look up a doubtful line.
  writeFileSync(new URL('../../sources/padma-purana/pages.tsv', OUT), used.map(({ title, rev, time, user }) => [title, rev, time, /^[\d.]+$|:/.test(user) ? 'an editor without a name' : user].join('\t')).join('\n') + '\n')
  writeFileSync(new URL('book.json', OUT), `${JSON.stringify(info, null, 1)}\n`)
  console.log(chapters.length, 'chapters,', total, 'verses,', slips, 'numbers mended,', words, 'signs left out,', agree, 'of', counted, 'agree; without a name:', chapters.filter(({ title }) => !title).length)
}
