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
import { oneView, viewsOf, type VerseChoice } from '../reader/views'
import type { Block, Copy } from './copy'
import { langOf, sanskritLine } from './lines'
import { titleInScript } from '../lib/titles'

export interface Choices {
  /** "both" writes each verse as printed, and again in easy pieces. */
  reading: VerseChoice
  extra: 'none' | 'verse' | 'word'
}

export const madeOn = (): string => t`Made with Śloka Path on ${writeTime(new Date(), { day: 'numeric', month: 'long', year: 'numeric' })}. Corrections appear at pikulsomesh.github.io/shloka-path.`

export const sourceOfText = ({ language, source, licence }: Text): string =>
  language === 'sa' ? t`Sanskrit text: ${source}. ${licence}.` : t`Source: ${source}. Licence: ${licence}.`

/** What a printed or downloaded copy says before the text. The words are the same on paper and in a file. */
export function notesOn({ reading, extra }: Choices): string[] {
  const marks = [
    reading !== 'printed' && t('A hyphen is a place to split a long word. Do not pause there.'),
    settings.marks === 'on' && t('A line under a letter means a long vowel, held for two beats. A shaded letter is a sound that changed because two words meet.'),
  ].filter(Boolean)
  return [
    extra !== 'none' && settings.meanings !== 'en' && t`The meanings are translated into ${t(languages[settings.meanings].name)}. What is not translated is in English.`,
    marks.join(' '),
  ].filter((note) => typeof note === 'string' && note !== '') as string[]
}

export function copyOfText(text: Text, sections: Section[], title: string, choices: Choices, meanings: Meanings): Copy {
  const { reading, extra } = choices
  const lang = langOf(settings.script)
  const notesLang = menuLanguage()

  const said = (source: Source, english: string) => {
    const translated = translate(source, english)
    return translated ? { text: translated, lang: settings.meanings } : { text: english, lang: 'en' }
  }

  function blocks(verse: Verse): Block[] {
    const out: Block[] = []
    if (verse.number) out.push({ kind: 'number', lang: notesLang, text: String(verse.number) })
    if (verse.speaker) out.push({ kind: 'speaker', lang, text: show(verse.speaker[oneView(reading)]) })
    const views = viewsOf(reading, verse.lines)
    for (const [v, view] of views.entries())
      for (const [i, line] of verse.lines.entries()) {
        out.push({ ...sanskritLine(line, view, verse.metre, dandaAfter(verse, i)), ...(v > 0 && i === 0 && { apart: true }) })
        if (v === views.length - 1 && settings.second !== 'none' && settings.second !== settings.script) out.push({ kind: 'second', lang: langOf(settings.second), text: showIn(settings.second, line[view]) })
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
    notes: notesOn(choices),
    chapters: sections.map((section) => ({
      title: text.sections.length > 1 ? section.title : '',
      load: async () => section.verses.map(blocks),
    })),
    credits: [
      sourceOfText(text),
      ...(extra === 'none' ? [] : [t('The app names the source of each meaning. Those without a source of their own were written for this app with Claude, an AI model.')]),
      madeOn(),
    ],
  }
}
