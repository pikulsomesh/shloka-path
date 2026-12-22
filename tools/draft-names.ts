// Turns the drafts of a list of names into its verse files and its names.data.json:
//   node tools/draft-names.ts lsn                   writes the files
//   node tools/draft-names.ts lsn 001-036           only checks one draft
// It reads content/drafts/lsn-names-001-020.txt and so on, in order, and content/sources/lsn-name-verses.json.
// Use tools/draft-verses.ts for the Viṣṇu Sahasranāma, whose names and meanings come from another source.
//
// A draft has a block for each verse, with a blank line between blocks:
//   1                                        the verse number
//   śrī-mātā śrī-mahā-rājñī ...              each printed line with hyphens, "easy to say"
//   śrī+mātā śrī+mahā+rājñī ...              under it, its names in order, split by meaning
//   The revered Mother; The great queen; ... under that, a meaning for each name
//   ! 2 note: ...                            optional notes, here for the second word of the verse
//   ! 2 other: ...                           optional other division, may be repeated
//   ! metre: ...                             why a line has an unusual number of syllables
//   ! reading 2: ...                         for line 2, where the source has a different word, and not only a slip in typing
// + joins parts and _ joins the separate words of one name. ? marks medium confidence and ?? low.
// = marks a small word that is not a name. Names are numbered in order from 1.
// Every line that differs from the source, apart from its spaces, is listed in docs/variants-<id>.md.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { toDevanagari } from '../app/lib/sanskrit.ts'
import type { Name, Part, Verse, Word } from '../content/types.ts'
import { buildLine, readDivision } from './draft-line.ts'
import { comparable, join, joinAll } from './sandhi.ts'

interface SourceVerse {
  n: number
  lines: { devanagari: string; roman: string }[]
}

const id = process.argv[2]
if (!id) throw new Error('Give the id of the text, such as lsn')
const content = new URL('../content/', import.meta.url)
const source: SourceVerse[] = JSON.parse(readFileSync(new URL(`sources/${id}-name-verses.json`, content), 'utf8'))
const names: Name[] = []
const differences: string[] = []

/** Joins a division such as "tat_tvam", with a space where it has _. */
function withSpaces(division: string): string {
  return division
    .split('_')
    .map((word) => joinAll(word.split('+')).text)
    .reduce((before, word) => {
      const { text } = join(before, word)
      return `${text.slice(0, -word.length)} ${word}`
    })
}

function draftVerse(block: string): Verse {
  const rows = block.split('\n').filter((row) => row && !row.startsWith('#'))
  const number = Number(rows.shift())
  const where = `Verse ${number}`
  const verse = source.find((item) => item.n === number)
  if (!verse) throw new Error(`${where} is not in the source`)
  const remarks = rows.filter((row) => row.startsWith('!'))
  const body = rows.filter((row) => !row.startsWith('!'))
  if (body.length !== verse.lines.length * 3) throw new Error(`${where}: ${body.length} rows for ${verse.lines.length} lines`)

  const words: Word[] = []
  const why = (kind: string) => remarks.find((remark) => remark.startsWith(`! ${kind}: `))?.slice(kind.length + 4)

  const lines = verse.lines.map((from, i) => {
    const reading = why(`reading ${i + 1}`)
    const [easy, split, meaningRow] = body.slice(i * 3, i * 3 + 3) as [string, string, string]
    const items = split.split(' ')
    const meanings = meaningRow.split(';').map((meaning) => meaning.trim())
    if (meanings.length !== items.length) throw new Error(`${where}, line ${i + 1}: ${meanings.length} meanings for ${items.length} words`)
    const line = buildLine(easy, items.map((item) => readDivision(item.replace(/^=/, ''))), `${where}, line ${i + 1}`)
    line.words = line.words.map((word, k): Word => {
      const form = withSpaces(items[k]!.replace(/^=|\?+$/g, ''))
      const meaning = meanings[k]!
      if (items[k]!.startsWith('=')) return { ...word, form, meaning }
      const n = names.length + 1
      names.push({ n, verse: number, devanagari: toDevanagari(form), roman: form, meaning, meaningSource: 'editorial' })
      return { name: n, ...word, form }
    })
    words.push(...line.words)
    // The source runs some names together, and writes ṃ or a nasal as it likes.
    if (comparable(line.printed) === comparable(from.roman)) return line
    differences.push(`| ${number} | ${line.printed} | ${from.roman} | ${reading ?? ''} |`)
    return reading ? { ...line, variants: [{ source: 'Sanskrit Wikisource', reading: from.roman, note: reading }] } : line
  })

  for (const remark of remarks) {
    if (/^! (metre|reading [12]): /.test(remark)) continue
    const [, k, kind, text] = /^! (\d+) (note|other): (.+)$/.exec(remark) ?? []
    const word = words[Number(k) - 1]
    if (!word || !text) throw new Error(`${where}: cannot place "${remark}"`)
    if (kind === 'note') word.note = text
    else (word.alternatives ??= []).push(text)
  }

  const metreNote = why('metre')
  return {
    id: `${id}-names-${number}`,
    section: 'names',
    number,
    metre: 'anushtubh',
    ...(metreNote ? { metreNote } : {}),
    lines,
    review: { breaks: 'unreviewed', audio: 'unreviewed' },
  }
}

const only = process.argv[3]
const folder = new URL('drafts/', content)
const files = readdirSync(folder).filter((name) => name.startsWith(`${id}-names-${only ?? ''}`)).sort()
const problems: string[] = []
const parts = files.map((file) => {
  const verses: Verse[] = []
  for (const block of readFileSync(new URL(file, folder), 'utf8').trim().split(/\n\s*\n/)) {
    try {
      verses.push(draftVerse(block))
    } catch (error) {
      problems.push(error instanceof Error ? error.message : String(error))
    }
  }
  return { file, part: { section: 'names', title: 'The thousand names', verses } satisfies Part }
})
console.log(`${names.length} names, ${problems.length} problems`)
if (problems.length) {
  console.error(problems.join('\n'))
  process.exitCode = 1
} else if (only) {
  console.log(differences.join('\n'))
} else {
  for (const { file, part } of parts)
    writeFileSync(new URL(`texts/${id}/20-names-${file.slice(`${id}-names-`.length, -'.txt'.length)}.json`, content), JSON.stringify(part, null, 2) + '\n')
  writeFileSync(new URL(`texts/${id}/names.data.json`, content), `[\n${names.map((name) => JSON.stringify(name)).join(',\n')}\n]\n`)
  const intro = readFileSync(new URL(`sources/${id}-variants-intro.md`, content), 'utf8')
  writeFileSync(new URL(`../docs/variants-${id}.md`, content), `${intro}\n| Verse | Printed here | As typed in the source | Different word |\n|---|---|---|---|\n${differences.join('\n')}\n`)
}
