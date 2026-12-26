import { linesOf } from '../books/chant'
import { loadChapter } from '../books/load'
import { bookMeaning, loadBookMeanings } from '../books/meanings.svelte'
import { nameOfBlock } from '../books/name-of-block'
import type { BookIndex, IndexedChapter, PackedChapter } from '../books/types'
import { kindName } from '../books/names'
import { sayAbout, sayName, sayNote } from '../books/words'
import { writeLine } from '../books/write'
import { t } from '../lib/labels'
import { menuLanguage } from '../lib/language.svelte'
import { countSyllables } from '../lib/sanskrit'
import { scripts } from '../lib/scripts'
import { settings } from '../lib/settings.svelte'
import { languageName } from '../lib/text-language'
import { viewsOf, type VerseChoice } from '../reader/views'
import type { Block, Chapter, Copy } from './copy'
import { madeOn } from './from-text'
import { sanskritLine } from './lines'
import { titleInScript } from '../lib/titles'

const SCRIPT_CODES = { sa: '', or: 'Orya', awa: 'Deva' } as const

/** The language of a line in the chosen script, such as "or" for Odia in its own letters and "or-Deva" in Devanagari. */
function langIn(language: string, written: string): string {
  if (language === 'sa') return scripts[settings.script].lang
  const own = SCRIPT_CODES[language as keyof typeof SCRIPT_CODES] ?? ''
  const found = [['Orya', /\p{Script=Oriya}/u], ['Deva', /\p{Script=Devanagari}/u], ['Latn', /\p{Script=Latin}/u]] as const
  const code = found.find(([, letters]) => letters.test(written))?.[0] ?? scripts[settings.script].lang.split('-')[1]
  return !code || code === own ? language : `${language}-${code}`
}

/** Books do not name their metres, so a line is split in half where its length is that of a known metre. */
const HALVES: Record<number, string> = { 16: 'anushtubh', 22: 'trishtubh', 24: 'jagati', 28: 'vasantatilaka', 30: 'malini', 34: 'mandakranta', 38: 'shardulavikridita', 42: 'sragdhara' }

function versesOf(chapter: PackedChapter, bookLanguage: string, book: string, file: string, address: string, reading: VerseChoice): Block[][] {
  return chapter.map((block, b) => {
    const language = block.language ?? bookLanguage
    const out: Block[] = []
    const label = [block.number, block.kind && kindName(block.kind)].filter(Boolean).join(' · ')
    if (label) out.push({ kind: 'number', lang: menuLanguage(), text: label })
    if (block.speaker) {
      const text = writeLine(block.speaker, language, settings.script)
      out.push({ kind: 'speaker', lang: langIn(language, text), text })
    }
    if (block.prose || language !== 'sa') {
      for (const line of block.lines) {
        const text = writeLine(line, language, settings.script)
        const lang = langIn(language, text)
        out.push(block.prose ? { kind: 'prose', lang, text } : { kind: 'line', lang, quarters: [text.split(' ').map((word) => [{ text: word }])] })
      }
    } else {
      const lines = linesOf(block)
      for (const [v, view] of viewsOf(reading, lines).entries())
        for (const [i, line] of lines.entries())
          out.push({ ...sanskritLine(line, view, HALVES[countSyllables(line.printed)] ?? 'prose', i === lines.length - 1 ? '॥' : '।'), ...(v > 0 && i === 0 && { apart: true }) })
    }
    if (block.meaning) {
      out.push({ kind: 'meaning', ...bookMeaning(book, file, `${address}/${nameOfBlock(chapter, b)}`, block.meaning) })
    }
    return out
  })
}

export interface Part {
  division?: string
  chapter?: string
}

/** The chapters that a part of a book holds, or all of them. */
export const chaptersIn = (index: BookIndex, { division, chapter }: Part): { group: string; chapter: IndexedChapter; division: string }[] =>
  index.divisions
    .filter(({ id }) => !division || id === division)
    .flatMap((part) => part.chapters.filter(({ id }) => !chapter || id === chapter).map((chapter) => ({ group: part.title, division: part.id, chapter })))

export function copyOfBook(index: BookIndex, part: Part, reading: VerseChoice = 'printed'): Copy {
  const language = index.language ?? 'sa'
  const wanted = chaptersIn(index, part)
  const division = part.division && index.divisions.find(({ id }) => id === part.division)?.title
  const titleWith = (say: (name: string) => string) =>
    [say(index.title), division && [say(division), part.chapter].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const title = titleWith(sayName)
  const chapters = wanted.map(({ group, division, chapter }): Chapter => ({
    group: sayName(group),
    title: [t`Chapter ${chapter.id}`, chapter.title && sayName(chapter.title)].filter(Boolean).join(': '),
    load: async () => {
      await loadBookMeanings(index.id, chapter.file)
      const verses = versesOf(await loadChapter(index.id, division, chapter), language, index.id, chapter.file, `${division}/${chapter.id}`, reading)
      return chapter.note ? [[{ kind: 'note', lang: menuLanguage(), text: sayNote(chapter.note) }], ...verses] : verses
    },
  }))
  return {
    title,
    titleInScript: language === 'sa' ? titleInScript(titleWith((name) => name)) : undefined,
    language: languageName(language),
    lang: langIn(language, writeLine('', language, settings.script)),
    notesLang: menuLanguage(),
    notes: [
      ...(reading !== 'printed' ? [t('A hyphen is a place to split a long word. Do not pause there.')] : []),
      ...(language === 'sa' && settings.marks === 'on' ? [t('A line under a letter means a long vowel, held for two beats.')] : []),
    ],
    chapters,
    credits: [
      sayAbout(index.edition),
      ...index.gaps.map(sayAbout),
      t`Source: ${sayAbout(index.source)}. Licence: ${sayAbout(index.licence)}.`,
      madeOn(),
    ],
  }
}
