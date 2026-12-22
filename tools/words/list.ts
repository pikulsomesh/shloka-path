import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { countSyllables } from '../../app/lib/sanskrit.ts'

/**
 * Lists the long words of the name verses, for making one chanted clip of each.
 * Use: node tools/words/list.ts [output file]. The output is a job list for tools/audio/render.py.
 */

const LONG = 6 // syllables, as in review mode
const root = resolve(import.meta.dirname, '../..')

interface Part {
  verses: { id: string; lines: { printed: string }[] }[]
}

export function longWords() {
  const folder = join(root, 'content/texts/vsn')
  const verses = readdirSync(folder)
    .filter((name) => /-names-.*\.json$/.test(name))
    .sort()
    .flatMap((name) => (JSON.parse(readFileSync(join(folder, name), 'utf8')) as Part).verses)
  const seen = new Set<string>()
  return verses.flatMap(({ id, lines }) =>
    lines.flatMap(({ printed }, line) =>
      printed.split(' ').flatMap((text, i) => {
        if (countSyllables(text) < LONG || seen.has(text)) return []
        seen.add(text)
        return [{ id: `word-${id}-${line + 1}-${i + 1}`, text, metre: 'anushtubh', extra: { verse: id, line } }]
      }),
    ),
  )
}

if (import.meta.main) writeFileSync(process.argv[2] ?? 'words.json', JSON.stringify(longWords(), null, 1) + '\n')
