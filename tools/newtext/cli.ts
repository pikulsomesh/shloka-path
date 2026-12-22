// Drafts the content files for a new text. See docs/adding-a-text.md.
//   node tools/newtext/cli.ts texts/narayana-kavacha.txt [--redo] [--report report.md] [--dry-run] [--id name]
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import type { Name, Part, TextInfo, Word } from '../../content/types.ts'
import { buildLexicon } from './breaks.ts'
import { draftText } from './draft.ts'

const { values, positionals } = parseArgs({ allowPositionals: true, options: { redo: { type: 'boolean' }, report: { type: 'string' }, 'dry-run': { type: 'boolean' }, id: { type: 'string' } } })
const file = positionals[0]
if (!file) throw new Error('Give the file to read, such as texts/narayana-kavacha.txt')

const root = fileURLToPath(new URL('../../content/texts/', import.meta.url))
const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8'))
const id = values.id ?? basename(file, '.txt')
const folder = join(root, id)

const save = (path: string, data: unknown) => writeFileSync(path, JSON.stringify(data, null, 2) + '\n')

try {
  // The drafted files are corrected by hand afterwards, and that work must not be lost.
  if (existsSync(folder) && !values.redo) throw new Error(`content/texts/${id}/ is already there. Edit those files, or use --redo to replace them and lose any corrections`)

  const words: { word: Word, verse: string }[] = []
  let lastOrder = 0
  let ownOrder: number | undefined
  for (const text of readdirSync(root)) {
    const info = read<TextInfo>(join(root, text, 'text.json'))
    if (text === id) {
      ownOrder = info.order
      continue
    }
    lastOrder = Math.max(lastOrder, info.order)
    for (const name of readdirSync(join(root, text)).filter((name) => name.endsWith('.json') && name !== 'text.json' && !name.endsWith('.data.json')))
      for (const verse of read<Part>(join(root, text, name)).verses)
        for (const line of verse.lines) words.push(...line.words.map((word) => ({ word, verse: verse.id })))
  }
  const names = read<Name[]>(join(root, 'vsn', 'names.data.json')).map((name) => name.roman)

  const { info, parts, report } = draftText(id, readFileSync(file, 'utf8'), buildLexicon(words, names), ownOrder ?? lastOrder + 1)
  if (!values['dry-run']) {
    rmSync(folder, { recursive: true, force: true })
    mkdirSync(folder, { recursive: true })
    save(join(folder, 'text.json'), info)
    for (const { file, part } of parts) save(join(folder, file), part)
  }
  if (values.report) writeFileSync(values.report, report)
  else console.log(report)
} catch (error) {
  const message = `Could not draft ${file}: ${(error as Error).message}`
  if (values.report) writeFileSync(values.report, `${message}\n`)
  console.error(message)
  process.exitCode = 1
}
