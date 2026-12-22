// Work list and import for the meanings in other languages.
//   node tools/translations.ts todo hi [text id] > todo.tsv   what is missing, or whose English has changed
//   node tools/translations.ts add hi done.tsv                puts translations in, and drops those whose English is gone
// Columns of the first: text, kind, key, field, Sanskrit, English. Of the second: text, kind, key, field, translation.
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { fingerprint } from '../app/meanings/fingerprint.ts'
import type { StoryFile } from '../app/stories/stories.ts'
import type { Meanings, Name, Part, Translations } from '../content/types.ts'

export interface English { text: string; kind: 'verses' | 'names' | 'words'; key: string; field: string; sanskrit: string; english: string }

const read = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T
const readIf = <T>(path: string, other: T): T => (existsSync(path) ? read<T>(path) : other)

/** Every English meaning and explanation of a text, in reading order. */
export function englishOf(text: string): English[] {
  if (text === 'stories') return englishOfStories()
  const folder = `content/texts/${text}`
  const found: English[] = []
  const words = new Set<string>()
  const extra = readIf<Meanings>(`content/meanings/en/${text}.json`, { verses: {} })
  const simple = readIf<{ verses: Record<string, string> }>(`content/simple/${text}.json`, { verses: {} }).verses
  const add = (kind: English['kind'], key: string, field: string, sanskrit: string, english?: string) => {
    if (english) found.push({ text, kind, key, field, sanskrit, english })
  }
  const addAll = (kind: 'verses' | 'names', key: string, sanskrit: string, short?: string) => {
    const more = extra[kind]?.[key]
    add(kind, key, 'meaning', sanskrit, short ?? more?.meaning)
    add(kind, key, 'explanation', sanskrit, more?.explanation)
    add(kind, key, 'uncertain', sanskrit, more?.uncertain)
  }
  for (const name of readIf<Name[]>(`${folder}/names.data.json`, [])) {
    addAll('names', String(name.n), name.roman, name.meaning)
    if (name.other) add('names', `${name.n}-other`, 'meaning', name.other.roman, name.other.meaning)
  }
  for (const file of readdirSync(folder).filter((name) => name !== 'text.json' && !name.endsWith('.data.json')).sort()) {
    for (const verse of read<Part>(`${folder}/${file}`).verses) {
      addAll('verses', verse.id, verse.lines.map((line) => line.printed).join(' / '), verse.meaning)
      add('verses', verse.id, 'simple', verse.lines.map((line) => line.printed).join(' / '), simple[verse.id])
      for (const { name, form, meaning } of verse.lines.flatMap((line) => line.words)) {
        const key = `${form} | ${meaning}`
        if (name || !meaning || words.has(key)) continue
        words.add(key)
        add('words', key, 'meaning', form, meaning)
      }
    }
  }
  return found
}

/** The stories are kept like the verses of a text, with a line for each title, paragraph and note. */
function englishOfStories(): English[] {
  const { stories } = read<StoryFile>('content/stories/vsn.json')
  return stories.flatMap(({ id, title, text, note }) =>
    [['title', title], ...text.map((paragraph, i) => [i + 1, paragraph]), ...(note ? [['note', note]] : [])].map(([part, english]) => (
      { text: 'stories', kind: 'verses' as const, key: `${id}-${part}`, field: 'meaning', sanskrit: '', english: String(english) })))
}

export const translationOf = (all: Translations, { kind, key, field, english }: English): string | undefined => {
  if (kind === 'words') return all.words[key]
  const entry = all[kind][key]
  const name = field as 'meaning'
  return entry?.of[name] === fingerprint(english) ? entry[name] : undefined
}

/** The texts, and the stories behind the names. */
export const textIds = (): string[] => [...readdirSync('content/texts'), 'stories']
const pathOf = (language: string, text: string) => `content/meanings/${language}/${text}.json`
export const translationsOf = (language: string, text: string): Translations =>
  readIf(pathOf(language, text), { verses: {}, names: {}, words: {} })

/** One entry on a line, so that changes are easy to see. */
function write(path: string, all: Translations) {
  const part = (entries: object) => {
    const lines = Object.entries(entries).map(([key, value]) => `${JSON.stringify(key)}:${JSON.stringify(value)}`)
    return lines.length ? `{\n${lines.join(',\n')}\n}` : '{}'
  }
  writeFileSync(path, `{"verses":${part(all.verses)},\n"names":${part(all.names)},\n"words":${part(all.words)}}\n`)
}

function add(language: string, file: string) {
  const given = new Map<string, string>()
  for (const line of readFileSync(file, 'utf8').split('\n').filter(Boolean)) {
    const [text, kind, key, field, translation, ...rest] = line.split('\t')
    if (!translation || rest.length) throw new Error(`Not five columns: ${line}`)
    given.set([text, kind, key, field].join('\t'), translation.trim())
  }
  mkdirSync(`content/meanings/${language}`, { recursive: true })
  for (const text of textIds()) {
    const before = translationsOf(language, text)
    const after: Translations = { verses: {}, names: {}, words: {} }
    let count = 0
    for (const source of englishOf(text)) {
      const { kind, key, field, english } = source
      const id = [text, kind, key, field].join('\t')
      const translation = given.get(id) ?? translationOf(before, source)
      given.delete(id)
      if (!translation) continue
      count++
      if (kind === 'words') after.words[key] = translation
      else {
        const entry = (after[kind][key] ??= { of: {} })
        entry[field as 'meaning'] = translation
        entry.of[field as 'meaning'] = fingerprint(english)
      }
    }
    if (count) write(pathOf(language, text), after)
  }
  if (given.size) throw new Error(`No such English text: ${[...given.keys()].slice(0, 5).join('; ')}`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [command, language, last] = process.argv.slice(2)
  if (command === 'add' && language && last) add(language, last)
  else if (command === 'todo' && language) {
    for (const text of last ? [last] : textIds()) {
      const done = translationsOf(language, text)
      for (const source of englishOf(text)) {
        if (translationOf(done, source)) continue
        const { kind, key, field, sanskrit, english } = source
        console.log([text, kind, key, field, sanskrit, english.replace(/\s+/g, ' ')].join('\t'))
      }
    }
  } else throw new Error('Use: node tools/translations.ts todo <language> [text id], or add <language> <file>')
}
