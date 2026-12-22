import type { Name, Verse, Word } from '../../content/types'
import { dandaAfter } from '../lib/metre'
import { settings, show } from '../lib/settings.svelte'
import type { Script } from '../lib/scripts'
import { findVerse, nameOf, namesOf, texts, verseTitle } from '../lib/text'
import { languages } from '../meanings/languages'
import { sourceOf, verseSource, type Source } from '../meanings/sources'
import { translate } from '../meanings/translations.svelte'
import { markLine, soundsBefore } from '../reader/marks'
import { t } from '../lib/labels'

/** The public address of the app. A shared verse links to it, wherever it was shared from. */
const APP = 'https://pikulsomesh.github.io/shloka-path/'

export interface Subject {
  /** What the entry is kept under: see AllKept. */
  id: string
  title: string
  /** Where it opens in the app. */
  href: string
  /** A few words to know it by, in Roman. */
  opening: string
  verse: Verse
  licence: string
  /** Set when it is one name and not a whole verse. */
  name?: { about: Name; word: Word }
}

/** Finds what an entry is about, or nothing if the text no longer has it. */
export function findSubject(id: string): Subject | undefined {
  if (id.startsWith('name/')) return findName(id)
  const found = findVerse(id)
  if (!found) return
  const { verse, text } = found
  const section = text.sections.find(({ id }) => id === verse.section)!
  const place = verseTitle(verse, section)
  return {
    id,
    verse,
    licence: text.licence,
    title: `${text.title}, ${verse.number ? place.toLowerCase() : place}`,
    href: `#/verse/${verse.id}`,
    opening: verse.lines[0]!.printed,
  }
}

function findName(id: string): Subject | undefined {
  const [number, textId = 'vsn'] = id.split('/').slice(1).reverse()
  const about = namesOf(textId)[Number(number) - 1]
  const text = texts.find(({ id }) => id === textId)
  if (!about || !text) return
  for (const verse of text.verses) {
    const word = verse.lines.flatMap(({ words }) => words).find((word) => nameOf(word) === about)
    if (!word) continue
    // Only the names of the Viṣṇu Sahasranāma have pages of their own.
    const href = textId === 'vsn' ? `#/name/${about.n}` : `#/read/${verse.id}/${about.n}`
    return { id, verse, licence: text.licence, title: t`${text.title}, name ${about.n}`, href, opening: word.form, name: { about, word } }
  }
}

export interface Options {
  breaks: boolean
  meaning: boolean
  script: Script
}

/** What goes on the picture and into the text. The learner's own note is never part of it. */
export interface Share {
  title: string
  speaker?: string
  /** The verse in the learner's script, one entry for each printed line, split into quarters. */
  lines: string[][]
  /** The parts of a name, joined by plus signs. */
  parts?: string
  /** What the whole verse means, or the name. */
  meaning?: string
  /** The words with their meanings, for a verse that has no meaning as a whole. */
  words: { word: string; meaning: string }[]
  /** Says what no person has checked. */
  unreviewed?: string
  /** Who wrote the meanings. */
  by?: string
  licence: string
  link: string
}

const SASTRY = 'R. A. Sastry, 1927'
const OPEN_DATA = 'the Śrī Viṣṇu Sahasranāma library'
const OURS = 'Claude (AI)'
const SHORTENED = `${OURS}, from ${SASTRY}`

function nameBy({ meaningSource }: Name): string {
  if (!meaningSource || meaningSource === 'sastry-commentary-first-sentence') return SASTRY
  return meaningSource === 'editorial-from-sastry' ? SHORTENED : OURS
}
const verseBy = ({ meaningSource }: Verse) => (meaningSource === 'open data' ? OPEN_DATA : OURS)

export function toShare({ title, href, verse, licence, name }: Subject, { breaks, meaning, script }: Options): Share {
  const view = breaks ? 'easy' : 'printed'
  const words = name ? [name.word] : verse.lines.flatMap((line) => line.words)
  const listed = !name && !verse.meaning
  const sources = !meaning ? [] : name ? [nameBy(name.about)] : verse.meaning ? [verseBy(verse)] : words.map((word) => { const about = nameOf(word); return about ? nameBy(about) : OURS })
  const parts = name && breaks && name.word.parts.length > 1 ? name.word.parts.map((part) => show(part)).join(' + ') : undefined

  let translated = false
  /** In the language the learner chose, or in English where there is no translation. */
  const inLanguage = (source: Source, english: string) => {
    const text = translate(source, english)
    if (text) translated = true
    return text ?? english
  }
  const about = name
    ? inLanguage(sourceOf(name.word), name.about.meaning)
    : verse.meaning && inLanguage(verseSource(verse), verse.meaning)
  const list = listed ? words.flatMap((word) => {
    const english = nameOf(word)?.meaning ?? word.meaning
    return english ? [{ word: show(word.form), meaning: inLanguage(sourceOf(word), english) }] : []
  }) : []
  const translator = translated ? t`. ${t(languages[settings.meanings].name)} translation by ${OURS}, unreviewed` : ''

  const by = [...new Set(sources)].join('; ')
  const breaksShown = verse.review.breaks === 'unreviewed' && breaks && (!name || !!parts)
  const unchecked = !meaning ? (breaksShown ? t('Unreviewed: word breaks not checked by a person yet.') : '')
    : breaksShown ? (listed ? t('Unreviewed: word breaks and meanings not checked by a person yet.') : t('Unreviewed: word breaks and meaning not checked by a person yet.'))
    : listed ? t('Unreviewed: meanings not checked by a person yet.') : t('Unreviewed: meaning not checked by a person yet.')

  return {
    title,
    ...(!name && verse.speaker && { speaker: show(verse.speaker[view]) }),
    lines: name
      ? [[show(name.word.form)]]
      : verse.lines.map((line, i) => {
          const quarters = markLine(line, view, verse.metre, script)
          const written = quarters.map((pieces, q) =>
            pieces.map((piece, p) => piece.runs.map((run, r) => (run.gap ? '-' : show(run.roman, soundsBefore(quarters, q, p, r)))).join('')).join(' '),
          )
          const end = dandaAfter(verse, i)
          return end ? [...written.slice(0, -1), `${written.at(-1)}\u00a0${end}`] : written
        }),
    ...(parts && { parts }),
    ...(meaning && about && { meaning: about }),
    words: meaning ? list : [],
    ...(unchecked && { unreviewed: unchecked }),
    ...(sources.length && { by: (words.length > 1 && listed ? t`Meanings by ${by}` : t`Meaning by ${by}`) + translator }),
    licence,
    link: APP + href,
  }
}

/** The verse as a message. */
export function asText(share: Share): string {
  // A quarter that ends inside a word ends with a hyphen, and runs straight on into the next.
  const lines = share.lines.map((quarters) => quarters.join(' ').replaceAll('- ', '-'))
  return [
    share.title,
    [...(share.speaker ? [share.speaker] : []), ...lines, ...(share.parts ? [share.parts] : [])].join('\n'),
    share.meaning ?? share.words.map(({ word, meaning }) => `${word}: ${meaning}`).join('\n'),
    share.unreviewed ?? '',
    [share.link, ...(share.by ? [share.by] : []), t`Licence: ${share.licence}. Sources: ${`${APP}#/credits`}`].join('\n'),
  ].filter(Boolean).join('\n\n')
}
