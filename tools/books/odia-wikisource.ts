// Turns the pages saved from Odia Wikisource into the chapter files of the Lakshmi Purana and the Odia Bhagabata.
// Run it with: node tools/books/odia-wikisource.ts. The pages are in content/sources/odia/pages.jsonl.gz.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import type { BookInfo } from '../../content/books.types.ts'
import { tidyOdia } from '../../app/lib/odia.ts'

export interface Page { title: string; rev: number; time: string; contributors: string[]; text: string }

const DIGITS = '[୦-୯०-९0-9]'
const latin = (digits: string) => digits.replace(/[୦-୯]/g, (d) => String(d.charCodeAt(0) - 0xb66)).replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))

/** The plain rows of a page: no templates, tags or bold marks. */
export function rows(wikitext: string): string[] {
  return tidyOdia(wikitext)
    // An old Odia font left control characters behind: two were quotation marks and the others stand for nothing.
    .replace(/\u0091|\u0092/g, '’')
    .replace(/[\u0080-\u009f]/g, '')
    .replace(/ଅା/g, 'ଆ')
    .replace(/ଅେ/g, 'ଏ')
    .replace(/<!--[\s\S]*?-->|<ref[^>/]*\/>|<ref[\s\S]*?<\/ref>/g, '')
    .replace(/\{\{header[\s\S]*?\n\}\}/g, '')
    .replace(/\{\{[^{}|]*\|/g, '')
    .replace(/\{\{[^{}]*\}\}|\}\}/g, '')
    .replace(/\[\[(ଫାଇଲ|File|Image|ଶ୍ରେଣୀ|Category):.*\]\]/gi, '')
    .replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '\n')
    .replace(/'{2,}/g, '')
    .replace(/'/g, '’')
    .replace(/&nbsp;/g, ' ')
    .split('\n')
    .map((row) => row.trim())
    .filter(Boolean)
}

export interface Block { number?: string; speaker?: string; kind?: string; prose?: true; lines: string[]; meaning?: string }

export const write = (blocks: Block[]): string =>
  blocks
    .map(({ number, speaker, kind, prose, lines, meaning }) =>
      [number, speaker && `@ ${speaker}`, kind && `~ ${kind}`, ...lines.map((line) => (prose ? `> ${line}` : line)), meaning && `= ${meaning}`].filter(Boolean).join('\n'))
    .join('\n\n') + '\n'

/** Takes the bars and the number off the end of a line. */
export function ending(row: string): { text: string; closed: boolean; number?: string } {
  const [, text, bars, number] = row.match(new RegExp(`^(.*?)\\s*([।॥|]*)\\s*(${DIGITS}+)?\\s*[।॥|.]*$`))!
  return { text: text!.trim(), closed: /॥|\|\||।।/.test(bars!) || number !== undefined, ...(number && { number: latin(number) }) }
}

/** The Lakshmi Purana: a couplet is two rows, and its number stands at the end of the second. */
export function couplets(source: string[]): Block[] {
  const blocks: Block[] = []
  let lines: string[] = []
  for (const row of source) {
    if (/^:*॥.*॥$/.test(row)) {
      blocks.push({ prose: true, lines: [row.replace(/[:॥]/g, '').trim()] })
      continue
    }
    const { text, number } = ending(row)
    lines.push(text)
    if (number === undefined) continue
    blocks.push({ lines })
    lines = []
  }
  if (lines.length) throw new Error(`Left over: ${lines.join(' / ')}`)
  return blocks
}

/** What was mended or left as it was, for the notes to the reader. */
export interface Report { slips: string[]; unnumbered: number; jumps: string[]; oneHalf: string[]; odd: string[] }

/**
 * The number each couplet gets. A printed number that breaks the count is a typing slip when the couplets after it go on
 * as if it were right, and is then corrected. Where the count itself jumps ahead, the jump is kept, because couplets may be
 * missing there. Where it falls back, a letter keeps the numbers apart.
 */
export function settle(printed: (number | undefined)[], report: Pick<Report, 'slips' | 'jumps'>, where = ''): (string | undefined)[] {
  let last = 0
  const used = new Set<string>()
  return printed.map((number, i) => {
    const next = last + 1
    const goesOn = (from: number) => [1, 2, 3].filter((k) => printed[i + k] === from + k).length
    if (number === undefined) {
      if (!last || !goesOn(next)) return undefined
      number = next
    } else if (number !== next) {
      if (goesOn(next) >= goesOn(number)) {
        report.slips.push(`${where} ${number} for ${next}`)
        number = next
      } else if (number > next) report.jumps.push(`${where} ${last} to ${number}`)
      else report.jumps.push(`${where} back from ${last} to ${number}`)
    }
    last = number
    let label = String(number)
    for (let letter = 97; used.has(label); letter++) label = number + String.fromCharCode(letter)
    used.add(label)
    return label
  })
}

const SPEAKER = /^(.*?)\s*(ଉବାଚ|ଉଚାବ|ଉବଚ)$|^(.*ଭଗବାନୁବାଚ)$/
const COLOPHON = /^ଇତି\s?ଶ୍ର/

/** One book (skandha) of the Bhagabata, chapter by chapter. A row is a whole couplet, or a half where the metre is longer. */
export function skandha(book: number, source: string[], report: Report): Block[][] {
  const chapters: Block[][] = []
  let blocks: (Block & { printed?: number })[] = []
  let opening = true
  let half: string[] = []
  let closing: string[] = []
  let speaker: string | undefined
  const where = () => `${book}.${Math.max(chapters.length, 1)}`
  const add = (block: Block & { printed?: number }) => {
    blocks.push({ ...block, ...(speaker && { speaker }) })
    speaker = undefined
  }
  const verse = (printed?: number) => {
    if (!half.length) return
    add({ lines: half, ...(opening ? { kind: 'Sanskrit' } : {}), ...(printed !== undefined && { printed }) })
    half = []
  }
  const finish = () => {
    verse()
    if (closing.length) blocks.push({ prose: true, lines: [closing.join(' ')] })
    closing = []
    if (speaker) report.odd.push(`${where()}: nothing follows ${speaker}`)
    speaker = undefined
  }

  for (const row of source) {
    const heading = row.match(/^=+\s*(.*?)\s*=+$/)?.[1]
    if (heading !== undefined && heading.includes('ଅର୍ଥଦୀପିକା')) break // A modern word list after book 12.
    if (heading !== undefined && heading.includes('ଅଧ୍ୟାୟ')) {
      finish()
      // What stands before the first heading opens the first chapter.
      if (!chapters.length) chapters.push(blocks)
      else chapters.push((blocks = []))
      continue
    }
    if (heading !== undefined && !SPEAKER.test(heading)) {
      finish()
      continue // The two halves of book 10 have a heading of their own, which book.json gives as a note.
    }
    const plain = (heading ?? row).replace(/^;\s*/, '').replace(/\s*[।॥]$/, '')
    const speaks = plain.match(SPEAKER)
    if (speaks && !/[।॥]/.test(plain)) {
      verse()
      speaker = speaks[3] ?? `${speaks[1]!.trim()} ଉବାଚ`
      continue
    }
    if (row === ';ରାଜା ବଚନ') {
      speaker = 'ରାଜା ବଚନ'
      continue
    }
    if (row.startsWith(';')) {
      verse()
      add({ prose: true, lines: [plain] })
      continue
    }
    if (/^[•\s=]+$/.test(row)) continue
    if (closing.length || COLOPHON.test(row)) {
      verse()
      closing.push(row.replace(/\s*[।॥]+$/, ''))
      continue
    }

    // The old font also turned a bar into two vowel signs.
    const { text, closed, number } = ending(row.replace(/(?<=\S)।(?=[^\s।॥०-९୦-୯])/, '').replace(/ାା(?=\s|$)/g, ' ॥').replace(/(?<=[०-९୦-୯])[^\s०-९୦-୯॥।]$/, '').replace(new RegExp(`(?<=${DIGITS}) (?=${DIGITS}+$)`), ''))
    const halves = text.split(/\s*[।॥]+\s*/).filter(Boolean)
    const printed = number === undefined ? undefined : Number(number)
    if (halves.length === 2) {
      verse()
      opening = false
      add({ lines: halves, ...(printed !== undefined && { printed }) })
    } else if (halves.length > 2) report.odd.push(`${where()}: ${row}`)
    else if (!halves.length) continue // A number on a row of its own; the count supplies it.
    else {
      half.push(halves[0]!)
      if (!closed) continue
      if (half.length === 1) report.oneHalf.push(`${where()}: ${row}`)
      if (half.length !== 2 && !opening && half.length !== 1) report.odd.push(`${where()}: ${half.join(' / ')}`)
      verse(printed)
    }
  }
  finish()

  return chapters.map((chapter, c) => {
    // The Sanskrit verses at the opening have a count of their own, so only the Odia couplets keep their numbers.
    const counted = chapter.filter((block) => !block.prose && !block.kind) as (Block & { printed?: number })[]
    const numbers = settle(counted.map((block) => block.printed), report, `${book}.${c + 1}`)
    const byBlock = new Map(counted.map((block, i) => [block as Block, numbers[i]]))
    return chapter.map(({ printed, ...block }: Block & { printed?: number }) => block).map((block, i) => {
      const number = byBlock.get(chapter[i]!)
      if (!number && !block.prose && !block.kind) report.unnumbered++
      return number ? { number, ...block } : block
    })
  })
}

const root = fileURLToPath(new URL('../../content/', import.meta.url))
export const pages = (): Page[] =>
  gunzipSync(readFileSync(`${root}sources/odia/pages.jsonl.gz`)).toString('utf8').trim().split('\n').map((line) => JSON.parse(line))

/** Where the app's parts of the Lakshmi Purana begin, counted in couplets. The book itself has no parts. */
const PARTS = [0, 131, 152, 298, 360, 470]

/** Joins the meanings to the couplets. Each line of the file starts with the first word of its couplet, so none can slip. */
export function withMeanings(blocks: Block[], file: string): Block[] {
  const meanings = file.trim().split('\n').map((line) => line.split('|') as [string, string])
  const verses = blocks.filter((block) => !block.prose)
  if (verses.length !== meanings.length) throw new Error(`${verses.length} couplets and ${meanings.length} meanings`)
  let at = 0
  return blocks.map((block) => {
    if (block.prose) return block
    const [first, meaning] = meanings[at++]!
    if (!block.lines[0]!.startsWith(tidyOdia(first).trim())) throw new Error(`Meaning ${at} is for "${first}", not "${block.lines[0]}"`)
    return { ...block, meaning }
  })
}

/**
 * Joins the meanings to a chapter of the Bhagabata. Each line of the file is a couplet's number and its meaning, and a
 * chapter counts only when every numbered couplet has one. A couplet that the source leaves without a number is named by
 * its place after the last number, as in "10+1", and may stay without a meaning, as the closing lines of a chapter do.
 */
export function withNumberedMeanings(blocks: Block[], file: string, where: string): Block[] {
  const meanings = new Map(file.trim().split('\n').map((line) => {
    const [, number, meaning] = line.match(/^(\d+[a-z]?(?:\+\d+)?) (.+)$/) ?? []
    if (!number) throw new Error(`${where}: cannot read "${line}"`)
    return [number, meaning!]
  }))
  let last = '0'
  let after = 0
  const names = blocks.map(({ number }) => {
    if (!number) return `${last}+${++after}`
    after = 0
    return (last = number)
  })
  const missing = names.filter((name) => !name.includes('+') && !meanings.has(name))
  const extra = [...meanings.keys()].filter((name) => !names.includes(name))
  if (missing.length || extra.length) throw new Error(`${where}: no meaning for ${missing.join(' ') || 'none'}; no couplet for ${extra.join(' ') || 'none'}`)
  return blocks.map((block, at) => (meanings.has(names[at]!) ? { ...block, meaning: meanings.get(names[at]!)! } : block))
}

/** The meanings file of a chapter, or nothing where the meanings are still to come. */
export const meaningsOf = (book: number, chapter: number): string | undefined => {
  const file = `${root}sources/odia/bhagabata-meanings/${book}/${chapter}.txt`
  return existsSync(file) ? readFileSync(file, 'utf8') : undefined
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const save = (book: string, division: string, chapters: Block[][]) => {
    const folder = `${root}books/${book}/${division}`
    rmSync(folder, { recursive: true, force: true })
    mkdirSync(folder, { recursive: true })
    chapters.forEach((blocks, c) => writeFileSync(`${folder}/${c + 1}.txt`, write(blocks)))
  }
  const [lakshmi, , , ...skandhas] = pages()
  const all = withMeanings(couplets(rows(lakshmi!.text)), readFileSync(`${root}sources/odia/lakshmi-meanings.txt`, 'utf8'))
  save('lakshmi-purana', '1', PARTS.map((from, p) => all.slice(from, PARTS[p + 1]).map((block, i) => (block.prose ? block : { number: String(i + 1), ...block }))))

  const report: Report = { slips: [], unnumbered: 0, jumps: [], oneHalf: [], odd: [] }
  const books = skandhas.map((page, b) => skandha(b + 1, rows(page.text), report).map((blocks, c) => {
    const meanings = meaningsOf(b + 1, c + 1)
    return meanings ? withNumberedMeanings(blocks, meanings, `${b + 1}.${c + 1}`) : blocks
  }))
  books.forEach((chapters, b) => save('odia-bhagabata', String(b + 1), chapters))

  // A chapter that has fewer couplets than its last number says so at the top.
  const file = `${root}books/odia-bhagabata/book.json`
  const info: BookInfo = JSON.parse(readFileSync(file, 'utf8'))
  info.divisions.forEach((division, b) => {
    division.chapters = books[b]!.map((blocks, c) => {
      const verses = blocks.filter((block) => block.number)
      const skips = report.jumps.filter((jump) => jump.startsWith(`${b + 1}.${c + 1} `) && !jump.includes('back')).map((jump) => jump.replace(/^\S+ /, 'from '))
      const missing = Number.parseInt(verses.at(-1)!.number!) > verses.length && skips.length
      return { id: String(c + 1), ...(missing && { note: `The numbers skip ${skips.join(' and ')} in the source, so couplets may be missing there.` }) }
    })
  })
  const done = books.flatMap((chapters, b) => (chapters.every((blocks) => blocks.some((block) => block.meaning)) ? [b + 1] : []))
  info.state = `The whole Odia text of the source. ${done.length === books.length ? 'Every book has' : done.length ? `So far book${done.length > 1 ? 's' : ''} ${done.join(', ').replace(/, (\d+)$/, ' and $1')} ${done.length > 1 ? 'have' : 'has'}` : 'No book has'} a first English meaning for each couplet, written by an AI. No person has checked the text or the meanings yet.`
  writeFileSync(file, `${JSON.stringify(info, null, 2)}\n`)

  console.log('Lakshmi Purana', all.length, 'blocks. Bhagabata', books.map((chapters) => chapters.length).join(' '), 'chapters,', books.flat(2).filter((block) => !block.prose && !block.kind).length, 'couplets')
  console.log(JSON.stringify(report, null, 1))
}
