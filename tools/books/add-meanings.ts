// Puts English meanings into the chapters of a long book. Each row of the input is "<chapter>.<verse> <meaning>".
// Where a source prints a number twice, "<chapter>.<verse>/2" is the second verse of that number.
//
//   node tools/books/add-meanings.ts content/books/<id>/<division> <file> [file ...]
//
// It refuses a verse that is not there, and replaces a meaning that is.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function addMeanings(chapter: string, meanings: Map<string, string>): string {
  const left = new Map(meanings)
  const seen = new Map<string, number>()
  const blocks = chapter.trim().split(/\n\s*\n/).map((block) => {
    const rows = block.split('\n')
    const time = (seen.get(rows[0]!) ?? 0) + 1
    seen.set(rows[0]!, time)
    const name = time === 1 ? rows[0]! : `${rows[0]}/${time}`
    const meaning = left.get(name)
    if (!meaning) return block
    left.delete(name)
    return [...rows.filter((row) => !row.startsWith('= ')), `= ${meaning}`].join('\n')
  })
  if (left.size) throw new Error(`No verse ${[...left.keys()].join(', ')}`)
  return `${blocks.join('\n\n')}\n`
}

if (process.argv[1]?.endsWith('add-meanings.ts')) {
  const [folder, ...files] = process.argv.slice(2)
  const chapters = new Map<string, Map<string, string>>()
  for (const row of files.flatMap((file) => readFileSync(file, 'utf8').split('\n')).filter((row) => row.trim())) {
    const [, chapter, verse, meaning] = /^(\w+)\.(\w+(?:-\w+)?(?:\/\d)?) (.+)$/.exec(row.trim()) ?? []
    if (!meaning) throw new Error(`Not a meaning: ${row}`)
    if (!chapters.has(chapter!)) chapters.set(chapter!, new Map())
    if (chapters.get(chapter!)!.has(verse!)) throw new Error(`Two meanings for ${chapter}.${verse}`)
    chapters.get(chapter!)!.set(verse!, meaning)
  }
  for (const [chapter, meanings] of chapters) {
    const at = join(folder!, `${chapter}.txt`)
    const text = addMeanings(readFileSync(at, 'utf8'), meanings)
    writeFileSync(at, text)
    const verses = text.split(/\n\s*\n/).filter((block) => /^\d/.test(block))
    console.log(`${chapter}: ${verses.filter((block) => /^= /m.test(block)).length} of ${verses.length} verses have a meaning`)
  }
}
