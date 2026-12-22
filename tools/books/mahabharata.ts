// Writes the Mahābhārata in content/books/mahabharata from SARIT's text of the Kumbakonam edition.
//
//   node tools/books/mahabharata.ts <sarit.xml.gz>
//
// The file is mahabharata-devanagari.xml of https://github.com/sarit/SARIT-corpus, commit 1eac9ee0. It is 38 MB, so it is
// not kept here. The importer prints what looks wrong in the source: numbers that do not go on by one, places where
// letters are missing, and signs it could not read. Nothing is filled in. Chapter notes come from the same findings.
// English meanings are written by hand in content/sources/mahabharata/meanings, a file for each chapter and a row for each verse.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import type { BookInfo, Chapter, Division } from '../../content/books.types.ts'
import { countSyllables, toDevanagari, toRoman } from '../../app/lib/sanskrit.ts'
import type { BookVerse } from './format.ts'
import { addMeanings, jumps, mendNumbers } from './padma-purana.ts'
import { chapterText, romanLine } from './wikisource.ts'

const OUT = new URL('../../content/books/mahabharata/', import.meta.url)

/** The eighteen books, and the chapter where each of their smaller books begins, as the closing lines name them. The Gītā and the Sahasranāma have headings of their own, so that they are found quickly. */
const BOOKS: { title: string; note?: string; sections?: [start: number, name: string][] }[] = [
  { title: 'Ādi Parva', sections: [[1, 'Anukramaṇikā'], [2, 'Parvasaṅgraha'], [3, 'Pauṣya'], [4, 'Pauloma'], [13, 'Āstīka'], [59, 'Aṃśāvataraṇa'], [66, 'Sambhava'], [154, 'Jatugṛha'], [164, 'Hiḍimbavadha'], [171, 'Bakavadha'], [179, 'Caitraratha'], [200, 'Svayaṃvara'], [208, 'Vaivāhika'], [217, 'Vidurāgamana Rājyalābha'], [233, 'Arjunavanavāsa'], [239, 'Subhadrāharaṇa'], [245, 'Haraṇāharaṇa'], [248, 'Khāṇḍavadāha'], [254, 'Mayadarśana']] },
  { title: 'Sabhā Parva', sections: [[1, 'Mantra'], [20, 'Jarāsandhavadha'], [26, 'Digvijaya'], [41, 'Arghāharaṇa'], [63, 'Śiśupālavadha'], [73, 'Dyūta'], [96, 'Anudyūta']] },
  { title: 'Āraṇya Parva', sections: [[1, 'Kirmīravadha'], [12, 'Arjunābhigamana'], [38, 'Kairāta'], [42, 'Indralokābhigamana'], [49, 'Nalopākhyāna: Nala and Damayantī'], [78, 'Tīrthayātrā'], [158, 'Jaṭāsuravadha'], [159, 'Yakṣayuddha'], [166, 'Nivātakavacayuddha'], [178, 'Ājagara'], [184, 'Mārkaṇḍeyasamāsyā'], [234, 'Draupadī Satyabhāmā Saṃvāda'], [237, 'Ghoṣayātrā'], [259, 'Mṛgasvapnodbhava'], [260, 'Vrīhidrauṇika'], [263, 'Draupadīharaṇa'], [273, 'Jayadrathavimokṣaṇa'], [274, 'Rāmopākhyāna'], [294, 'Pativratāmāhātmya: the story of Sāvitrī'], [301, 'Kuṇḍalāharaṇa'], [312, 'Āraṇeya: the Yakṣa’s questions']] },
  { title: 'Virāṭa Parva', sections: [[1, 'Pāṇḍavapraveśa'], [15, 'Samayapālana'], [16, 'Kīcakavadha'], [29, 'Gograhaṇa'], [74, 'Vaivāhika']] },
  { title: 'Udyoga Parva', sections: [[1, 'Senodyoga'], [20, 'Sañjayayāna'], [33, 'Prajāgara: the Vidura Nīti'], [41, 'Sanatsujāta: the Sanatsujātīya'], [47, 'Yānasandhi'], [71, 'Bhagavadyāna'], [151, 'Sainyaniryāṇa'], [160, 'Ulūkadūtāgamana'], [165, 'Rathātirathasaṅkhyāna'], [173, 'Ambopākhyāna']] },
  { title: 'Bhīṣma Parva', note: 'Chapters 25 to 42 are the Bhagavad Gītā.', sections: [[1, 'Jambūkhaṇḍavinirmāṇa'], [11, 'Bhūmi'], [13, 'Bhagavadgītā'], [25, 'The eighteen chapters of the Bhagavad Gītā'], [43, 'Bhīṣmavadha']] },
  { title: 'Droṇa Parva', sections: [[1, 'Droṇābhiṣeka'], [19, 'Saṃśaptakavadha'], [33, 'Abhimanyuvadha'], [72, 'Pratijñā'], [85, 'Jayadrathavadha'], [154, 'Ghaṭotkacavadha'], [185, 'Droṇavadha'], [194, 'Nārāyaṇāstramokṣa']] },
  { title: 'Karṇa Parva' },
  { title: 'Śalya Parva', sections: [[1, 'Śalyavadha'], [28, 'Hradapraveśa'], [56, 'Gadāyuddha']] },
  { title: 'Sauptika Parva', sections: [[1, 'Sauptika'], [10, 'Aiṣīka']] },
  { title: 'Strī Parva', sections: [[1, 'Jalapradānika'], [16, 'Strīvilāpa'], [26, 'Śrāddha']] },
  { title: 'Śānti Parva', sections: [[1, 'Rājadharma'], [131, 'Āpaddharma'], [174, 'Mokṣadharma']] },
  { title: 'Anuśāsana Parva', note: 'Chapter 254 is the Viṣṇu Sahasranāma.', sections: [[1, 'Dānadharma'], [254, 'Viṣṇu Sahasranāma'], [255, 'Dānadharma, continued'], [273, 'Bhīṣmasvargārohaṇa']] },
  { title: 'Āśvamedhika Parva', sections: [[1, 'Aśvamedha'], [17, 'Anugītā'], [96, 'Vaiṣṇavadharma']] },
  { title: 'Āśramavāsika Parva', sections: [[1, 'Āśramavāsa'], [31, 'Putradarśana'], [39, 'Nāradāgamana']] },
  { title: 'Mausala Parva' },
  { title: 'Mahāprasthānika Parva' },
  { title: 'Svargārohaṇa Parva' },
]

/** What the reader should know about single chapters, beyond what the importer finds by itself. */
const NOTES: Record<string, string> = {
  '1/64': 'Verses 1a and onwards are a passage that the printed book sets in brackets, with numbers of its own.',
  '3/107': 'Another version of this chapter, from a footnote of the printed book, was left out.',
  '12/25': 'A chapter that some copies add after this one, from a footnote of the printed book, was left out.',
  '12/171': 'Other verses that one copy has here, from a footnote of the printed book, were left out.',
}

export interface Node { tag: string; attributes: Record<string, string>; children: (Node | string)[] }

/** Reads the source's XML, which has no entities beyond the five common ones, no CDATA, and is known to be well formed. */
export function parseXml(xml: string): Node {
  const root: Node = { tag: '', attributes: {}, children: [] }
  const open = [root]
  for (const [, tag, text] of xml.replace(/<!--[\s\S]*?-->|<\?[\s\S]*?\?>/g, '').matchAll(/<([^>]+)>|([^<]+)/g)) {
    const here = open.at(-1)!
    if (text !== undefined) here.children.push(text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'))
    else if (tag!.startsWith('/')) open.pop()
    else {
      const node: Node = { tag: /^[^\s/]+/.exec(tag!)![0], attributes: Object.fromEntries([...tag!.matchAll(/([\w:]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])), children: [] }
      here.children.push(node)
      if (!tag!.endsWith('/')) open.push(node)
    }
  }
  return root
}

const nodes = (node: Node) => node.children.filter((child): child is Node => typeof child !== 'string')
/** The words of a node, without the notes of the later editors inside it. */
const textOf = (node: Node): string => node.children.map((child) => (typeof child === 'string' ? child : child.tag === 'note' ? '' : textOf(child))).join('').replace(/\s+/g, ' ').trim()
const find = (node: Node, tag: string): Node | undefined => nodes(node).find((child) => child.tag === tag) ?? nodes(node).map((child) => find(child, tag)).find(Boolean)

const SPEAKER = /(^|\s|[ouv])(uvāca|vāca|vāya|ūcuḥ|ūcatuḥ|ūcuśca|uvaca|uvacā|vacā|uvāya|uvāta|ivāca|ūcaḥ)$|(ūcuḥ|ūcatuḥ|yūcuḥ)$/
/** Where a chapter's closing line goes over to a footnote, the first verse of the next book, or the printer's own words. */
const IMPRINT = /\*|(?:अतः|इतः)\s?पर|अस्यान|इद(?:ं|मा)\s?\S+\s?(?:पर्व )?कुम्भ|इत्याश्वमेधिकपर्व कुम्भ/

/** Marks a place where letters are missing in the source. */
const GAP = '\u0001'

/** Takes the marks of the printed book and of its typists out of a line. */
export function cleanLine(text: string): string {
  return text
    .normalize('NFC')
    .replace(/ऩ|ऩ/g, 'न')
    .replace(/\*{2,}|x+z?|\.{2,}|-{3,}/g, GAP)
    .replace(/\((?:व्यासं|पुरा)\)/g, ' ')
    .replace(/\s?\([^()\s]{1,4}\)(\s?)/g, '$1') // Another reading for one or two letters.
    .replace(/[()*[\]A-Za-z़]/g, '')
    .replace(/ऱ/g, 'र')
    .replace(/न(?=द््र)/g, 'न्') // Typed as "rājenadra" with one sign out of place.
    .replace(/््+/g, '्')
}

/** The verse that a typist's number names: "39" for 4-63-39a, "109" for 109a, "17a" for 1-64a-17x, and "15" for 1-208015x in chapter 208. */
export function numberIn(mark: string, chapter: number): string | undefined {
  if (/^\d+[a-c]$/.test(mark)) return mark.slice(0, -1)
  const [, second, other = '', third] = /^\d+-+(\d+)([a-z]?)-*(\d*)/.exec(mark)!
  const digits = third || (second!.startsWith(String(chapter)) ? second!.slice(String(chapter).length) : second!)
  const verse = digits.replace(/^0+/, '')
  return verse && `${verse}${third ? other : ''}`
}

/** Joins a word that was divided at the end of a quarter or of a line of print. */
const join = (text: string) => text.replace(/-+\s*(?=[ऀ-ॿ])/g, '')

interface Reading { verses: BookVerse[]; problems: string[]; broken: string[] }

/** Reads the verses and speakers of one chapter, in the order in which they stand. */
export function readChapterNode(chapter: Node, number: number): Reading {
  const problems: string[] = []
  const broken = new Set<string>()
  const verses: BookVerse[] = []
  let speaker: string | undefined
  let open: BookVerse = { lines: [] }
  let wanted: string | undefined
  /** The number of the verse that is being read, also after a speaker has divided it. */
  let current: string | undefined

  const close = () => {
    // Longer metres can be printed a quarter to a line. Two quarters make a line here, as in the other books.
    const { lines } = open
    if (lines.length > 2 && lines.length % 2 === 0 && lines.every((line) => countSyllables(line) < 15 && countSyllables(line) > 9)) open.lines = lines.flatMap((line, i) => (i % 2 ? [] : [`${line} ${lines[i + 1]}`]))
    if (open.lines.length) verses.push(open)
    open = { lines: [] }
  }
  const roman = (text: string): string => {
    const { roman: line, unknown } = romanLine(text.replaceAll(GAP, ' '))
    if (unknown.length) problems.push(`could not read ${unknown.join(' ')} in ${text.trim()}`)
    if (toRoman(toDevanagari(line)) !== line) problems.push(`does not survive a change of script: ${line}`)
    return line === '’' ? '' : line
  }
  const speak = (line: string) => {
    close()
    const name = line.replace(/([aā])(uvāca|ūcuḥ|ūcatuḥ)$/, '$1 $2')
    // Some speakers are printed twice, above the chapter and with its first verse.
    speaker = speaker && speaker !== name ? `${speaker} ${name}` : name
  }
  const add = (text: string) => {
    const line = roman(text)
    if (!line) return
    if (SPEAKER.test(line) && countSyllables(line) <= 14) return speak(line)
    if (!open.lines.length) {
      if (wanted) open.number = wanted
      wanted = undefined
      if (speaker) open.speaker = speaker
      speaker = undefined
    }
    if (text.includes(GAP)) broken.add(open.number ?? 'without a number')
    open.lines.push(line)
  }
  const prose = (text: string) => {
    const line = roman(text)
    if (!line) return
    close()
    verses.push({ prose: true, lines: [line] })
  }

  const readVerse = (group: Node) => {
    close()
    const id = group.attributes['xml:id']?.split('-').at(-1) ?? ''
    current = wanted = /^\d+/.exec(id)?.[0]?.replace(/^0+/, '') || undefined
    let kept = ''
    let ended = false
    const flush = () => {
      if (kept.trim()) add(join(kept))
      kept = ''
    }
    for (const line of nodes(group).filter(({ tag }) => tag === 'l')) {
      // One closing line stands inside the last verse of its chapter, followed by a footnote.
      const [text, closing] = textOf(line).split(/\*(?=इति श्रीमन्महाभारते)/) as [string, string?]
      if (line.attributes.rend === 'speak') {
        flush()
        const name = roman(join(cleanLine(text)))
        if (name) speak(name)
        continue
      }
      if (/x$/.test(line.attributes['xml:id'] ?? '') && countSyllables(roman(join(cleanLine(text)))) < 14 && !SPEAKER.test(roman(join(cleanLine(text))))) {
        flush()
        prose(cleanLine(text))
        continue
      }
      // The typists' own numbers, such as 4-63-39a, stand where a verse was not taken apart. In 1-64a-17x the letter
      // after the chapter names a passage that other copies add there, with numbers of its own.
      for (const [p, part] of text.split(/(\d+-+\d+[0-9a-z-]*?(?=-{3}|[^0-9a-z-]|$)|\d+[a-c](?![0-9a-z]))/).entries()) {
        if (p % 2) {
          // A mark inside a verse names one of its quarters. Only after a double bar does it begin another verse.
          const next = ended ? numberIn(part, number) : undefined
          if (next && next !== current) {
            flush()
            close()
            current = wanted = next
          }
          continue
        }
        for (const [, words, bar] of cleanLine(part).matchAll(/([^।॥]+)([।॥]?)/g)) {
          if (!/[ऄ-हॐॠ\u0001]/.test(words!)) continue
          kept += kept ? ` ${words}` : words
          if (bar) {
            flush()
            ended = bar === '॥'
          }
        }
      }
      if (closing) {
        flush()
        prose(cleanLine(closing.split(IMPRINT)[0]!.replace(/[।॥\s\d]+/g, ' ')))
      }
      // Without a bar, a printed line ends here unless the word or the sentence goes on.
      const length = countSyllables(romanLine(kept.replaceAll(GAP, ' ')).roman)
      if (/[^-]-{1,2}\s*$/.test(kept)) kept = kept.trimEnd()
      else if (group.attributes.type || [16, 22, 24, 28, 30, 34, 38, 42].includes(length)) flush()
    }
    flush()
  }

  for (const node of nodes(chapter)) {
    if (node.tag === 'lg') readVerse(node)
    else if (node.tag === 'p' && node.attributes.rend === 'text') {
      const text = textOf(node)
      // Whole chapters of the northern text, and summaries that lost their mark, are not part of this text.
      if (/\d/.test(text)) continue
      const line = roman(join(cleanLine(text)))
      if (SPEAKER.test(line)) speak(line)
      else prose(cleanLine(text))
    } else if (node.tag === 'p' && !node.attributes.rend) {
      const text = textOf(node)
      if (/^[\s`[॥]*(इत[िी]|श्रीमन्महाभारते)/.test(text) && /ध्या/.test(text)) prose(cleanLine(text.split(IMPRINT)[0]!.replace(/[।॥\s\d]+/g, ' ')))
    }
  }
  close()
  if (speaker) problems.push(`nothing follows the speaker ${speaker}`)
  return { verses, problems: problems.map((problem) => `${number}: ${problem}`), broken: [...broken] }
}

const list = (parts: string[]) => (parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`)

/** The name of the smaller book in a chapter's closing line, such as "jatugṛha". */
export const sectionIn = (closing: string): string | undefined => /parv(?:aṇi|ami|aṇ)\s?(\S+?)\s?parv/.exec(closing)?.[1]

if (import.meta.main) {
  const body = find(parseXml(gunzipSync(readFileSync(process.argv[2]!)).toString('utf8')), 'body')!
  rmSync(OUT, { recursive: true, force: true })
  let total = 0
  let mendedNumbers = 0
  let brokenVerses = 0
  const missing: string[] = []
  const books = nodes(body).filter(({ tag }) => tag === 'div')
  // The file has the Mausala Parva before the Āśramavāsika Parva. The closing lines of books 14 and 16 name the next one.
  books.splice(14, 2, books[15]!, books[14]!)
  const divisions = books.map((book, b): Division => {
    const id = String(b + 1)
    const { title, note, sections = [] } = BOOKS[b]!
    const names = new Map(sections)
    const lost: string[] = []
    mkdirSync(new URL(`${id}/`, OUT), { recursive: true })
    const chapters = nodes(book).filter((node) => node.tag === 'div' && /^(?!.*B_).*adhyāya/.test(node.attributes['xml:id'] ?? '')).flatMap((node, c): Chapter[] => {
      const number = c + 1
      const { verses, problems, broken } = readChapterNode(node, number)
      const plain = verses.filter(({ number: n }) => n && !/[a-z]$/.test(n))
      const mended = plain.length ? mendNumbers(plain) : []
      const gaps = jumps(plain)
      const count = verses.filter(({ prose }) => !prose).length
      if (!count) {
        lost.push(String(number))
        return []
      }
      total += count
      mendedNumbers += mended.length
      brokenVerses += broken.length
      const closing = verses.filter(({ prose }) => prose).map(({ lines }) => lines[0]!).filter((line) => /dhyā/.test(line)).join(' ')
      const { [`${id}/${number}`]: own } = NOTES
      const notes: string[] = own ? [own] : []
      if (!closing) notes.push('The closing line of this chapter is missing in the source.')
      if (broken.length) notes.push(broken.includes('without a number') ? 'Letters are missing in the source in this chapter.' : `Letters are missing in the source in verse${broken.length > 1 ? 's' : ''} ${list(broken)}.`)
      if (gaps.length) notes.push(`The verse numbers in the source go from ${list(gaps)}, so lines may be missing there.`)
      if (problems.length) notes.push('A sign in the source could not be read and was left out.')
      for (const problem of [...problems, ...[...mended, ...gaps].map((each) => `${number}: ${each}`), `${number}: SECTION ${sectionIn(closing) ?? '?'}`]) console.log(`${id}/${problem}`)
      const meanings = new URL(`../../content/sources/mahabharata/meanings/${id}-${number}.txt`, import.meta.url)
      const explained = existsSync(meanings)
      writeFileSync(new URL(`${id}/${number}.txt`, OUT), chapterText(explained ? addMeanings(verses, readFileSync(meanings, 'utf8'), `${id}-${number}`) : verses))
      const gita = b === 5 && number >= 25 && number <= 42 ? { detailed: `gita-${number - 24}`, title: `Bhagavad Gītā ${number - 24}` } : {}
      const names1000 = b === 12 && number === 254 ? { detailed: 'vsn-names', detailedPart: 'the thousand names', title: 'Viṣṇu Sahasranāma' } : {}
      const section = names.get(number)
      return [{ id: String(number), ...(section ? { section } : {}), ...gita, ...names1000, ...(notes.length ? { note: notes.join(' ') } : {}), ...(explained ? { meanings: true as const } : {}) }]
    })
    missing.push(...lost.map((number) => `${title} ${number}`))
    const about = [note, lost.length && `The text of chapter${lost.length > 1 ? 's' : ''} ${list(lost)} is missing in the source.`].filter(Boolean).join(' ')
    return { id, title, ...(about ? { note: about } : {}), chapters }
  })
  const chapters = divisions.flatMap((division) => division.chapters)
  const info: BookInfo = {
    id: 'mahabharata',
    title: 'Mahābhārata',
    about: 'The great epic of the Kurus and the Pāṇḍavas, in eighteen books',
    order: 3,
    source: 'SARIT, from the e-text by Shrinivasa Varakhedi and his team, prepared by Dominik Wujastyk and Patrick Mc Allister. This app changed the spelling to its own and left out the footnotes',
    licence: 'CC BY-SA 3.0',
    edition: `The Kumbakonam edition by T. R. Krishnacharya and T. R. Vyasacharya, printed in Bombay from 1906 to 1910, with ${(chapters.length + missing.length).toLocaleString('en')} chapters. It follows the southern copies of the text. Northern editions, and the critical edition made in Pune, have other verses and other chapter numbers.`,
    state: 'The whole text is here in Sanskrit. Five parts also have English meanings, written by Claude: Nala and Damayantī, Sāvitrī and the Yakṣa’s questions in the Āraṇya Parva, and the Vidura Nīti and the Sanatsujātīya in the Udyoga Parva. The other chapters have none yet, except where a chapter says otherwise. Word breaks are only in the Bhagavad Gītā and the Viṣṇu Sahasranāma. No person has checked the text or the meanings yet.',
    gaps: [
      `The text of ${missing.length} chapters is missing in the source: ${list(missing)}.`,
      `Letters are missing in ${brokenVerses} verses. The chapter says where.`,
      'The printed book marks some verses as added in some copies. These verses are here, without the marks.',
      'The footnotes, the summaries above the chapters, and other versions of a passage that the book prints in its notes are not here. For Karṇa Parva 1 to 3, the source also has a northern version, which was left out.',
      'Typing slips of the source are still in the text. Only signs, spacing, doubled letters such as rtt, words divided at the end of a line, and mistyped verse numbers were made regular.',
      'The source file has the Mausala Parva before the Āśramavāsika Parva. Here they stand in the order that the closing lines of the books give.',
      'The names of the smaller books come from the closing lines of the chapters.',
    ],
    divisionName: 'book',
    divisions,
  }
  writeFileSync(new URL('book.json', OUT), `${JSON.stringify(info, null, 1)}\n`)
  console.log(chapters.length, 'chapters,', total, 'verses,', mendedNumbers, 'numbers mended,', brokenVerses, 'verses with missing letters,', chapters.filter(({ note }) => note).length, 'chapters with a note')
}
