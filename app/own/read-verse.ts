// Turns text that a learner pasted into verses the reader can show. It uses the same program that drafts new texts.
import { t } from '../lib/labels'
import type { Line, Verse } from '../../content/types'
import { buildLexicon, draftLine, type Lexicon } from '../../tools/newtext/breaks'
import { isSpeaker, readBody } from '../../tools/newtext/draft'
import { identifyMetre, type Metre } from '../../tools/newtext/metre'
import { detectScheme, type Scheme } from '../../tools/newtext/script'
import { fitsMetre, METRES, TIMED_METRES } from '../lib/metre'
import { countSyllables, pieceProblem } from '../lib/sanskrit'
import { names, texts, verseTitle } from '../lib/text'

export interface OwnVerse {
  verse: Verse
  metre: MetreCheck
}

export interface MetreCheck {
  /** Missing when no known metre comes close. */
  name?: string
  /** False when the match is loose, so the name is only a guess. */
  sure: boolean
  /** Places that break the pattern, in plain words. */
  issues: string[]
}

export interface Reading {
  verses: OwnVerse[]
  scheme: Scheme
  /** What the learner should know about the text as a whole. */
  notes: string[]
}

/** Longer texts would keep a phone busy. */
export const MOST_LETTERS = 10_000
const LONGEST_WORD = 200

/** Said to the learner as it is. */
export class PasteError extends Error {}

const DEVANAGARI = /[\u0904-\u0939\u0958-\u0961]/
const LATIN = /\p{Script=Latin}/u

/** Words that the published texts have already divided, named the way a learner knows them. */
export function publishedWords(): Lexicon {
  const entries = texts.flatMap((text) => text.sections.flatMap((section) => section.verses.flatMap((verse) =>
    verse.lines.flatMap((line) => line.words.map((word) => ({ word, verse: `${text.title}, ${verseTitle(verse, section)}` }))))))
  return buildLexicon(entries, names.map((name) => name.roman))
}

/** Leaves the Sanskrit, and says what was left out. */
function clean(pasted: string, notes: string[]): string {
  // At the start of a line these mean something in the files that new texts are written in, but not here.
  let lines = pasted.replace(/^\uFEFF/, '').split(/\r\n?|\n|\u2028|\u2029/).map((line) => line.replace(/^[\s#>/*•]+/, '').replace(/^(meaning|metre|metre note):.*/i, ''))
  if (DEVANAGARI.test(pasted)) {
    // Websites often print the Roman spelling and a translation below the Devanagari.
    if (LATIN.test(pasted)) notes.push('The Devanagari was used, and everything in Roman letters was left out.')
    lines = lines.map((line) => (!DEVANAGARI.test(line) && LATIN.test(line) ? '' : line.replace(/[\p{Script=Latin}\u0300-\u036f]+/gu, ' ')))
  }
  return lines.join('\n')
}

const fitsAll = (rows: string[], metre: Metre) => rows.every((row) => fitsMetre(countSyllables(row), metre.id))

/** Divides the words into lines of equal length, or gives up when a line would end inside a word. */
function divide(words: string[], size: number): string[] | null {
  const rows: string[] = []
  let row: string[] = []
  let count = 0
  for (const word of words) {
    row.push(word)
    count += countSyllables(word)
    if (count > size) return null
    if (count === size) {
      rows.push(row.join(' '))
      row = []
      count = 0
    }
  }
  return row.length || rows.length < 2 ? null : rows
}

/** A verse is often pasted as one long line, or broken where a screen was full. Finds its real lines when a metre shows them. */
export function findLines(rows: string[]): { rows: string[]; metre: Metre | null } {
  const metre = identifyMetre(rows)
  if (metre && (fitsAll(rows, metre) || TIMED_METRES.has(metre.id))) return { rows, metre }
  const words = rows.join(' ').split(' ')
  let best: { rows: string[]; metre: Metre } | undefined
  for (const quarter of new Set(Object.values(METRES))) {
    // Half verses for the short metres and quarters for the long ones, as they are usually printed.
    const divided = divide(words, quarter <= 12 ? quarter * 2 : quarter)
    const found = divided && identifyMetre(divided)
    if (!found || found.confidence === 'low' || !fitsAll(divided, found)) continue
    if (!best || found.issues.length < best.metre.issues.length) best = { rows: divided, metre: found }
  }
  return best ?? { rows, metre }
}

/** The metre check speaks to people who add texts. Learners get everyday words. */
const plainWords = (message: string): string => {
  const text = message
    .replace(/ \(this is neither [^)]*\)/, '')
    .replace(/: check (it|the vowel lengths).*$/, '')
    .replaceAll('pāda', 'quarter')
    .replaceAll('mātrās', 'beats')
    .replaceAll('(hypermetric)', '(one too many)')
  return text[0]!.toUpperCase() + text.slice(1)
}

function checkMetre(metre: Metre | null): MetreCheck {
  if (!metre) return { sure: false, issues: [] }
  return { name: metre.name, sure: metre.confidence !== 'low', issues: metre.issues.map(({ message }) => plainWords(message)) }
}

function breakLine(row: string, lexicon: Lexicon): Line {
  // Hyphens typed between the parts of a compound are kept only where the pieces can be chanted.
  const typed = row.split(' ').map((word) => (pieceProblem(word.split('-')) ? word.replaceAll('-', '') : word)).join(' ')
  try {
    return draftLine(typed, lexicon).line
  } catch {
    // The words could not be told apart, so they stay as they are printed.
    const printed = typed.replaceAll('-', '')
    const words = printed.split(' ').map((form, at) => ({ form, parts: [form], at: [at], confidence: 'low' as const }))
    return { printed, easy: typed, words }
  }
}

export function readPasted(pasted: string, lexicon: Lexicon, spelling?: Scheme): Reading {
  if (pasted.length > MOST_LETTERS) throw new PasteError(t('That is too long. Paste up to about 50 verses at a time.'))
  if (!DEVANAGARI.test(pasted) && !LATIN.test(pasted)) {
    throw new PasteError(/\p{L}/u.test(pasted) ? t('This page reads Devanagari and Roman letters only.') : t('Paste a verse first.'))
  }
  const notes: string[] = []
  const text = clean(pasted, notes)
  if (text.split(/[\s|।॥-]+/).some((word) => word.length > LONGEST_WORD)) throw new PasteError(t('One word is too long to read. Check that the spaces were copied too.'))

  const scheme = spelling && !DEVANAGARI.test(text) ? spelling : detectScheme(text)
  const warnings: string[] = []
  const { sections } = readBody(text.split('\n'), 0, '', scheme, warnings)
  const blocks = sections.flatMap((section) => section.blocks)

  const verses: OwnVerse[] = []
  let speaker: string | undefined
  for (const block of blocks) {
    const rows = block.rows.map((row) => row.text).filter((row) => countSyllables(row) > 0)
    if (rows[0] && isSpeaker(rows[0])) speaker = rows.shift()
    if (!rows.length) continue
    const found = findLines(rows)
    verses.push({
      verse: {
        id: `own-${verses.length + 1}`,
        section: 'own',
        ...(block.number === undefined ? {} : { number: block.number }),
        metre: found.metre?.id ?? 'unknown',
        ...(speaker ? { speaker: breakLine(speaker, lexicon) } : {}),
        lines: found.rows.map((row) => breakLine(row, lexicon)),
        review: { breaks: 'unreviewed', audio: 'unreviewed' },
      },
      metre: checkMetre(found.metre),
    })
    speaker = undefined
  }
  if (!verses.length) throw new PasteError(t('No verse was found in that text.'))

  const said = verses.flatMap(({ verse }) => verse.lines.map((line) => line.printed)).join(' ')
  if (scheme !== 'devanagari' && countSyllables(said) >= 16 && !/[āīū]/.test(said)) {
    notes.push('No long vowels are marked here, so the reading marks and the metre check will be wrong. Paste it in Devanagari, or in Roman with marks such as ā and ṣ.')
  }
  notes.push(...warnings.map((warning) => warning.replace(/^line (\d+): /, 'Line $1 of what you pasted: ')))
  return { verses, scheme, notes }
}
