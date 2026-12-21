// Turns the drafts of a list of names into its verse files and its names.data.json:
//   node tools/draft-names.ts lsn
// reads content/drafts/lsn-names-001-020.txt and so on, in order, and content/sources/lsn-name-verses.json.
// Use tools/draft-verses.ts for the Viṣṇu Sahasranāma, whose names and meanings come from another source.
//
// A draft has a block for each verse, with a blank line between blocks:
//   1                                        the verse number
//   śrī-mātā śrī-mahā-rājñī ...              each printed line with hyphens, "easy to say"
//   śrī+mātā śrī+mahā+rājñī ...              under it, its names in order, split by meaning
//   The revered Mother; The great queen; ... under that, a meaning for each name
//   ! 2 note: ...                            optional notes, by name number
//   ! 2 other: ...                           optional other division, may be repeated
//   ! metre: ...                             why a line has an unusual number of syllables
//   ! reading: ...                           why a line differs from the source
// + joins parts and _ joins the separate words of one name. ? marks medium confidence and ?? low.
// = marks a small word that is not a name, and it gets no meaning. Names are numbered in order from 1.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { toDevanagari } from '../app/lib/sanskrit.ts'
import type { Name, Part, Verse, Word } from '../content/types.ts'
import { buildLine, readDivision, type Division } from './draft-line.ts'
import { join, joinAll } from './sandhi.ts'

interface SourceVerse {
  n: number
  lines: { devanagari: string; roman: string }[]
}

const id = process.argv[2]
if (!id) throw new Error('Give the id of the text, such as lsn')
const content = new URL('../content/', import.meta.url)
const source: SourceVerse[] = JSON.parse(readFileSync(new URL(`sources/${id}-name-verses.json`, content), 'utf8'))
const names: Name[] = []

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

  const words = new Map<number, Word>()
  const why = (kind: string) => remarks.find((remark) => remark.startsWith(`! ${kind}: `))?.slice(kind.length + 4)
  const reading = why('reading')

  const lines = verse.lines.map((from, i) => {
    const [easy, split, meaningRow] = body.slice(i * 3, i * 3 + 3) as [string, string, string]
    const meanings = meaningRow.split(';').map((meaning) => meaning.trim())
    const first = names.length
    const divisions = split.split(' ').map((item): Division => {
      if (item.startsWith('=')) return readDivision(item.slice(1))
      const meaning = meanings[names.length - first]
      if (!meaning) throw new Error(`${where}: no meaning for "${item}"`)
      const n = names.length + 1
      names.push({ n, verse: number, devanagari: '', roman: '', meaning, meaningSource: 'editorial' })
      return { ...readDivision(item), name: { n } }
    })
    if (meanings.length !== names.length - first) throw new Error(`${where}: ${meanings.length} meanings for ${names.length - first} names`)

    const line = buildLine(easy, divisions, where)
    split.split(' ').forEach((item, k) => {
      const word = line.words[k]!
      if (!word.name) return
      words.set(word.name, word)
      word.form = withSpaces(item.replace(/\?+$/, ''))
      Object.assign(names[word.name - 1]!, { roman: word.form, devanagari: toDevanagari(word.form) })
    })
    if (line.printed === from.roman) return line
    if (!reading) throw new Error(`${where}: "${line.printed}" is not the source's "${from.roman}", and there is no "! reading"`)
    return { ...line, variants: [{ source: 'Sanskrit Wikisource', reading: from.roman, note: reading }] }
  })

  for (const remark of remarks) {
    if (/^! (metre|reading): /.test(remark)) continue
    const [, n, kind, text] = /^! (\d+) (note|other): (.+)$/.exec(remark) ?? []
    const word = words.get(Number(n))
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

const folder = new URL('drafts/', content)
for (const file of readdirSync(folder).filter((name) => name.startsWith(`${id}-names-`)).sort()) {
  const blocks = readFileSync(new URL(file, folder), 'utf8').trim().split(/\n\s*\n/)
  const part: Part = { section: 'names', title: 'The thousand names', verses: blocks.map(draftVerse) }
  const range = file.slice(`${id}-names-`.length, -'.txt'.length)
  writeFileSync(new URL(`texts/${id}/20-names-${range}.json`, content), JSON.stringify(part, null, 2) + '\n')
}
writeFileSync(new URL(`texts/${id}/names.data.json`, content), `[\n${names.map((name) => JSON.stringify(name)).join(',\n')}\n]\n`)
console.log(`${names.length} names`)
