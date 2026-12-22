// Turns a short draft into the full verse format, and refuses a draft that does not add up.
//   node tools/draft-verses.ts draft.txt > content/texts/vsn/20-names-001-010.json
//
// A draft has a block for each verse, with a blank line between blocks:
//   7                                        the verse number
//   prabhūtas-trikakub-dhāma ...             each printed line with hyphens, "easy to say"
//   prabhūtaḥ tri+kakubh+dhāma? ...          under it, its words in order, split by meaning
//   ! 62 note: ...                           optional notes, by name number
//   ! 62 other: ...                          optional other division, may be repeated
//   ! metre: ...                             why a line has an unusual number of syllables
// + joins parts and _ joins the separate words of one name. ? marks medium confidence and ?? low.
// = marks a small word that is not a name. A name out of order starts with its number, as in 481:sat.
// A printed line may differ from the open data, whose reading is then kept as a variant.
import { readFileSync } from 'node:fs'
import type { Line, Name, Part, Verse, Word } from '../content/types.ts'
import { buildLine, readDivision, type Division } from './draft-line.ts'

interface SourceVerse {
  n: number
  lines: { devanagari: string; roman: string; names: number[][] }[]
}

const load = <T>(file: string): T => JSON.parse(readFileSync(new URL(`../content/${file}`, import.meta.url), 'utf8'))
const names = load<Name[]>('texts/vsn/names.data.json')
const source = load<SourceVerse[]>('sources/vsn-name-verses.json')

function draftVerse(block: string): Verse {
  const rows = block.split('\n').filter((row) => row && !row.startsWith('#'))
  const number = Number(rows.shift())
  const verse = source.find((item) => item.n === number)
  if (!verse) throw new Error(`No verse ${number}`)

  const remarks = rows.filter((row) => row.startsWith('!'))
  const body = rows.filter((row) => !row.startsWith('!'))
  const queue = names.filter((name) => name.verse === number)
  const words = new Map<number, Word>()

  const lines = verse.lines.map((source, i): Line => {
    const divisions = body[i * 2 + 1]!.split(' ').map((item): Division => {
      const [, given, small, division] = /^(?:(\d+):)?(=?)(.+)$/.exec(item)!
      if (small) return readDivision(division!)
      const place = given ? queue.findIndex((name) => name.n === Number(given)) : 0
      const name = place < 0 ? undefined : queue.splice(place, 1)[0]
      if (!name) throw new Error(`Verse ${number}: no name for "${item}"`)
      return { ...readDivision(division!), name }
    })
    const line = buildLine(body[i * 2]!, divisions, `Verse ${number}`)
    for (const word of line.words) {
      if (!word.name) continue
      words.set(word.name, word)
      const { roman } = names[word.name - 1]!
      if (word.form !== roman) console.error(`Verse ${number}: name ${word.name} is "${roman}" in the open data, "${word.form}" here`)
    }
    const variants = line.printed === source.roman ? {} : { variants: [{ source: 'Open data, from Wikisource', reading: source.roman }] }
    return { ...line, ...variants }
  })
  if (queue.length) throw new Error(`Verse ${number}: no words for names ${queue.map((name) => name.n).join(', ')}`)

  let metreNote: string | undefined
  for (const remark of remarks) {
    if (remark.startsWith('! metre: ')) {
      metreNote = remark.slice('! metre: '.length)
      continue
    }
    const [, n, kind, text] = /^! (\d+) (note|other): (.+)$/.exec(remark) ?? []
    const word = words.get(Number(n))
    if (!word || !text) throw new Error(`Verse ${number}: cannot place "${remark}"`)
    if (kind === 'note') word.note = text
    else (word.alternatives ??= []).push(text)
  }

  return {
    id: `vsn-names-${number}`,
    section: 'names',
    number,
    metre: 'anushtubh',
    ...(metreNote ? { metreNote } : {}),
    lines,
    review: { breaks: 'unreviewed', audio: 'unreviewed' },
  }
}

const blocks = readFileSync(process.argv[2]!, 'utf8').trim().split(/\n\s*\n/)
const part: Part = { section: 'names', title: 'The thousand names', verses: blocks.map(draftVerse) }
process.stdout.write(JSON.stringify(part, null, 2) + '\n')
