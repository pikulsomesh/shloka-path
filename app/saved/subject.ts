import type { Name, Verse, Word } from '../../content/types'
import { dandaAfter } from '../lib/metre'
import { settings, show } from '../lib/settings.svelte'
import type { Script } from '../lib/scripts'
import { findVerse, nameOf, names, verseTitle } from '../lib/text'
import { languages } from '../meanings/languages'
import { translate, type Source } from '../meanings/translations.svelte'
import { sourceOf } from '../meanings/WordMeaning.svelte'
import { markLine, soundsBefore } from '../reader/marks'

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
  const about = id.startsWith('name/') ? names[Number(id.slice(5)) - 1] : undefined
  const found = findVerse(about ? `vsn-names-${about.verse}` : id)
  if (!found) return
  const { verse, text } = found
  const section = text.sections.find(({ id }) => id === verse.section)!
  const base = { id, verse, licence: text.licence }
  if (about) {
    const word = verse.lines.flatMap(({ words }) => words).find((word) => word.name === about.n)
    if (!word) return
    return { ...base, title: `${text.title}, name ${about.n}`, href: `#/read/${verse.id}/${about.n}`, opening: word.form, name: { about, word } }
  }
  const place = verseTitle(verse, section)
  return {
    ...base,
    title: `${text.title}, ${verse.number ? place.toLowerCase() : place}`,
    href: `#/read/${verse.id}`,
    opening: verse.lines[0]!.printed,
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

function nameSource({ meaningSource }: Name): string {
  if (!meaningSource || meaningSource === 'sastry-commentary-first-sentence') return SASTRY
  return meaningSource === 'editorial-from-sastry' ? SHORTENED : OURS
}
const verseSource = ({ meaningSource }: Verse) => (meaningSource === 'open data' ? OPEN_DATA : OURS)

export function toShare({ title, href, verse, licence, name }: Subject, { breaks, meaning, script }: Options): Share {
  const view = breaks ? 'easy' : 'printed'
  const words = name ? [name.word] : verse.lines.flatMap((line) => line.words)
  const listed = !name && !verse.meaning
  const sources = !meaning ? [] : name ? [nameSource(name.about)] : verse.meaning ? [verseSource(verse)] : words.map((word) => (word.name ? nameSource(nameOf(word)!) : OURS))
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
    : verse.meaning && inLanguage({ kind: 'verses', text: findVerse(verse.id)!.text.id, key: verse.id, field: 'meaning' }, verse.meaning)
  const list = listed ? words.flatMap((word) => {
    const english = nameOf(word)?.meaning ?? word.meaning
    return english ? [{ word: show(word.form), meaning: inLanguage(sourceOf(word), english) }] : []
  }) : []
  const translator = translated ? `. ${languages[settings.meanings].name} translation by ${OURS}, unreviewed` : ''

  const breaksShown = verse.review.breaks === 'unreviewed' && breaks && (!name || !!parts)
  const unchecked = [breaksShown && 'word breaks', meaning && (listed ? 'meanings' : 'meaning')].filter(Boolean).join(' and ')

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
    ...(unchecked && { unreviewed: `Unreviewed: ${unchecked} not checked by a person yet.` }),
    ...(sources.length && { by: `${words.length > 1 && listed ? 'Meanings' : 'Meaning'} by ${[...new Set(sources)].join('; ')}${translator}` }),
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
    [share.link, ...(share.by ? [share.by] : []), `Licence: ${share.licence}. Sources: ${APP}#/credits`].join('\n'),
  ].filter(Boolean).join('\n\n')
}
