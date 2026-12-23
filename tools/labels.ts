// Work list and import for the app's own words in other languages. docs/languages.md explains how they are shown.
//   node tools/labels.ts report                 how much of each language is done, and what is missing
//   node tools/labels.ts todo hi > todo.tsv     what is missing: the English, and where it is used
//   node tools/labels.ts add hi done.tsv        puts translations in, and drops those whose English is gone
// Columns of the second file: the English, the translation.
import type { BookInfo } from '../content/books.types.ts'
import { globSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { customs, intentionSources, prayerSources } from '../app/ekadashi-day/customs.ts'
import { LISTENING, MESSAGES, TAKE } from '../app/coach/messages.ts'
import { lessons as lettersLessons } from '../app/learn-script/lessons.ts'
import { sentencesOf, withoutLastNumber, withoutNumbers } from '../app/books/notes.ts'
import { courses } from '../app/learn-script/scripts.ts'
import { scripts } from '../app/lib/scripts.ts'
import { languages as meaningLanguages } from '../app/meanings/languages.ts'
import { markedInScript, markWords, sentencesIn } from './labels/markup.ts'
import { inEnglish } from './labels/plugin.ts'

const read = (path: string): string => readFileSync(path, 'utf8')
const json = <T>(path: string): T => JSON.parse(read(path)) as T

/** Files whose every sentence is shown with t(). */
const TABLES = [
  'app/devices/guides.ts', 'app/festivals/about.ts', 'app/help/guides.ts', 'app/help/letters.ts', 'app/player/lists.ts', 'app/prayers/origins.ts',
  'app/birth-star/stars.ts', 'app/lib/dates.ts',
]

/** Long texts that stay in English for now, by the reason docs/languages.md gives. */
const LATER = /^app\/sounds\/lessons\.ts$/

/** Every English label, and where it is used. */
export function englishLabels(): Map<string, string> {
  const labels = new Map<string, string>()
  const add = (place: string, texts: (string | undefined)[]) => {
    for (const text of texts) if (text && !labels.has(text)) labels.set(text, place)
  }
  for (const file of globSync('app/**/*.{svelte,ts}').map((path) => path.replaceAll('\\', '/')).filter((path) => !inEnglish(path) && !LATER.test(path)).sort()) {
    const code = read(file)
    add(file, file.endsWith('.svelte') ? markWords(code, file).messages : markedInScript(code))
    add(file, loose(code))
    if (TABLES.includes(file)) add(file, sentencesIn(code))
  }
  // Recording your own voice and checking your chanting show these too. The rest of app/coach stays in English.
  add('app/coach/messages.ts', [MESSAGES, LISTENING, TAKE].flatMap((table) => Object.values(table)))
  add('app/ekadashi-day/customs.ts', [
    ...Object.values(customs).flat().flatMap(({ text, from }) => [text, ...from.map(({ label }) => label)]),
    ...[...intentionSources, ...prayerSources].map(({ label }) => label),
  ])
  add('app/learn-script/lessons.ts', lettersLessons.flatMap(({ group, about }) => [group, about]))
  add('app/learn-script/scripts.ts', Object.values(courses).flatMap(({ notes }) => Object.values(notes)))
  add('app/lib/scripts.ts', Object.values(scripts).map(({ name }) => name))
  add('app/meanings/languages.ts', Object.values(meaningLanguages).map(({ name }) => name))

  for (const text of readdirSync('content/texts')) {
    const folder = `content/texts/${text}`
    add(`${folder}/text.json`, [json<{ title: string }>(`${folder}/text.json`).title])
    for (const file of readdirSync(folder).filter((name) => name !== 'text.json' && !name.endsWith('.data.json'))) add(folder, [json<{ title: string }>(`${folder}/${file}`).title])
  }
  add('content/library.json', Object.values(json<Record<string, { about?: string }>>('content/library.json')).map(({ about }) => about))
  // Other Sanskrit names are written in the reader's letters, so nobody has to translate them: app/books/words.ts.
  for (const book of readdirSync('content/books', { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name).sort()) {
    const place = `content/books/${book}/book.json`
    const info = json<BookInfo>(place)
    const parts = info.divisions
    const chapters = parts.flatMap((division) => division.chapters)
    const about = (texts: (string | undefined)[]) => texts.flatMap((text) => (text ? sentencesOf(text) : []))
    add(place, [info.title, info.about, ...parts.flatMap(({ alone }) => [alone?.title, alone?.about]), ...chapters.map(({ detailedPart }) => detailedPart)])
    add(place, about([info.state, info.edition, ...info.gaps, info.source, info.licence, info.breaks]))
    add(place, about([...parts.map(({ note }) => note), ...chapters.map(({ note }) => note)]).map((sentence) => withoutNumbers(sentence).label))
    const kinds = globSync(`content/books/${book}/**/*.txt`).flatMap((file) => [...read(file).matchAll(/^~ (.+?)(?: (?:sa|or|awa))?$/gm)].map(([, kind]) => kind!))
    add(place, [...new Set(kinds)].filter((kind) => /^\p{Lu}/u.test(kind)).map((kind) => withoutLastNumber(kind)?.label ?? kind))
    const titles = chapters.map(({ title }) => title)
    const names = [...parts.map(({ title }) => title), ...chapters.flatMap(({ name, section }) => [name, section]), ...titles]
    // The hundreds of titles from the closing lines of the Padma Purāṇa are whole Sanskrit phrases, so their letters can stay as they are.
    const isPhrase = (name: string) => titles.length > 500 && titles.includes(name)
    add(place, names.flatMap((name) => (name ? (withoutLastNumber(name)?.label ?? (isEnglishName(name) || (hasOdiaSpelling(name) && !isPhrase(name)) ? name : [])) : [])))
  }
  const stories = json<Record<string, { story?: string; custom?: string }>>('content/ekadashi/stories.json')
  add('content/ekadashi/stories.json', Object.entries(stories).flatMap(([name, { story, custom }]) => [name, story, custom]))
  add('content/ekadashi/day-verses.json', Object.values(json<Record<string, { meaning: string }>>('content/ekadashi/day-verses.json')).map(({ meaning }) => meaning))
  const { releases } = json<{ releases: { notes: { title: string; about: string }[] }[] }>('content/news.json')
  add('content/news.json', releases.flatMap(({ notes }) => notes.flatMap(({ title, about }) => [title, about])))
  for (const file of readdirSync('content/themes').sort().reverse()) {
    const { themes } = json<{ themes: { title: string; about: string; groups: { title?: string }[] }[] }>(`content/themes/${file}`)
    add(`content/themes/${file}`, themes.flatMap(({ title, about, groups }) => [title, about, ...groups.map((group) => group.title)]))
  }
  return labels
}

/** Names with English words in them, or with letters that only the Odia books and the Awadhi ones use. */
const isEnglishName = (name: string): boolean =>
  /[:,']|(?<!\p{L})(?:the|is|to|version|hymn|chapter|section|song|canto|mantra|bāl|kāṇḍ)(?!\p{L})|r̥|ẏ|ḷ/iu.test(name.normalize('NFC'))

/** Names with sounds that Odia writes in its own way, such as ପାତାଳ for Pātāla, or spelt as in English, such as Chamakam. */
const hasOdiaSpelling = (name: string): boolean => /ch|l|y|rṇ|ḍ|saṅgraha/iu.test(name.normalize('NFC'))

/** Words in a table that has no name for them, such as { hear: 'Hear it' }, are marked with a comment: // labels */
function loose(code: string): string[] {
  return [...code.matchAll(/\/\/ labels\n([\s\S]*?\n) *\}/g)].flatMap(([, table]) => [...table!.matchAll(/: '([^'\n]+)'/g)].map(([, text]) => text!))
}

export const languages = (): string[] => readdirSync('content/labels').map((file) => file.replace('.json', ''))
export const labelsOf = (language: string): Record<string, string> => json(`content/labels/${language}.json`)

const marks = (text: string): string => (text.match(/<\/?\d+\/?>/g) ?? []).join('')
const values = (text: string): string => (text.match(/\{\d+\}/g) ?? []).sort().join('')

/** What would break the screen: a lost {1}, or a link that has gone or moved. */
export function faultIn(english: string, translation: string): string | undefined {
  if (!translation.trim()) return 'empty'
  if (/^ */.exec(english)![0] !== /^ */.exec(translation)![0] || / *$/.exec(english)![0] !== / *$/.exec(translation)![0]) return 'a space at the start or end is lost'
  if (marks(english) !== marks(translation)) return `the tags are not ${marks(english)}`
  if (values(english) !== values(translation)) return `the values are not ${values(english)}`
  return undefined
}

function add(language: string, file: string) {
  const path = `content/labels/${language}.json`
  const all: Record<string, string> = languages().includes(language) ? labelsOf(language) : {}
  const known = englishLabels()
  for (const line of read(file).split('\n').filter(Boolean)) {
    const [english, words, ...rest] = line.split('\t')
    if (!english || !words || rest.length) throw new Error(`Not two columns: ${line}`)
    if (!known.has(english)) throw new Error(`No such English label: ${english}`)
    // A label such as " left" is joined to what stands before it, so the translation keeps the same space.
    const translation = /^ */.exec(english)![0] + words.trim() + / *$/.exec(english)![0]
    const fault = faultIn(english, translation)
    if (fault) throw new Error(`${english}: ${fault}`)
    all[english] = translation
  }
  const kept = [...known.keys()].filter((english) => all[english]).map((english) => `${JSON.stringify(english)}: ${JSON.stringify(all[english])}`)
  writeFileSync(path, `{\n${kept.join(',\n')}\n}\n`)
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [command, language, file] = process.argv.slice(2)
  if (command === 'add' && language && file) add(language, file)
  else if (command === 'todo' && language) {
    const done = languages().includes(language) ? labelsOf(language) : {}
    for (const [english, place] of englishLabels()) if (!done[english]) console.log(`${english}\t${place}`)
  } else if (command === 'report') {
    const all = englishLabels()
    for (const each of languages()) {
      const done = labelsOf(each)
      const missing = [...all].filter(([english]) => !done[english])
      console.log(`${each}: ${all.size - missing.length} of ${all.size}`)
      for (const [english, place] of missing) console.log(`  ${place}: ${english}`)
    }
  } else throw new Error('Use: node tools/labels.ts report, todo <language>, or add <language> <file>')
}
