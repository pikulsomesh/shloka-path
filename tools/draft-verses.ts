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
import { comparable, join, joinAll } from './sandhi.ts'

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
    const easy = body[i * 2]!
    const printed = easy.replaceAll('-', '')
    // Where each word starts in the line, counted without spaces.
    const starts: number[] = []
    let line = ''
    const list = body[i * 2 + 1]!.split(' ').map((item): Word => {
      const [, given, small, division, doubt] = /^(?:(\d+):)?(=?)(.+?)(\?*)$/.exec(item)!
      const confidence = (['high', 'medium', 'low'] as const)[doubt!.length]!
      const parts = division!.split(/[+_]/)
      const { text, changes } = joinAll(parts)
      const place = small ? -1 : given ? queue.findIndex((name) => name.n === Number(given)) : 0
      const name = small ? undefined : queue.splice(place, 1)[0]
      if (!small && (!name || place < 0)) throw new Error(`Verse ${number}: no name for "${item}"`)
      const form = name && comparable(name.roman) === comparable(text) ? name.roman : text
      if (name && form !== name.roman) console.error(`Verse ${number}: name ${name.n} is "${name.roman}" in the open data, "${form}" here`)
      const joined = line ? join(line, text) : { text, change: null }
      line = joined.text
      starts.push(line.length - text.length)
      const word: Word = {
        ...(name ? { name: name.n } : {}),
        form,
        parts,
        at: [],
        ...(changes.length ? { inside: changes } : {}),
        ...(joined.change ? { join: joined.change } : {}),
        confidence,
      }
      if (name) words.set(name.n, word)
      return word
    })
    if (comparable(line) !== comparable(printed)) throw new Error(`Verse ${number}: the words give "${line}", not "${printed}"`)

    let end = 0
    const ends = printed.split(' ').map((word) => (end += word.length))
    const printedWordAt = (letter: number) => ends.findIndex((limit) => letter < limit)
    list.forEach((word, k) => {
      const first = printedWordAt(starts[k]!)
      const last = printedWordAt((starts[k + 1] ?? end) - 1)
      for (let at = first; at <= last; at++) word.at.push(at)
    })
    const variants = printed === source.roman ? {} : { variants: [{ source: 'Open data, from Wikisource', reading: source.roman }] }
    return { printed, easy, words: list, ...variants }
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
