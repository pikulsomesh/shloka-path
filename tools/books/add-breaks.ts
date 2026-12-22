// Puts word breaks and meanings written by hand into the chapters of a long book.
//
//   node tools/books/add-breaks.ts <folder with drafts> content/books/<id>/<division>
//
// A draft has the name of its chapter file. Each block is the number of a verse (or "end" for lines after the last one),
// a row with the words of each line, as in "sāvarṇiḥ sūrya+tanayaḥ", and "= " with the meaning. The words must join into
// the printed line by the rules in tools/sandhi.ts. A row that starts with "! " is joined by an exception those rules do
// not know, and was compared by eye.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join as path } from 'node:path'
import { pathToFileURL } from 'node:url'
import { pieceProblem } from '../../app/lib/sanskrit.ts'
import { comparable, join, joinAll } from '../sandhi.ts'
import { easyLine } from './dcs-breaks.ts'

/** Whether the words give the printed line. `made` is what they give, for the message. */
function joined(words: string[][]): string {
  let line = ''
  let last = ''
  for (const parts of words) {
    const whole = joinAll(parts).text
    line = line ? join(line, whole, last).text : whole
    last = parts.at(-1)!
  }
  return line
}

/** Places where the printed line has a space inside a word, such as "niḥ śeṣa", which is a slip of the source. */
function straySpaces(printed: string, words: string[][]): string[] {
  const starts = new Set<number>()
  let line = ''
  for (const parts of words) {
    const whole = joinAll(parts).text
    line = line ? join(line, whole, whole).text : whole
    starts.add(line.length - whole.length)
  }
  if (line.length !== printed.replaceAll(' ', '').length) return []
  const stray: string[] = []
  let letters = 0
  for (const word of printed.split(' ')) {
    if (letters && ![-1, 0, 1].some((off) => starts.has(letters + off))) stray.push(word)
    letters += word.length
  }
  return stray
}

/** Differences that are only a way of printing. */
const plain = (line: string) => comparable(line).replace(/(?<=[aāiīuūṛeo])cch/g, 'ch').replace(/ṃ(?=[yrlvśṣsh])/g, 'ṃ')

export function addBreaks(chapter: string, draft: string): { text: string; problems: string[] } {
  const problems: string[] = []
  const blocks = chapter.trim().split(/\n\s*\n/)
  const drafts = new Map(draft.trim().split(/\n\s*\n/).map((block) => {
    const [id, ...rows] = block.split('\n').map((row) => row.trim())
    return [id!, rows] as const
  }))
  const done = blocks.map((block) => {
    const rows = block.split('\n').filter((row) => !/^[+=] /.test(row))
    if (rows[0]!.startsWith('> ')) return block
    const id = /^\d/.test(rows[0]!) ? rows[0]! : 'end'
    const wanted = drafts.get(id)
    if (!wanted) return block
    drafts.delete(id)
    const words = wanted.filter((row) => !row.startsWith('= '))
    const lines = rows.filter((row) => !/^(\d|[@~] )/.test(row))
    if (words.length !== lines.length) {
      problems.push(`${id}: ${lines.length} lines but ${words.length} rows of words`)
      return block
    }
    const out = rows.flatMap((row) => {
      const l = lines.indexOf(row)
      if (l < 0) return [row]
      const byEye = words[l]!.startsWith('! ')
      const divided = words[l]!.replace(/^! /, '').split(' ').map((word) => word.split('+'))
      try {
        const made = joined(divided)
        if (!byEye && plain(made) !== plain(row)) problems.push(`${id}: printed ${plain(row)}\n     joined  ${plain(made)}`)
      } catch (error) {
        if (!byEye) problems.push(`${id}: ${(error as Error).message} in ${words[l]}`)
      }
      try {
        for (const word of straySpaces(row, divided)) problems.push(`${id}: there is a space inside a word before "${word}"`)
      } catch { /* A row compared by eye may have no rule. */ }
      let easy = row
      try { easy = easyLine(row, divided) } catch { /* A row compared by eye may have no rule. */ }
      for (const word of easy.split(' ')) {
        const problem = pieceProblem(word.split('-'))
        if (problem) problems.push(`${id}: ${word}: ${problem}`)
      }
      return [row, `+ ${easy} | ${divided.map((parts) => parts.join('+')).join(' ')}`]
    })
    return [...out, ...wanted.filter((row) => row.startsWith('= '))].join('\n')
  })
  for (const id of drafts.keys()) problems.push(`${id}: there is no such verse`)
  return { text: `${done.join('\n\n')}\n`, problems }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [drafts, book] = process.argv.slice(2)
  for (const file of readdirSync(drafts!)) {
    const at = path(book!, file)
    if (!existsSync(at)) throw new Error(`There is no chapter ${file}`)
    const { text, problems } = addBreaks(readFileSync(at, 'utf8'), readFileSync(path(drafts!, file), 'utf8'))
    if (problems.length) {
      console.error(`${file}\n${problems.join('\n')}`)
      process.exitCode = 1
    } else writeFileSync(at, text)
  }
}
