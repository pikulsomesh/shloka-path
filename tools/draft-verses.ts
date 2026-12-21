// Turns a short draft into the full verse format, and refuses a draft that does not add up.
//   node tools/draft-verses.ts draft.txt > content/vsn/name-verses.json
//
// A draft has a block for each verse, with a blank line between blocks:
//   7                                        the verse number
//   prabhūtas-trikakub-dhāma ...             each printed line with hyphens, "easy to say"
//   prabhūtaḥ tri+kakubh+dhāma? ...          under it, its words in order, split by meaning
//   ! 62 note: ...                           optional notes, by name number
//   ! 62 other: ...                          optional other division, may be repeated
// + joins parts and _ joins the separate words of one name. ? marks medium confidence and ?? low.
// = marks a small word that is not a name.
import { readFileSync } from 'node:fs'
import type { Confidence, Line, Name, Verse, Word } from '../content/types.ts'
import { comparable, join, joinAll } from './sandhi.ts'

interface SourceVerse {
  n: number
  lines: { devanagari: string; roman: string; names: number[][] }[]
}

const load = <T>(file: string): T => JSON.parse(readFileSync(new URL(`../content/vsn/${file}`, import.meta.url), 'utf8'))
const names = load<Name[]>('names.json')
const source = load<SourceVerse[]>('source-verses.json')

function draftVerse(block: string): Verse {
  const rows = block.split('\n').filter((row) => row && !row.startsWith('#'))
  const number = Number(rows.shift())
  const verse = source.find((item) => item.n === number)
  if (!verse) throw new Error(`No verse ${number}`)

  const remarks = rows.filter((row) => row.startsWith('!'))
  const body = rows.filter((row) => !row.startsWith('!'))
  const queue = names.filter((name) => name.verse === number)
  const words = new Map<number, Word>()

  const lines = verse.lines.map((printed, i): Line => {
    const easy = body[i * 2]!
    if (easy.replaceAll('-', '') !== printed.roman) throw new Error(`Verse ${number}: "${easy}" is not "${printed.roman}"`)
    const taken: number[] = []
    let previous = ''
    const list = body[i * 2 + 1]!.split(' ').map((item): Word => {
      const small = item.startsWith('=')
      const confidence: Confidence = item.endsWith('??') ? 'low' : item.endsWith('?') ? 'medium' : 'high'
      const parts = item.replace(/^=|\?+$/g, '').split(/[+_]/)
      const { text, changes } = joinAll(parts)
      const name = small ? undefined : queue.shift()
      if (!small && !name) throw new Error(`Verse ${number}: too many words at "${item}"`)
      const form = name?.roman ?? text
      if (comparable(form) !== comparable(text)) throw new Error(`Verse ${number}: "${item}" gives "${text}", not "${form}"`)
      const change = previous ? join(previous, text).change : null
      previous = text
      const at = name
        ? printed.names.flatMap((numbers, k) => (numbers.includes(name.n) ? [k] : []))
        : printed.names.flatMap((numbers, k) => (numbers.length === 0 && !taken.includes(k) ? [k] : [])).slice(0, 1)
      if (!name) taken.push(...at)
      const word: Word = {
        ...(name ? { name: name.n } : {}),
        form,
        parts,
        at,
        ...(changes.length ? { inside: changes } : {}),
        ...(change ? { join: change } : {}),
        confidence,
      }
      if (name) words.set(name.n, word)
      return word
    })
    return { printed: printed.roman, devanagari: printed.devanagari, easy, words: list }
  })
  if (queue.length) throw new Error(`Verse ${number}: no words for names ${queue.map((name) => name.n).join(', ')}`)

  for (const remark of remarks) {
    const [, n, kind, text] = /^! (\d+) (note|other): (.+)$/.exec(remark) ?? []
    const word = words.get(Number(n))
    if (!word || !text) throw new Error(`Verse ${number}: cannot place "${remark}"`)
    if (kind === 'note') word.note = text
    else (word.alternatives ??= []).push(text)
  }

  return {
    id: `vsn-names-${String(number).padStart(3, '0')}`,
    section: 'names',
    number,
    metre: 'anushtubh',
    lines,
    review: { breaks: 'unreviewed', audio: 'unreviewed' },
  }
}

const blocks = readFileSync(process.argv[2]!, 'utf8').trim().split(/\n\s*\n/)
process.stdout.write(JSON.stringify(blocks.map(draftVerse), null, 2) + '\n')
