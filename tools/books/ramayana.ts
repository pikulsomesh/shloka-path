// Writes the Rāmāyaṇa in content/books/ramayana from the pages saved from Sanskrit Wikisource.
//
//   node tools/books/ramayana.ts <pages.jsonl.gz> [folder made by dcs.py]
//
// The second folder holds the critical edition from the Digital Corpus of Sanskrit. It spells the joined
// lines of the chapters that Wikisource prints with their words taken apart (see `joinWords`), where both have the line,
// and it stands in for a chapter that Wikisource does not have (see `FROM_CRITICAL`).
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { countSyllables, isVowel, toDevanagari, toRoman, toSounds } from '../../app/lib/sanskrit.ts'
import type { BookVerse } from './format.ts'
import { joinWords, skeleton } from './join-words.ts'
import { chapterText, plainText, romanLine } from './wikisource.ts'

const BOOKS = ['बालकाण्डम्', 'अयोध्याकाण्डम्', 'अरण्यकाण्डम्', 'किष्किन्धाकाण्डम्', 'सुन्दरकाण्डम्', 'युद्धकाण्डम्', 'उत्तरकाण्डम्']
const OUT = new URL('../../content/books/ramayana/', import.meta.url)

/** Notes of a commentary that stand in the source as if they were verses. */
const NOTES = ['वसिष्ठसाहचर्य्यादिति', 'चिरकालमित्यनेन', 'पितुरपतनहेतुत्वात्', 'समीपत्वात्तन्मूलदर्शनमिति', 'browser does not support', 'घनपाठिभ्यां वचनम्', 'युद्धरङ्गागमनम्', 'प्रथममर्धमुत्तरार्धेन']
/**
 * Typing mistakes in the Sundara Kāṇḍa, by chapter and verse, or `end` for the closing line of a chapter. Each printed form is no Sanskrit word, has the wrong ending
 * for its sentence or breaks the metre. Readings that only differ from the critical edition are left as they are.
 */
export const CORRECTIONS: Record<string, [printed: string, corrected: string][]> = {
  '5/1.17': [['hariṇā pīḍyamānena', 'giriṇā pīḍyamānena']],
  '5/1.26': [['ramaṇauḥ', 'ramaṇaiḥ']],
  '5/1.43': [['vānaro vānarottamaḥ', 'vānarān vānarottamaḥ']],
  '5/1.46': [['udvahannuruvegena', 'udvahannūruvegena']],
  '5/1.69': [['abhidhnaṃstu', 'abhighnaṃstu']],
  '5/1.99': [['hanūmām̐stvayi', 'hanūmāṃstvayi']],
  '5/1.159': [['māruteḥpuraḥ', 'māruteḥ puraḥ']],
  '5/1.169': [['namo’stute', 'namo’stu te']],
  '5/1.202': [['pratipannaprayojanaiḥ', 'pratipannaprayojanaḥ']],
  '5/2.24': [['sampūrṇā rākṣasair', 'sampūrṇāṃ rākṣasair']],
  '5/3.40': [['krodharmūcchitaḥ', 'krodhamūrcchitaḥ']],
  '5/4.30': [['mahārhamuktāmaṇi bhūṣitāntam', 'mahārhamuktāmaṇibhūṣitāntam']],
  '5/7.14': [['kṛtāsuhastā', 'kṛtā suhastā']],
  '5/8.4': [['tapaḥ samādhāna', 'tapaḥsamādhāna']],
  '5/8.7': [['vyomacarāniśācarāḥ', 'vyomacarā niśācarāḥ']],
  '5/9.27': [['pararghyāstaraṇopetāṃ', 'parārghyāstaraṇopetāṃ']],
  '5/9.33': [['nānāveṣabibhūṣitam', 'nānāveṣavibhūṣitam']],
  '5/9.35': [['niḥśabdāntarabhūṣitam', 'niḥśabdāntarabhūṣaṇam']],
  '5/9.36': [['saṃvṛtadāntāni', 'saṃvṛtadantāni']],
  '5/9.45': [['kāścidudabhrāntanūpurāḥ', 'kāścidudbhrāntanūpurāḥ']],
  '5/9.67': [['prekṣanto nimiṣā', 'prekṣanto’nimiṣā']],
  '5/10.12': [['sopāsarpat', 'so’pāsarpat']],
  '5/10.25': [['kāñcanena virājitā', 'kāñcanena virājatā']],
  '5/11.26': [['pānaśreṣṭhāṃ tathā bhūmiṃ', 'pānaśreṣṭhaṃ tathā bhūri']],
  '5/13.19': [['asmin nevaṅgate', 'asminnevaṅgate']],
  '5/14.13': [['puṣpairavakīrṇāḥ', 'puṣpairavakīrṇā']],
  '5/14.50': [['śubhāyāḥ pārthivendrasya', 'śubhā yā pārthivendrasya']],
  '5/18.8': [['maṇikāñcanatoraṇām', 'maṇikāñcanatoraṇāḥ']],
  '5/18.31': [['sa tathāpyugratejāḥ sa nirdhūtastasya', 'sa tathāpyugratejāḥ san nirdhūtastasya'], ['patre guhyāntare', 'patraguhyāntare']],
  '5/19.12': [['pūjāmapahatāmiva', 'pūjāmapahṛtāmiva']],
  '5/20.4': [['neha kiñcinmanuṣyā', 'neha kecinmanuṣyā']],
  '5/20.24': [['matprāsādāllalantyāśca', 'matprasādāllalantyāśca'], ['lalatāṃ bāndhavastava', 'lalantāṃ bāndhavāstava']],
  '5/20.27': [['vāpyupalabhyate', 'vāpyupalapsyate']],
  '5/21.34': [['dāśarathervimokṣyase', 'dāśaratherna mokṣyase']],
  '5/22.13': [['kaścidasminniḥśreyasi', 'kaścidasti niḥśreyase']],
  '5/22.37': [['sametya vā', 'sametya ca']],
  '5/22.39': [['prati garjata', 'paryatarjayat']],
  '5/24.5': [['viklavantamanindite', 'viklavaṃ tamanindite']],
  '5/26.19': [['rāvaṇavadhe', 'rāvaṇadvandve']],
  '5/26.31': [['vartamānāṃ yāṃ', 'vartamānāṃ hi']],
  '5/26.33': [['duṣṭena vartate', 'duṣṭe na vartate']],
  '5/26.48': [['apriyādadhikaṃ bhavet', 'apriyādadhikaṃ bhayam']],
  '5/28.13': [['nirarthakam', 'nirartham']],
  '5/28.17': [['udbaddhya', 'udbadhya']],
  '5/29.3': [['anuttamenāghyuṣitaḥ', 'anuttamenādhyuṣitaḥ']],
  '5/30.6': [['yathā tasyāprameyasya', 'yuktaṃ tasyāprameyasya']],
  '5/30.10': [['yathā ca sa mahābāhuḥ', 'mayā ca sa mahābāhuḥ']],
  '5/30.28': [['vidhame rākṣasaṃ balam', 'vidhaman rakṣasāṃ balam']],
  '5/31.13': [['āyacchat kapirājyaṃ', 'prāyacchat kapirājyaṃ']],
  '5/34.20': [['yāhameva cirāhṛtā', 'yāhamevaṃ cirāhṛtā']],
  '5/34.27': [['sampraharṣayan', 'sampraharṣayat']],
  '5/35.42': [['prādīpayad dāśarathestadā', 'prādīpayan dāśarathestāni']],
  '5/35.64': [['kāryahetorihāyātaḥ', 'kāryahetorivāyātaḥ']],
  '5/36.29': [['nāsīd yathā', 'nāsīd vyathā']],
  '5/37.4': [['saumitraṃ māṃ', 'saumitriṃ māṃ']],
  '5/37.42': [['gatiścāpi', 'gatiṃ cāpi']],
  '5/38.54': [['priyāyāśca', 'priyā yāśca']],
  '5/39.23': [['duḥkhāduḥkhaparāmṛṣṭāṃ', 'duḥkhādduḥkhaparāmṛṣṭāṃ']],
  '5/39.52': [['ruda mā devi', 'mā rudo devi']],
  '5/39.end': [['ekonacatvāriṃśa sargaḥ', 'ekonacatvāriṃśaḥ sargaḥ']],
  '5/41.8': [['samānayenmāṃ', 'sa mānayenmāṃ']],
  '5/44.4': [['nabhaśceva', 'nabhaścaiva']],
  '5/44.8': [['śaradīvāmbujamphullaṃ', 'śaradīvāmbujaṃ phullaṃ']],
  '5/44.10': [['pārśvetivipulāṃ', 'pārśve’tivipulāṃ']],
  '5/44.16': [['ativegotivegena', 'ativego’tivegena']],
  '5/44.17': [['dhanurnaratho', 'dhanurna ratho']],
  '5/44.18': [['bhūvau', 'bhūmau']],
  '5/44.19': [['kopasaṃrakta locanaḥ', 'kopasaṃraktalocanaḥ']],
  '5/44.20': [['prahasta putre', 'prahastaputre']],
  '5/45.14': [['tatasteṣvavasan neṣu', 'tatasteṣvavasanneṣu']],
  '5/46.6': [['prati tarkayan', 'pratitarkayan']],
  '5/46.12': [['saha sugrīvo', 'sahasugrīvo']],
  '5/47.1': [['prasamaikṣatākṣam', 'prasamaikṣatākṣatam']],
  '5/47.7': [['sahatoraṇasthitaṃ', 'sa hi toraṇasthitaṃ']],
  '5/47.8': [['vismitajātasambhramaṃ', 'vismitajātasambhramaḥ']],
  '5/47.11': [['samudīrṇamānasaṃ', 'samudīrṇamānasaḥ']],
  '5/47.13': [['vīryasaṃyugaṃ', 'vīkṣya saṃyugaṃ']],
  '5/47.15': [['vivṛttanetraḥ', 'vivṛttalocanaḥ']],
  '5/47.28': [['mānasaḥsamīkṣate', 'mānasaḥ samīkṣate']],
  '5/48.13': [['matiśreṣṭha', 'matiḥ śreṣṭhā']],
  '5/48.37': [['mahābāhuṃ mārutātmajamindrajit', 'mahābāhurmārutātmajamindrajit']],
  '5/48.52': [['kālamuṣṭibhiḥ', 'kāṣṭhamuṣṭibhiḥ']],
  '5/50.6': [['vā kaṃ kāryaṃ', 'vā kiṃ kāryaṃ']],
  '5/51.3': [['śrṛṇu', 'śṛṇu']],
  '5/51.6': [['saha bhrātā', 'saha bhrātrā']],
  '5/51.39': [['sarvālm̐ lokān', 'sarvām̐llokān']],
  '5/53.18': [['sukhamirandamaḥ', 'sukhamarindamaḥ']],
  '5/54.27': [['patantyorejire', 'patantyo rejire']],
  '5/58.55': [['saprākāramavaplutya', 'sa prākāramavaplutya']],
  '5/58.72': [['kiṃsvidvīrya tavānārya', 'kiṃsvidvīryaṃ tavānārya']],
  '5/58.126': [['tamāsīnaṃ śataguṇaṃ', 'carmāsinaṃ śataguṇaṃ']],
  '5/59.6': [['asmin nevaṅgate', 'asminnevaṅgate']],
  '5/60.end': [['ṣaṣṭhitamaḥ', 'ṣaṣṭitamaḥ']],
  '5/63.32': [['pradhānānśākhā', 'pradhānān śākhā']],
  '5/63.end': [['ṣaṭpañcāśaḥ', 'triṣaṣṭitamaḥ']],
  '5/64.39': [['so’bhavadhṛṣṭamānasaḥ', 'so’bhavaddhṛṣṭamānasaḥ']],
  '5/67.4': [['janayati vyathā', 'janayati vyathām']],
  '5/68.6': [['dukhād', 'duḥkhād']],
}

/**
 * Chapters that the source fills with another chapter by mistake, with the same chapter of the critical edition. The
 * page of 3.16, Lakṣmaṇa on winter, repeats the text of 3.14.
 */
const FROM_CRITICAL: Record<string, string> = { '3/16': '3/15' }

/** An added chapter that the source prints at the end of 3.56 and that has no number in the count of chapters. */
const ADDED = /^56अ प्रक्षिप्तः/

const arabic = (text: string) => text.replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))

/** Signs that the typing left in the wrong place, and letters of other languages. None of them changes a word. */
export const mendSigns = (text: string): string =>
  text
    .replace(/[\u200b-\u200f\ufeff\u00ad\u093a\u093c\u25cc]/g, '')
    .replace(/ॆ/g, 'े')
    .replace(/ऱ/g, 'र')
    // Letters that a converter from Roman typing left standing.
    .replace(/ज्J/g, 'ज्ञ्')
    .replace(/ण्J/g, 'ञ्')
    .replace(/L/g, 'ल्')
    .replace(/च्C/g, 'च्छ्')
    .replace(/Y/g, 'य्')
    .replace(/्E/g, 'े')
    .replace(/्O/g, 'ो')
    .replace(/्([अ-ऌएऐओऔ])(?=[ऀ-ॿ])/g, (_, vowel: string) => ({ अ: '', आ: 'ा', इ: 'ि', ई: 'ी', उ: 'ु', ऊ: 'ू', ऋ: 'ृ', ए: 'े', ऐ: 'ै', ओ: 'ो', औ: 'ौ' })[vowel] ?? `्${vowel}`)
    .replace(/([ऀ-ॿ]):/g, '$1ः') // a colon typed for the visarga
    .replace(/्ि((?:[क-ह]्)*[क-ह])/g, '्$1ि') // "त्ित्र" for "त्त्रि"
    .replace(/([ा-ौ])ि((?:[क-ह]्)*[क-ह])/g, '$1$2ि') // "मूिर्च्छ" for "मूर्च्छि"
    .replace(/([ा-ौ])\1/g, '$1')
    .replace(/ं्/g, 'ं')
    .replace(/््/g, '्')
    .replace(/्([ा-ौ])/g, '$1')

/** The verses of one page. A half verse ends at a bar; until then its rows belong together. */
export function readPage(wiki: string): { verses: BookVerse[]; problems: string[] } {
  const problems: string[] = []
  const verses: BookVerse[] = []
  const body = mendSigns(plainText(wiki.replace(/\[\[[^\]|]*:[^\]]*\]\]/g, '').replace(/।\t*\[http[^\]]*\]/g, '।')).split(/^==/m)[0]!)
  let lines: string[] = []
  let part = ''
  const endLine = () => {
    // Some verses are followed by the last letters of another line, left behind by an edit. It begins in mid-letter.
    if (/^\s*[ा-्]/.test(part)) {
      problems.push(`left out a scrap: ${part.trim()}`)
      part = ''
    }
    const { roman, unknown } = romanLine(part)
    if (unknown.length) problems.push(`could not read ${unknown.join(' ')} in ${part}`)
    if (roman && roman !== '’') {
      if (toRoman(toDevanagari(roman)) !== roman) problems.push(`does not survive a change of script: ${roman}`)
      lines.push(roman)
    }
    part = ''
  }
  const endVerse = (number?: string) => {
    endLine()
    // Longer metres are printed a quarter to a line. Two quarters make a line here, as in the rest of the book.
    if (lines.length % 2 === 0 && lines.every((line) => countSyllables(line) < 16)) lines = lines.flatMap((line, i) => (i % 2 ? [] : [`${line} ${lines[i + 1]}`]))
    if (lines.length) verses.push({ ...(number ? { number } : {}), lines })
    lines = []
  }
  let read = ''
  for (const row of arabic(body).split('\n')) {
    // A number can stand in a row of its own.
    if (!/[ऄ-ह]/.test(row) && !(lines.length + part.length && /^[\s।॥|]+\d[\d.]*[\s।॥|]*$/.test(row))) continue
    if (NOTES.some((note) => row.includes(note))) continue
    if (ADDED.test(row)) {
      endVerse()
      verses.push({ prose: true, lines: ['prakṣiptaḥ sargaḥ'] })
      continue
    }
    if (/सर्गः?[\s॥।|\d.\-–:'’”]*$/.test(row) && /रामायणे|काण्डे|आदि\s?काव्ये/.test(row)) {
      endVerse()
      // The heading names the chapter, which the app does already. The closing line is part of the text.
      if (/इति|इत्या/.test(row)) verses.push({ prose: true, lines: [romanLine(row).roman.replace(/^’|\s*’$/g, '')] })
      continue
    }
    let closed = false // a number has been read in this row
    for (const [, words, bars, number] of row.matchAll(/([^।॥|\d]*)([।॥|\s]*)([\d][\d.\-–\s/]*)?[।॥|\s]*/g)) {
      // What follows a number in the same row is the tail of an earlier line, left behind by an edit.
      if (closed && words?.trim() && read.includes(words.trim())) {
        problems.push(`left out a scrap: ${words.trim()}`)
        continue
      }
      read += words
      if (words?.trim()) part += /[-–]\s*$/.test(part) ? words.replace(/^\s+/, '').replace(/^/, '\u0000') : ` ${words}`
      part = part.replace(/[-–]\s*\u0000/, '')
      if (number) closed = true
      if (number) endVerse(number.trim().split(/[^\d]+/).filter(Boolean).at(-1))
      else if (/[।॥|]/.test(bars ?? '')) endLine() // Without a number even a double bar only ends the line.
    }
    // A half verse whose bar was forgotten.
    if (part && !/[-–]\s*$/.test(part) && countSyllables(romanLine(part).roman) === 16) endLine()
  }
  endVerse()
  // The added chapter counts from 1 again, so its numbers get a letter.
  const added = verses.findIndex(({ prose, lines: [line] }) => prose && line === 'prakṣiptaḥ sargaḥ')
  if (added >= 0) for (const verse of verses.slice(added)) if (verse.number) verse.number += 'a'
  // A slip in the numbers, when the next verse goes on as if there were none.
  const numbered = verses.slice(0, verses.findIndex(({ prose }) => prose) + 1 || undefined).filter(({ prose }) => !prose)
  const slips = numbered.filter(({ number }, v) => v && Number(number) <= Number(numbered[v - 1]!.number)).length
  if (Number(numbered.at(-1)?.number) === numbered.length || slips > 3)
    for (const [v, verse] of numbered.entries()) {
      if (verse.number !== String(v + 1)) problems.push(`number ${verse.number} read as ${v + 1}`)
      verse.number = String(v + 1)
    }
  for (const [v, verse] of numbered.entries()) {
    const before = v ? Number(numbered[v - 1]!.number) : 0
    const later = numbered.slice(v + 1).findIndex(({ number }, i) => Number(number) === before + 2 + i)
    if (Number(verse.number) !== before + 1 && later >= 0) {
      problems.push(`number ${verse.number} read as ${before + 1}`)
      verse.number = String(before + 1)
    }
  }
  // Lines without a number after the closing line, such as the end of a whole book.
  const close = added >= 0 ? -1 : verses.findIndex(({ prose }) => prose)
  for (const verse of close < 0 ? [] : verses.slice(close)) if (!verse.number) verse.prose = true
  return { verses, problems }
}

/** How many words meet the next one without the sound change that a recited line has, from 0 to 1. */
export function apart(lines: string[]): number {
  const words = lines.flatMap((line) => line.split(' ').slice(0, -1))
  const met = lines.flatMap((line) => line.split(' ').slice(1))
  const loose = words.filter((word, i) => isVowel(toSounds(met[i]!)[0]) && !/[ḥo’e]$/.test(word)).length
  return loose / Math.max(words.length, 1)
}

/** Half verses of the critical edition by their skeleton. */
const lines = new Map<number, Map<string, string>>()
function critical(book: number): Map<string, string> {
  let known = lines.get(book)
  const folder = process.argv[3] && new URL(`${book}/`, pathToFileURL(`${process.argv[3]}/`))
  if (!known) {
    known = new Map()
    if (folder) for (const file of readdirSync(folder)) for (const row of readFileSync(new URL(file, folder), 'utf8').split('\n')) if (row && !/^\d+$/.test(row)) known.set(skeleton(row), row)
    lines.set(book, known)
  }
  return known
}

/** One chapter of the critical edition. */
function criticalChapter(place: string): BookVerse[] {
  if (!process.argv[3]) throw new Error(`${place} is taken from the critical edition: name its folder`)
  const blocks = readFileSync(new URL(`${place}.txt`, pathToFileURL(`${process.argv[3]}/`)), 'utf8').trim().split(/\n\s*\n/)
  return blocks.map((block) => {
    const [number, ...rows] = block.split('\n')
    return { number: number!, lines: rows }
  })
}

const METRES = new Set([11, 12, 16, 22, 23, 24, 26, 28, 30, 34, 38, 42])
/** Joins the words of a chapter that is printed taken apart. A line that then has a wrong length stays as printed. */
function rejoin(verses: BookVerse[], known: Map<string, string>): string {
  const count = { edition: 0, joined: 0, left: 0 }
  for (const verse of verses.filter(({ prose }) => !prose))
    verse.lines = verse.lines.map((line) => {
      const tidy = line
        .replace(/gacc(?!h)/g, 'gacch')
        .replace(/pṛcc(?!h)/g, 'pṛcch')
        .replace(/(^| )icc(?!h)/g, '$1icch')
        .replace(/āmaḥ (?=[ct])/g, 'ān ') // "gulmāmaḥ ca" for gulmān ca, recited gulmāṃśca
        .replace(/aiaḥ/g, 'aiḥ')
        .replace(/ṛṛ/g, 'ṝ')
        .replace(/jn/g, 'jñ')
        .replace(/duhkh/g, 'duḥkh')
        .replace(/nj/g, 'ñj')
        .replace(/m(?=[kgcjṭḍtdnśṣsh])/g, 'ṃ')
        .replace(/ṃ(?=[cj])/g, 'ñ')
        .replace(/ṃ(?=[td])/g, 'n')
        .replace(/ṃ(?=[kg])/g, 'ṅ')
      const joined = joinWords(tidy)
      const same = known.get(skeleton(joined))
      if (same) {
        count.edition++
        return same
      }
      if (METRES.has(countSyllables(joined))) {
        count.joined++
        return joined
      }
      count.left++
      return tidy
    })
  return `${count.edition}/${count.joined}/${count.left}`
}

/** Word breaks and meanings are added to the chapters later. They stay with every verse whose text is still the same. */
export function keepAdded(old: string, fresh: string): string {
  const bare = (block: string) => block.split('\n').filter((row) => !/^[+=] /.test(row)).join('\n')
  const blocks = (text: string) => text.trim().split(/\n\s*\n/)
  const known = new Map(blocks(old).map((block) => [bare(block), block]))
  return `${blocks(fresh).map((block) => known.get(block) ?? block).join('\n\n')}\n`
}

if (process.argv[1]?.endsWith('ramayana.ts')) {
  const pages: { title: string; text: string }[] = gunzipSync(readFileSync(process.argv[2]!)).toString().trim().split('\n').map((row) => JSON.parse(row))
  for (const [b, name] of BOOKS.entries()) {
    const lengths: Record<number, number> = {}
    const jumps: string[] = []
    const loose: string[] = []
    let count = 0
    for (const page of pages) {
      const chapter = arabic(page.title).match(new RegExp(`^रामायणम्/${name}/सर्गः\\s*(\\d+)$`))?.[1]
      if (!chapter) continue
      const instead = FROM_CRITICAL[`${b + 1}/${chapter}`]
      const { verses, problems } = instead ? { verses: criticalChapter(instead), problems: [] } : readPage(page.text)
      for (const problem of problems) console.log(`${b + 1}/${chapter}: ${problem}`)
      let result = ''
      if (apart(verses.flatMap(({ lines }) => lines)) > 0.07) {
        result = rejoin(verses, critical(b + 1))
        loose.push(`${chapter} ${result}`)
      }
      let last = 0
      for (const verse of verses) {
        const place = `${b + 1}/${chapter}.${verse.prose ? 'end' : verse.number}`
        for (const [printed, corrected] of (verse.prose && verse !== verses.at(-1) ? undefined : CORRECTIONS[place]) ?? []) {
          if (verse.lines.filter((line) => line.includes(printed)).length !== 1) throw new Error(`${place} does not have "${printed}" once`)
          verse.lines = verse.lines.map((line) => line.replace(printed, corrected))
        }
        if (verse.prose) continue
        count++
        if (verse.number?.endsWith('a')) continue
        if (Number(verse.number) !== last + 1) jumps.push(`${chapter}:${last}>${verse.number ?? '-'}`)
        last = Number(verse.number ?? last)
        for (const line of verse.lines) lengths[countSyllables(line)] = (lengths[countSyllables(line)] ?? 0) + 1
      }
      const folder = new URL(`${b + 1}/`, OUT)
      mkdirSync(folder, { recursive: true })
      const file = new URL(`${chapter}.txt`, folder)
      writeFileSync(file, existsSync(file) ? keepAdded(readFileSync(file, 'utf8'), chapterText(verses)) : chapterText(verses))
    }
    console.log(`\n${b + 1}: ${count} verses`, JSON.stringify(lengths), `\njumps ${jumps.length}:`, jumps.slice(0, 50).join(' '), '\nloose', loose.join(', '))
  }
}
