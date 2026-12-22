import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { readReviewFile, reviewFile, type Clip, type Comparison, type Content, type Decision, type Meanings, type Verse } from '../../app/review/model.ts'

/** The only file that knows where the content is kept and how it is laid out. */

interface VerseFile {
  path: string
  data: { verses: Verse[] }
}
export interface Loaded {
  content: Content
  record: Decision[]
  files: VerseFile[]
  meaningFiles: { path: string; text: string; data: Meanings }[]
  recordPath: string
}
export interface Change {
  path: string
  text: string
}

export function loadContent(root: string): Loaded {
  const folder = join(root, 'content/texts')
  const names = existsSync(folder) ? readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter(isPart) : []
  const files = names
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    .map((name) => join(folder, name))
    .map((path) => ({ path, data: readPart(path) }))
  const verses = files.flatMap(({ data }) => data.verses)
  const meaningFiles = readMeanings(join(root, 'content/meanings/en'))
  const clips = readList<Clip>(join(root, 'content/audio/clips.json'), 'clips')
  const comparisons = readList<Comparison>(join(root, 'content/audio/comparisons.json'), 'comparisons')
  // With two of the same id, an answer about one would count for the other.
  for (const list of [verses, clips, comparisons]) {
    const ids = list.map(({ id }) => id)
    const twice = ids.find((id, i) => ids.indexOf(id) !== i)
    if (twice !== undefined) throw new Error(`Two items in the content have the id ${twice}.`)
  }
  const recordPath = join(root, 'content/review/decisions.json')
  return {
    content: { verses, clips, comparisons, meanings: Object.fromEntries(meaningFiles.map(({ text, data }) => [text, data])) },
    record: existsSync(recordPath) ? readReviewFile(readFileSync(recordPath, 'utf8')) : [],
    files,
    meaningFiles,
    recordPath,
  }
}

/** The files that would differ, with their new text. The record comes first, so no label is ever written without its answer. */
export function changes({ files, meaningFiles, record, recordPath }: Loaded, verses: Verse[], meanings: Record<string, Meanings>, newRecord: Decision[]): Change[] {
  const byId = new Map(verses.map((verse) => [verse.id, verse]))
  const changed: Change[] = []
  if (JSON.stringify(newRecord) !== JSON.stringify(record)) changed.push({ path: recordPath, text: toText(reviewFile(newRecord)) })
  for (const { path, data } of files) {
    const replace = (verse: Verse) => byId.get(verse.id) ?? verse
    const next = { ...data, verses: data.verses.map(replace) }
    if (JSON.stringify(next) !== JSON.stringify(data)) changed.push({ path, text: toText(next) })
  }
  for (const { path, text, data } of meaningFiles) {
    if (JSON.stringify(meanings[text]) !== JSON.stringify(data)) changed.push({ path, text: `${JSON.stringify(meanings[text], null, 1)}\n` })
  }
  return changed
}

function readMeanings(folder: string): Loaded['meaningFiles'] {
  const names = existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.json')).sort() : []
  return names.map((name) => {
    const path = join(folder, name)
    const data = readJson(path) as Meanings | null
    if (typeof data?.verses !== 'object') throw new Error(`${path} is not a list of meanings.`)
    return { path, text: basename(name, '.json'), data }
  })
}

export function save(changed: Change[]): void {
  for (const { path, text } of changed) writeFileSync(path, text)
}

/** The same files that app/lib/text.ts reads as parts of a text. */
const isPart = (name: string) => name.endsWith('.json') && !name.endsWith('.data.json') && basename(name) !== 'text.json'

const toText = (data: unknown) => `${JSON.stringify(data, null, 2)}\n`

function readPart(path: string): { verses: Verse[] } {
  const data = readJson(path) as { verses?: unknown } | null
  if (!Array.isArray(data?.verses) || !data.verses.every((verse) => typeof verse?.id === 'string' && Array.isArray(verse.lines)))
    throw new Error(`${path} is not a list of verses.`)
  return data as { verses: Verse[] }
}

function readList<T>(path: string, key: string): T[] {
  if (!existsSync(path)) return []
  const list = (readJson(path) as Record<string, unknown> | null)?.[key]
  if (!Array.isArray(list)) throw new Error(`${path} has no list called ${key}.`)
  return list
}

function readJson(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    throw new Error(`${path} cannot be read: ${(error as Error).message}`)
  }
}
