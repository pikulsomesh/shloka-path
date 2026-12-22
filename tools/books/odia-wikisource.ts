// Turns the pages saved from Odia Wikisource into the chapter files of the Lakshmi Purana and the Odia Bhagabata.
// Run it with: node tools/books/odia-wikisource.ts. The pages are in content/sources/odia/pages.jsonl.gz.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { tidyOdia } from '../../app/lib/odia.ts'

export interface Page { title: string; rev: number; time: string; contributors: string[]; text: string }

const DIGITS = '[୦-୯०-९0-9]'
const latin = (digits: string) => digits.replace(/[୦-୯]/g, (d) => String(d.charCodeAt(0) - 0xb66)).replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966))

/** The plain rows of a page: no templates, tags or bold marks. */
export function rows(wikitext: string): string[] {
  return tidyOdia(wikitext)
    .replace(/<!--[\s\S]*?-->|<ref[^>/]*\/>|<ref[\s\S]*?<\/ref>/g, '')
    .replace(/\{\{header[\s\S]*?\n\}\}/g, '')
    .replace(/\{\{[^{}|]*\|/g, '')
    .replace(/\{\{[^{}]*\}\}|\}\}/g, '')
    .replace(/\[\[(ଫାଇଲ|File|Image|ଶ୍ରେଣୀ|Category):.*\]\]/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?[a-z][^>]*>/gi, '\n')
    .replace(/'{2,}/g, '')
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

const ODIA_BOOKS = ['Prathama', 'Dvitīya', 'Tr̥tīya', 'Caturtha', 'Pañcama', 'Ṣaṣṭha', 'Saptama', 'Aṣṭama', 'Navama', 'Daśama', 'Ekādaśa', 'Dvādaśa', 'Traẏodaśa']

const root = fileURLToPath(new URL('../../content/', import.meta.url))
export const pages = (): Page[] =>
  gunzipSync(readFileSync(`${root}sources/odia/pages.jsonl.gz`)).toString('utf8').trim().split('\n').map((line) => JSON.parse(line))
