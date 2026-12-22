// Turns the saved pages of Salabega's songs into chapter files. Run it with: node tools/books/salabega.ts
// The pages are in content/sources/odia/salabega.json, the English in salabega-meanings.txt beside it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { tidyOdia } from '../../app/lib/odia.ts'
import { ending, write, type Block } from './odia-wikisource.ts'

export interface Song { id: string; title: string; rev: number; text: string }

export const songs = (): Song[] => JSON.parse(readFileSync('content/sources/odia/salabega.json', 'utf8'))

/** The rows of a song. An empty row stays, because it divides the verses on most pages. */
export function songRows({ id, text }: Song): string[] {
  let body = tidyOdia(text)
  // The printed page holds three songs. This one is the third of the book.
  if (id === 'shyama-gora') body = body.split('(୩)')[1]!.split('{{rule')[0]!
  return body
    .replace(/\{\{header[\s\S]*?\n\}\}/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\{\{larger\|[^}]*\}\}|\{\{c\||\}\}/g, '')
    .replace(/\[\[[^\]]*\]\]/g, '')
    .replace(/<[^>]*>/g, '')
    // The title and a row of stars stand above some songs.
    .replace(/^[^\n*]*\n+\s*\*{5,}/, '')
    // A letter that is not Odia was typed inside one word.
    .replace(/(?<=[\u0b00-\u0b7f])[^\s\u0b00-\u0b7f\u200c\u200d\p{P}|।॥](?=[\u0b00-\u0b7f])/gu, '')
    .replace(/ +,/g, ',')
    .replace(/।(?=[\u0b05-\u0b39])/g, '। ')
    .split('\n')
    .map((row) => row.trim().replace(/[ \t]+/g, ' '))
}

const REFRAIN = /\s*\(?ଘୋଷା\)?\s*[।|]*$/

/** The verses of a song, with the refrain named where the page or its shape shows one. */
export function verses(song: Song): Block[] {
  const rows = songRows(song)
  const refrain = (lines: string[]): Block => ({ kind: 'refrain', lines })
  if (song.id === 'dinabandhu-ho') {
    // The page has no numbers and an empty row after every line. The refrain returns after each verse.
    const lines = rows.filter(Boolean).map((row) => ending(row.replace(REFRAIN, '')).text)
    let from = 0
    let count = 0
    return [2, 4, 2, 3, 2, 4, 2].map((size, i) => {
      const part = lines.slice(from, (from += size))
      return i % 2 ? { number: String(++count), lines: part } : refrain(part)
    })
  }
  const blocks: Block[] = []
  let lines: string[] = []
  let count = 0
  const close = (number?: string) => {
    if (!lines.length) return
    const opening = !blocks.length && number === undefined && song.id !== 'eka-to-bhakata'
    if (opening) blocks.push(refrain(lines))
    else blocks.push({ number: number ?? String(++count), lines })
    lines = []
  }
  for (const row of rows) {
    if (!row) {
      if (song.id !== 'jagabandhu-he-gosain') close()
      continue
    }
    const { text, number } = ending(row.replace(REFRAIN, ''))
    lines.push(text)
    if (number !== undefined || (song.id === 'shyama-gora' && /।/.test(row))) close(number)
  }
  close()
  return blocks
}

export function meanings(): Map<string, string[]> {
  const all = new Map<string, string[]>()
  for (const row of readFileSync('content/sources/odia/salabega-meanings.txt', 'utf8').split('\n')) {
    if (!row || row.startsWith('#')) continue
    if (row.startsWith('[')) all.set(row.slice(1, -1), [])
    else [...all.values()].at(-1)!.push(row)
  }
  return all
}

export function chapter(song: Song, english = meanings()): string {
  const blocks = verses(song)
  const own = english.get(song.id) ?? []
  if (own.length !== blocks.length) throw new Error(`${song.id}: ${blocks.length} verses and ${own.length} meanings`)
  return write(blocks.map((block, i) => ({ ...block, meaning: own[i]! })))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync('content/books/salabega/1', { recursive: true })
  songs().forEach((song, i) => writeFileSync(`content/books/salabega/1/${i + 1}.txt`, chapter(song)))
}
