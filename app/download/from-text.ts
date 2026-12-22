import type { Meanings, Verse } from '../../content/types'
import { writeTime } from '../lib/dates'
import { t } from '../lib/labels'
import { menuLanguage } from '../lib/language.svelte'
import { dandaAfter } from '../lib/metre'
import { settings, show, showIn } from '../lib/settings.svelte'
import { languageName } from '../lib/text-language'
import { nameOf, type Section, type Text } from '../lib/text'
import { languages } from '../meanings/languages'
import { sourceOf, verseSource, type Source } from '../meanings/sources'
import { translate } from '../meanings/translations.svelte'
import type { Block, Copy } from './copy'
import { langOf, sanskritLine, titleInScript } from './lines'

export interface Choices {
  reading: 'easy' | 'printed'
  extra: 'none' | 'verse' | 'word'
}

export const madeOn = (): string => t`Made with Shloka Path on ${writeTime(new Date(), { day: 'numeric', month: 'long', year: 'numeric' })}. Corrections appear at pikulsomesh.github.io/shloka-path.`

export const sourceOfText = ({ language, source, licence }: Text): string =>
  language === 'sa' ? t`Sanskrit text: ${source}. ${licence}.` : t`Source: ${source}. Licence: ${licence}.`

const isUnreviewed = ({ review }: Verse) => review.breaks === 'unreviewed'

/** What a printed or downloaded copy says before the text. The words are the same on paper and in a file. */
export function notesOn(verses: Verse[], { reading, extra }: Choices): string[] {
  const every = verses.every(isUnreviewed)
  const some = verses.some(isUnreviewed)
  const open = [
    some && (every ? t('The word breaks have not been checked by a person yet.') : t('The word breaks of the verses marked “Unreviewed” have not been checked by a person yet.')),
    extra !== 'none' && t('The meanings have not been checked by a person yet either.'),
    extra !== 'none' && settings.meanings !== 'en' && t`Claude translated them into ${t(languages[settings.meanings].name)}, and what is not translated is in English.`,
  ].filter(Boolean)
  const marks = [
    reading === 'easy' && t('A hyphen is a place to split a long word. Do not pause there.'),
    settings.marks === 'on' && t('A line under a letter means a long vowel, held for two beats. A shaded letter is a sound that changed because two words meet.'),
  ].filter(Boolean)
  return [open.length && `${t('Unreviewed')}. ${open.join(' ')}`, marks.join(' ')].filter((note) => typeof note === 'string' && note !== '') as string[]
}

export function copyOfText(text: Text, sections: Section[], title: string, choices: Choices, meanings: Meanings): Copy {
  const { reading, extra } = choices
  const verses = sections.flatMap((section) => section.verses)
  const every = verses.every(isUnreviewed)
  const some = verses.some(isUnreviewed)
  const lang = langOf(settings.script)
  const notesLang = menuLanguage()

  const said = (source: Source, english: string) => {
    const translated = translate(source, english)
    return translated ? { text: translated, lang: settings.meanings } : { text: english, lang: 'en' }
  }

  function blocks(verse: Verse): Block[] {
    const out: Block[] = []
    const label = [verse.number, !every && isUnreviewed(verse) && t('Unreviewed')].filter(Boolean).join(' · ')
    if (label) out.push({ kind: 'number', lang: notesLang, text: label })
    if (verse.speaker) out.push({ kind: 'speaker', lang, text: show(verse.speaker[reading]) })
    for (const [i, line] of verse.lines.entries()) {
      out.push(sanskritLine(line, reading, verse.metre, dandaAfter(verse, i)))
      if (settings.second !== 'none' && settings.second !== settings.script) out.push({ kind: 'second', lang: langOf(settings.second), text: showIn(settings.second, line[reading]) })
    }
    if (extra === 'word')
      for (const word of verse.lines.flatMap(({ words }) => words)) {
        const english = nameOf(word)?.meaning ?? word.meaning
        if (!english) continue
        const { text, lang: meaningLang } = said(sourceOf(word), english)
        out.push({ kind: 'word', lang, word: show(word.form), meaning: text, meaningLang, ...(word.name && { number: String(word.name) }) })
      }
    const meaning = extra !== 'none' && (verse.meaning ?? meanings.verses[verse.id]?.meaning)
    if (meaning) out.push({ kind: 'meaning', ...said(verseSource(verse), meaning) })
    return out
  }

  return {
    title,
    titleInScript: titleInScript(title),
    language: languageName(text.language),
    lang,
    notesLang,
    notes: notesOn(verses, choices),
    chapters: sections.map((section) => ({
      title: text.sections.length > 1 ? section.title : '',
      load: async () => section.verses.map(blocks),
    })),
    credits: [
      sourceOfText(text),
      ...(extra === 'none' ? [] : [t('The app names the source of each meaning. Those without a source of their own were written by Claude, an AI model.')]),
      madeOn(),
    ],
    unreviewed: some || extra !== 'none' ? t('Unreviewed') : '',
  }
}
