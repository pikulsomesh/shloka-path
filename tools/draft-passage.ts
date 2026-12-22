// Turns a short hand-made draft of a passage without numbered names, such as a Purana chapter, into the full verse
// format. It refuses a draft that does not add up.
//   node tools/draft-passage.ts content/drafts/<text>.txt > content/texts/<text>/10-<section>.json
//
// The first line is "<text id> | <section> | <title>". Then a block for each verse, with a blank line between blocks:
//   12                                       the verse number, "names-12" in a text whose sections each count from 1, "12a" for a verse without one, or "p1" for a line of prose
//   metre: malini                            only when it is not anushtubh, a key of METRES, "prose" or "names"
//   metre note: ...                          only for a verse with an irregular line
//   meaning: ...                             what the verse means
//   @ kṛṣṇa uvāca                            optional speaker, then its words in the next row
//   ekādaśī vrataṃ ...                       each printed line with hyphens, "easy to say"
//   ekādaśī eleventh day ; vratam? vow       under it, its words in order, each with a short meaning
//   ! vratam note: ...                       optional notes, by word
//   ! vratam other: ...                      optional other division, may be repeated
//   ~ reading | source | note                optional other wording of the line above
// + joins parts. ? marks medium confidence and ?? low.
import { readFileSync } from 'node:fs'
import type { Line, Part, Verse, Word } from '../content/types.ts'
import { comparable, join, joinAll } from './sandhi.ts'

const [head, ...blocks] = readFileSync(process.argv[2]!, 'utf8').trim().split(/\n\s*\n/)
const [text, section, title] = head!.split('\n').at(-1)!.split(' | ') as [string, string, string]

function draftLine(where: string, easy: string, division: string): Line {
  const printed = easy.replaceAll('-', '')
  const starts: number[] = []
  let line = ''
  let previous = ''
  const words = division.split(' ; ').map((item): Word => {
    const [, division, doubt, meaning] = /^(\S+?)(\?*)(?: (.+))?$/.exec(item.trim())!
    const parts = division!.split('+')
    const { text, changes } = joinAll(parts)
    const joined = line ? join(line, text, previous) : { text, change: null }
    line = joined.text
    previous = text
    starts.push(line.length - text.length)
    return {
      form: text,
      parts,
      at: [],
      ...(changes.length ? { inside: changes } : {}),
      ...(joined.change ? { join: joined.change } : {}),
      ...(meaning ? { meaning } : {}),
      confidence: (['high', 'medium', 'low'] as const)[doubt!.length]!,
    }
  })
  if (comparable(line) !== comparable(printed)) throw new Error(`${where}: the words give\n  ${line}\nnot\n  ${printed}`)
  let end = 0
  const ends = printed.split(' ').map((word) => (end += word.length))
  const printedWordAt = (letter: number) => ends.findIndex((limit) => letter < limit)
  words.forEach((word, k) => {
    const first = printedWordAt(Math.max(0, starts[k]!))
    const last = printedWordAt((starts[k + 1] ?? end) - 1)
    for (let at = first; at <= last; at++) word.at.push(at)
  })
  return { printed, easy, words }
}

const failures: string[] = []
const verses = blocks.map((block): Verse | undefined => {
  const rows = block.split('\n').filter((row) => row && !row.startsWith('#'))
  const label = rows.shift()!
  const prose = label.startsWith('p')
  const verse: Verse = {
    id: `${text}-${label}`,
    section,
    ...(/^([a-z]+-)?\d+$/.test(label) ? { number: Number(label.replace(/^\D+/, '')) } : {}),
    metre: prose ? 'prose' : 'anushtubh',
    lines: [],
    review: { breaks: 'unreviewed', audio: 'unreviewed' },
  }
  try {
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!
      const field = /^(metre note|metre|meaning): (.+)$/.exec(row)
      const all = () => [...(verse.speaker ? [verse.speaker] : []), ...verse.lines]
      if (field) {
        if (field[1] === 'meaning') Object.assign(verse, { meaning: field[2], meaningSource: 'Drafted by Claude from the Sanskrit. Not reviewed' })
        else if (field[1] === 'metre') verse.metre = field[2]!
        else verse.metreNote = field[2]
      } else if (row.startsWith('! ')) {
        const [, form, kind, remark] = /^! (\S+) (note|other): (.+)$/.exec(row) ?? []
        const found = all().flatMap((line) => line.words).filter((word) => word.form === form)
        if (!found.length) throw new Error(`cannot place "${row}"`)
        for (const word of found) kind === 'note' ? (word.note = remark) : (word.alternatives ??= []).push(remark!)
      } else if (row.startsWith('~ ')) {
        const [reading, source, note] = row.slice(2).split(' | ')
        ;(verse.lines.at(-1)!.variants ??= []).push({ reading: reading!, source: source!, ...(note ? { note } : {}) })
      } else {
        const line = draftLine(label, row.replace(/^@ /, ''), rows[++i]!)
        if (row.startsWith('@ ')) verse.speaker = line
        else verse.lines.push(line)
      }
    }
    return verse
  } catch (error) {
    failures.push(`${label}: ${(error as Error).message}`)
    return undefined
  }
})
if (failures.length) {
  console.error(failures.join('\n'))
  process.exit(1)
}
const part: Part = { section, title, verses: verses as Verse[] }
process.stdout.write(JSON.stringify(part, null, 2) + '\n')
