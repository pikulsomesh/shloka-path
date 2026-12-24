// Packs the long books for the app: an index for each, and its chapters in files of about 200 KB. The translated meanings
// are packed beside them, one file for each file of chapters, so that a chapter never fetches those of the whole book.
// vite.config.ts runs this first, so the packed files are never edited or committed.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { BookInfo } from '../../content/books.types.ts'
import type { BookIndex, PackedChapter } from '../../app/books/types.ts'
import { currentTranslations, languagesOf } from '../book-translations.ts'
import { readChapter } from './format.ts'

const SIZE = 200_000
const root = fileURLToPath(new URL('../../content/books/', import.meta.url))
const out = fileURLToPath(new URL('../../app/books/packed/', import.meta.url))
const outIn = fileURLToPath(new URL('../../app/books/packed-in/', import.meta.url))

const save = (path: string, data: unknown) => {
  const text = JSON.stringify(data)
  // Unchanged files are left alone, so that a running development server does not reload for nothing.
  if (!existsSync(path) || readFileSync(path, 'utf8') !== text) writeFileSync(path, text)
}

export function packBook(info: BookInfo, chapterSource: (division: string, chapter: string) => string): { index: BookIndex, files: Record<string, Record<string, PackedChapter>> } {
  const files: Record<string, Record<string, PackedChapter>> = {}
  const divisions = info.divisions.map((division) => {
    let file = ''
    let size = Infinity
    let count = 0
    let total = 0
    const chapters = division.chapters.map((chapter) => {
      const verses = readChapter(chapterSource(division.id, chapter.id))
      const bytes = Buffer.byteLength(JSON.stringify(verses))
      // A file holds chapters of one division, so a change in one part of the book leaves the other files as they were.
      if (size + bytes > SIZE) {
        file = `${division.id}-${String(++count).padStart(2, '0')}`
        files[file] = {}
        size = 0
      }
      size += bytes
      total += bytes
      files[file]![`${division.id}/${chapter.id}`] = verses
      const numbered = verses.filter(({ number }) => number)
      const meanings = numbered.length > 0 && numbered.every(({ meaning }) => meaning)
      return { ...chapter, file, ...(meanings && { meanings: true as const }), verses: verses.filter((verse) => (verse.number || !verse.prose) && verse.lines.length).length }
    })
    return { ...division, chapters, bytes: total }
  })
  // A book that has all its meanings says so once, on its page.
  const complete = info.meanings || divisions.every(({ chapters }) => chapters.every(({ meanings }) => meanings))
  if (complete) for (const { chapters } of divisions) for (const chapter of chapters) delete chapter.meanings
  return { index: { ...info, divisions, ...(complete && { meanings: true as const }) }, files }
}

/** The translated meanings of a book, in files with the same names as those of its chapters. */
export function packMeanings(files: Record<string, Record<string, unknown>>, translations: Record<string, string>): Record<string, Record<string, string>> {
  const fileOf = new Map(Object.entries(files).flatMap(([file, chapters]) => Object.keys(chapters).map((chapter) => [chapter, file] as const)))
  const packed: Record<string, Record<string, string>> = {}
  for (const [address, text] of Object.entries(translations)) (packed[fileOf.get(address.slice(0, address.lastIndexOf('/')))!] ??= {})[address] = text
  return packed
}

function saveMeanings(book: string, files: Record<string, Record<string, unknown>>): void {
  for (const language of languagesOf(book)) {
    const folder = join(outIn, language, book)
    mkdirSync(folder, { recursive: true })
    const packed = packMeanings(files, currentTranslations(language, book))
    for (const old of readdirSync(folder)) if (!packed[old.replace('.json', '')]) rmSync(join(folder, old))
    for (const [name, meanings] of Object.entries(packed)) save(join(folder, `${name}.json`), meanings)
  }
}

export function packBooks(): void {
  const ids = existsSync(root) ? readdirSync(root, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name) : []
  mkdirSync(out, { recursive: true })
  for (const old of readdirSync(out)) if (old !== 'list.json' && !ids.includes(old)) rmSync(join(out, old), { recursive: true })
  mkdirSync(outIn, { recursive: true })
  for (const language of readdirSync(outIn))
    for (const old of readdirSync(join(outIn, language))) if (!ids.includes(old) || !languagesOf(old).includes(language)) rmSync(join(outIn, language, old), { recursive: true })
  const list = ids.flatMap((id) => {
    const info: BookInfo = JSON.parse(readFileSync(join(root, id, 'book.json'), 'utf8'))
    if (info.id !== id) throw new Error(`content/books/${id}/book.json has the id "${info.id}"`)
    const { index, files } = packBook(info, (division, chapter) => {
      try {
        return readFileSync(join(root, id, division, `${chapter}.txt`), 'utf8')
      } catch {
        throw new Error(`content/books/${id}/${division}/${chapter}.txt is missing`)
      }
    })
    const folder = join(out, id)
    mkdirSync(folder, { recursive: true })
    const wanted = new Set(['index.json', ...Object.keys(files).map((name) => `${name}.json`)])
    for (const old of readdirSync(folder)) if (!wanted.has(old)) rmSync(join(folder, old))
    save(join(folder, 'index.json'), index)
    for (const [name, chapters] of Object.entries(files)) save(join(folder, `${name}.json`), chapters)
    saveMeanings(id, files)
    const language = info.language ?? 'sa'
    const bytes = (start = '') => Object.entries(files).reduce((sum, [name, chapters]) => sum + (name.startsWith(start) ? Buffer.byteLength(JSON.stringify(chapters)) : 0), 0)
    const alone = index.divisions.flatMap(({ id: division, alone, chapters }) => (alone ? [{ id, division, ...alone, language, chapters: chapters.length, bytes: bytes(`${division}-`) }] : []))
    return [{ id, title: info.title, about: info.about, order: info.order, language, chapters: index.divisions.reduce((sum, division) => sum + division.chapters.length, 0), bytes: bytes() }, ...alone]
  })
  save(join(out, 'list.json'), list.sort((a, b) => a.order - b.order))
}
