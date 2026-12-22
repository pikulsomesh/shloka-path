import { loadChapter } from '../books/load'
import { bookMeaning, loadBookMeanings, nameOfBlock } from '../books/meanings.svelte'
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
import type { Block, Chapter, Copy } from './copy'
import { madeOn } from './from-text'
import { sanskritLine, titleInScript } from './lines'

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

function versesOf(chapter: PackedChapter, bookLanguage: string, book: string, address: string): Block[][] {
  return chapter.map((block, b) => {
    const language = block.language ?? bookLanguage
    const out: Block[] = []
    const label = [block.number, block.kind && kindName(block.kind)].filter(Boolean).join(' · ')
    if (label) out.push({ kind: 'number', lang: menuLanguage(), text: label })
    if (block.speaker) {
      const text = writeLine(block.speaker, language, settings.script)
      out.push({ kind: 'speaker', lang: langIn(language, text), text })
    }
    for (const [i, line] of block.lines.entries()) {
      if (block.prose || language !== 'sa') {
        const text = writeLine(line, language, settings.script)
        const lang = langIn(language, text)
        out.push(block.prose ? { kind: 'prose', lang, text } : { kind: 'line', lang, quarters: [text.split(' ').map((word) => [{ text: word }])] })
      } else out.push(sanskritLine({ printed: line, easy: line, words: [] }, 'printed', HALVES[countSyllables(line)] ?? 'prose', i === block.lines.length - 1 ? '॥' : '।'))
    }
    if (block.meaning) {
      out.push({ kind: 'meaning', ...bookMeaning(book, `${address}/${nameOfBlock(block, b)}`, block.meaning) })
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

export function copyOfBook(index: BookIndex, part: Part): Copy {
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
      await loadBookMeanings(index.id)
      const verses = versesOf(await loadChapter(index.id, division, chapter), language, index.id, `${division}/${chapter.id}`)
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
      `${t('Unreviewed')}. ${t('No person has checked this text yet.')}`,
      ...(language === 'sa' && settings.marks === 'on' ? [t('A line under a letter means a long vowel, held for two beats.')] : []),
    ],
    chapters,
    credits: [
      sayAbout(index.edition),
      ...index.gaps.map(sayAbout),
      t`Source: ${sayAbout(index.source)}. Licence: ${sayAbout(index.licence)}.`,
      madeOn(),
    ],
    unreviewed: t('Unreviewed'),
  }
}
