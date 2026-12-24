// Puts drafted meanings and word breaks into one chapter of a long book.
//
//   node tools/books/study.ts <content/books/id/division/chapter.txt> <draft> [--check]
//
// The draft has a block for each verse: its number, one "+ " row for each line with its words by themselves, and "= "
// with the meaning in English:
//
//   3
//   + yasmin idam yataḥ ca idam yena idam yaḥ idam svayam
//   + -
//   = In whom ...
//   # yataś ca: the source has yatedaṃ
//
// "# " is a note on a doubt or a typing mistake. It is only listed. "+ -" leaves a line as it is, with the breaks it may have. A line gets its breaks only when its words, joined again by the rules in
// tools/sandhi.ts, give the printed line. The others are listed, and lose breaks that were made from other words. --check writes nothing.
import { readFileSync, writeFileSync } from 'node:fs'
import { pieceProblem } from '../../app/lib/sanskrit.ts'
import { buildLine } from '../draft-line.ts'
import { join, joinAll } from '../sandhi.ts'
import { divide, easyLine } from './dcs-breaks.ts'

interface Draft { words: string[]; meaning: string; notes: string[] }

export function readDraft(text: string): Map<string, Draft> {
  const drafts = new Map<string, Draft>()
  for (const block of text.trim().split(/\n\s*\n/)) {
    const [number, ...rows] = block.split('\n').map((row) => row.trim()).filter(Boolean)
    const notes = rows.filter((row) => row.startsWith('# ')).map((row) => row.slice(2))
    const words = rows.filter((row) => row.startsWith('+ ')).map((row) => row.slice(2))
    const meanings = rows.filter((row) => row.startsWith('= '))
    if (!/^\d+[a-z]?(-\d+[a-z]?)?$/.test(number!) || meanings.length !== 1 || words.length + notes.length + 1 !== rows.length) throw new Error(`Not a verse of a draft: ${block}`)
    if (drafts.has(number!)) throw new Error(`Verse ${number} is there twice`)
    drafts.set(number!, { words, meaning: meanings[0]!.slice(2), notes })
  }
  return drafts
}

/** Other forms that a word can have in the line, beside the one in the draft. */
const FORMS: Record<string, string[]> = { saḥ: ['sa'], eṣaḥ: ['eṣa'], sa: ['saḥ'], eṣa: ['eṣaḥ'], punaḥ: ['punar'], antaḥ: ['antar'], prātaḥ: ['prātar'], muhuḥ: ['muhur'], ahaḥ: ['ahar'], svaḥ: ['svar'], vai: ['vā'], tasmai: ['tasmā'], yasmai: ['yasmā'] }

/** The hyphens for a stretch of the line and its words, or nothing when they do not fit. */
function divideStretch(printed: string, words: string[][]): string | undefined {
  const parts = divide(printed, words.map((word) => word.map((part) => [part, ...(FORMS[part] ?? [])])))
  if (!parts) return undefined
  const easy = easyLine(printed, parts)
  buildLine(easy, parts.map((one) => ({ parts: one, confidence: 'medium' })), printed)
  return easy
}

/**
 * The hyphens for a line. The source often leaves two words unjoined, such as "nṛpaḥ uvāca", so the line may also fit in
 * two or three stretches with a space between them.
 */
function divideLine(printed: string, words: string[][], stretches = 3): string | undefined {
  const whole = divideStretch(printed, words)
  if (whole || stretches === 1) return whole
  const typed = printed.split(' ')
  for (let t = typed.length - 1; t > 0; t--)
    for (let w = words.length - 1; w > 0; w--) {
      const start = divideStretch(typed.slice(0, t).join(' '), words.slice(0, w))
      const rest = start && divideLine(typed.slice(t).join(' '), words.slice(w), stretches - 1)
      if (rest) return `${start} ${rest}`
    }
  return undefined
}

/** The row with the breaks of one line. Throws when the words do not give the line. */
export function breakRow(printed: string, words: string): string {
  const divided = words.split(' ').map((word) => word.split('+'))
  const easy = divideLine(printed, divided)
  if (!easy) {
    let made = ''
    for (const word of divided) made = made ? join(made, joinAll(word).text).text : joinAll(word).text
    throw new Error(`the words give ${made}`)
  }
  const problem = easy.split(' ').map((word) => pieceProblem(word.split('-'))).find(Boolean)
  if (problem) throw new Error(`the hyphens are awkward: ${easy}, ${problem}`)
  return `+ ${easy} | ${words}`
}

export function addStudy(chapter: string, drafts: Map<string, Draft>): { text: string; problems: string[] } {
  const problems: string[] = []
  const left = new Set(drafts.keys())
  const blocks = chapter.trim().split(/\n\s*\n/).map((block) => {
    const rows = block.split('\n')
    const draft = drafts.get(rows[0]!)
    if (!draft) {
      if (/^\d/.test(rows[0]!)) problems.push(`${rows[0]}: not in the draft`)
      return block
    }
    left.delete(rows[0]!)
    const lines = rows.slice(1).filter((row) => !/^[>@=~+] /.test(row)).length
    if (draft.words.length !== lines) problems.push(`${rows[0]}: ${draft.words.length} rows of words for ${lines} lines`)
    let l = 0
    const out = rows.flatMap((row, r) => {
      if (/^[=+] /.test(row)) return []
      if (!r || /^[>@~] /.test(row)) return [row]
      const words = draft.words[l++]
      const old = rows[r + 1]?.startsWith('+ ') ? [rows[r + 1]!] : []
      if (!words || words === '-') return [row, ...old]
      try {
        return [row, breakRow(row, words)]
      } catch (error) {
        problems.push(`${rows[0]}, line ${l}: ${row}\n    ${(error as Error).message}`)
        // Breaks made from other words than the draft's are wrong, so they go.
        return [row, ...old.filter((one) => one.endsWith(`| ${words}`))]
      }
    })
    return [...out, `= ${draft.meaning}`].join('\n')
  })
  for (const number of left) problems.push(`${number}: not in the chapter`)
  return { text: `${blocks.join('\n\n')}\n`, problems }
}

if (process.argv[1]?.endsWith('study.ts')) {
  const [chapter, draft, check] = process.argv.slice(2)
  const { text, problems } = addStudy(readFileSync(chapter!, 'utf8'), readDraft(readFileSync(draft!, 'utf8')))
  for (const problem of problems) console.log(problem)
  if (!check) writeFileSync(chapter!, text)
  const lines = text.split('\n').filter((row) => row && !/^([>@=~+] |\d)/.test(row)).length
  console.log(`${chapter}: ${text.match(/^= /gm)?.length ?? 0} meanings, ${text.match(/^\+ /gm)?.length ?? 0} of ${lines} lines with breaks`)
}
