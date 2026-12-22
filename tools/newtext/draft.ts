// Turns one file from texts/ into the files the app reads. The format is described in docs/adding-a-text.md.
import type { Kind, Part, TextInfo, TextLanguage, Verse } from '../../content/types.ts'
import { fitsMetre, METRES, TIMED_METRES } from '../../app/lib/metre.ts'
import { countSyllables } from '../../app/lib/sanskrit.ts'
import { draftLine, type Lexicon } from './breaks.ts'
import { identifyMetre } from './metre.ts'
import { detectScheme, toIast, type Scheme } from './script.ts'

export interface Draft {
  info: TextInfo
  /** File name and contents, for content/texts/<id>/. */
  parts: { file: string, part: Part }[]
  /** What a person should look at, in Markdown. */
  report: string
}

interface Row { at: number, text: string }
interface Block { rows: Row[], prose: boolean, number?: number, fields: Record<string, string> }
interface SourceSection { title: string, blocks: Block[] }

const SCHEMES: Scheme[] = ['devanagari', 'iast', 'itrans', 'hk']
const HEADER = ['title', 'source', 'licence', 'language', 'script', 'order', 'kind']
const LANGUAGES: TextLanguage[] = ['sa', 'or', 'awa']
const KINDS: Kind[] = ['names', 'scripture', 'venkatesha', 'hymns', 'prayers']
const VERSE_FIELDS = /^(meaning|metre|metre note):\s*(.+)$/i

/** A name for addresses: "Dvādaśanāma Pañjara" becomes "dvadashanama-panjara". */
export const slug = (title: string): string =>
  title.toLowerCase().replace(/[śṣ]/g, 'sh').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Titles are shown as typed, but the rest of the app expects Roman letters. */
const romanTitle = (title: string): string => {
  if (detectScheme(title) !== 'devanagari') return title
  const roman = toIast(title, 'devanagari').text.replace(/[|\s]+/g, ' ').trim()
  return roman[0]!.toUpperCase() + roman.slice(1)
}

function readHeader(lines: string[]): { header: Record<string, string>, bodyStart: number } {
  const header: Record<string, string> = {}
  let i = 0
  for (; i < lines.length; i++) {
    const line = lines[i]!.trim()
    if (line.startsWith('//')) continue
    if (!line) {
      if (Object.keys(header).length) break
      continue
    }
    const [, key, value] = /^([a-z]+):\s*(.*)$/i.exec(line) ?? []
    if (!key || !HEADER.includes(key.toLowerCase())) throw new Error(`line ${i + 1}: the top of the file may only have ${HEADER.join(', ')}. Leave an empty line before the first verse.`)
    header[key.toLowerCase()] = value!.trim()
  }
  for (const key of ['title', 'source', 'licence', 'language']) if (!header[key]) throw new Error(`"${key}:" is missing at the top of the file`)
  // Their terms do not allow it, so this must stop here rather than be a warning.
  if (/sanskritdocuments\.org/i.test(header.source!)) throw new Error('Text from sanskritdocuments.org may not be used: its terms do not allow copying it into other apps')
  if (header.script && !SCHEMES.includes(header.script.toLowerCase() as Scheme)) throw new Error(`"script:" must be one of ${SCHEMES.join(', ')}`)
  if (header.order && !Number.isFinite(Number(header.order))) throw new Error('"order:" must be a number')
  if (!LANGUAGES.includes(header.language!.toLowerCase() as TextLanguage)) throw new Error(`"language:" must be one of ${LANGUAGES.join(', ')}`)
  if (header.kind && !KINDS.includes(header.kind.toLowerCase() as Kind)) throw new Error(`"kind:" must be one of ${KINDS.join(', ')}`)
  return { header, bodyStart: i }
}

/** Finds the verses. It converts nothing except the lines of Sanskrit. */
export function readBody(lines: string[], bodyStart: number, title: string, script: Scheme | undefined, warnings: string[]): { sections: SourceSection[], scheme: Scheme } {
  const isSanskrit = (line: string) => line.trim() !== '' && !/^\s*(#|\/\/)/.test(line) && !VERSE_FIELDS.test(line.trim())
  const scheme = script ?? detectScheme(lines.slice(bodyStart).filter(isSanskrit).join('\n'))
  const sections: SourceSection[] = []
  let block: Block | undefined
  let closed = true

  const sectionNow = () => sections.at(-1) ?? (sections.push({ title, blocks: [] }), sections[0]!)
  const blockNow = (prose: boolean): Block => {
    if (closed || !block || block.prose !== prose) sectionNow().blocks.push((block = { rows: [], prose, fields: {} }))
    closed = false
    return block!
  }

  for (let i = bodyStart; i < lines.length; i++) {
    const line = lines[i]!.trim()
    if (line.startsWith('//')) continue
    if (!line) {
      closed = true
    } else if (line.startsWith('#')) {
      sections.push({ title: romanTitle(line.replace(/^#+\s*/, '')), blocks: [] })
      closed = true
      block = undefined
    } else if (VERSE_FIELDS.test(line)) {
      const [, key, value] = VERSE_FIELDS.exec(line)!
      if (!block) throw new Error(`line ${i + 1}: "${key}:" must come after a verse`)
      block.fields[key!.toLowerCase()] = value!
    } else {
      const prose = line.startsWith('>')
      const read = toIast(line.replace(/^>\s*/, ''), scheme)
      warnings.push(...read.warnings.map((warning) => warning.replace(/^line \d+/, `line ${i + 1}`)))
      // A double bar ends a verse, and may be followed by its number and another bar.
      for (const [, body, bars, number] of read.text.matchAll(/([^|]*)(\|*)\s*(?:(?:\d+\s*[-–.:]\s*)*(\d+)\s*\|+)?/g)) {
        const text = body!.replace(/[^\p{L}\p{M}’\s-]/gu, ' ').replace(/\s*-\s*/g, '-').replace(/(^|\s)-+|-+(?=\s|$)/g, '$1').replace(/\s+/g, ' ').trim()
        const target = text ? blockNow(prose) : block
        if (text) target!.rows.push({ at: i + 1, text })
        const typedNumber = number ?? (text ? /(\d+)\s*$/.exec(body!)?.[1] : undefined)
        if (target && typedNumber && !prose) target.number = Number(typedNumber)
        if (bars === '||' || number) closed = true
      }
    }
  }
  return { sections: sections.filter((section) => section.blocks.length), scheme }
}

export const isSpeaker = (text: string) => /(^|\s)[’\p{L}\p{M}-]*(uvāca|ūcuḥ|ūcatuḥ)$/u.test(text) && countSyllables(text) <= 12

export function draftText(id: string, source: string, lexicon: Lexicon, nextOrder: number): Draft {
  if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new Error(`"${id}" cannot be a file name here: use small letters, digits and hyphens, such as "narayana-kavacha.txt"`)
  const lines = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')
  const { header, bodyStart } = readHeader(lines)
  const title = romanTitle(header.title!)
  const warnings: string[] = []
  const { sections, scheme } = readBody(lines, bodyStart, title, header.script?.toLowerCase() as Scheme | undefined, warnings)
  if (!sections.length) throw new Error('There are no verses in this file')

  const info: TextInfo = { id, title, order: header.order ? Number(header.order) : nextOrder, kind: (header.kind?.toLowerCase() ?? 'hymns') as Kind, language: header.language!.toLowerCase() as TextLanguage, source: header.source!, licence: header.licence! }
  const metreRows: string[] = []
  const mustFix: string[] = []
  const oddJoins: string[] = []
  const counts = { verses: 0, prose: 0, words: 0, copied: 0 }
  const usedIds = new Set<string>()
  const usedSections = new Set<string>()

  const parts = sections.map(({ title, blocks }, s) => {
    const section = sections.length > 1 ? slug(title) : 'verses'
    if (!section || usedSections.has(section)) throw new Error(`The section title "${title}" is empty or used twice`)
    usedSections.add(section)
    const prefix = sections.length > 1 ? `${id}-${section}` : id
    const numbered = blocks.some((block) => block.number !== undefined)
    let count = 0
    let proseCount = 0
    let speaker: Row | undefined
    const verses: Verse[] = []

    const draft = (row: Row) => {
      const { line, odd } = draftLine(row.text, lexicon)
      oddJoins.push(...odd.map((pair) => `line ${row.at}: ${pair}`))
      counts.words += line.words.length
      counts.copied += line.words.filter((word) => word.confidence === 'medium').length
      return line
    }
    const add = (verse: Omit<Verse, 'section' | 'review'>, at: number) => {
      if (usedIds.has(verse.id)) throw new Error(`line ${at}: verse ${verse.number} appears twice in "${title}"`)
      usedIds.add(verse.id)
      verses.push({ ...verse, section, review: { breaks: 'unreviewed', audio: 'unreviewed' } })
    }

    for (const block of blocks) {
      const rows = [...block.rows]
      if (block.prose) {
        for (const row of rows) add({ id: `${prefix}-p${++proseCount}`, metre: 'prose', lines: [draft(row)] }, row.at)
        counts.prose += rows.length
        continue
      }
      if (isSpeaker(rows[0]!.text)) speaker = rows.shift()
      const first = rows[0]
      if (!first) continue

      count = block.number ?? count + 1
      // In a numbered section, a verse without a number is printed without one too.
      const number = numbered ? block.number : count
      const verseId = number === undefined ? `${prefix}-x${verses.length + 1}` : `${prefix}-${number}`
      const found = identifyMetre(rows.map((row) => row.text))
      const metre = block.fields.metre?.toLowerCase() ?? found?.id ?? 'unknown'
      if (metre !== 'prose' && metre !== 'unknown' && !METRES[metre] && !TIMED_METRES.has(metre)) throw new Error(`line ${first.at}: "${metre}" is not a metre in app/lib/metre.ts`)
      const wrong = rows.filter((row) => metre === 'unknown' || !fitsMetre(countSyllables(row.text), metre))
      const reason = block.fields['metre note']
      add({
        id: verseId,
        ...(number === undefined ? {} : { number }),
        metre,
        ...(reason && wrong.length ? { metreNote: reason } : {}),
        ...(speaker ? { speaker: draft(speaker) } : {}),
        ...(block.fields.meaning ? { meaning: block.fields.meaning, meaningSource: header.source! } : {}),
        lines: rows.map(draft),
      }, first.at)
      speaker = undefined
      counts.verses++

      const issues = metre === found?.id ? found.issues.map(({ line, message }) => message.replace(/line \d+/, `line ${rows[line]!.at}`)) : []
      metreRows.push(`| ${verseId} | ${metre === found?.id ? found.name : metre} | ${issues.join('<br>') || (metre === 'unknown' ? 'not recognised' : 'fits')} |`)
      if (!wrong.length || reason) continue
      mustFix.push(metre === 'unknown'
        ? `${verseId} (line ${first.at}): the metre was not recognised. Check that each line of the file is a half or a quarter of the verse. If the text is right, add "metre: <name>" or "metre: prose" under the verse.`
        : `${verseId}: ${wrong.map((row) => `line ${row.at} has ${countSyllables(row.text)} syllables`).join(', ')}, where ${metre} needs ${METRES[metre]! * 2} for a half verse. Correct it, or if the text really reads so, add "metre note: <reason>" under the verse.`)
    }
    if (speaker) throw new Error(`line ${speaker.at}: no verse follows "${speaker.text}"`)
    const file = `${String((s + 1) * 10).padStart(String(sections.length * 10).length, '0')}-${section}.json`
    return { file, part: { section, title, verses } }
  })

  const list = (title: string, items: string[]) => (items.length ? [`### ${title}`, '', ...items.map((item) => `- ${item}`), ''] : [])
  const report = [
    `## Draft of ${info.title}`,
    '',
    `Read as ${scheme}. Verses: ${counts.verses}. Prose lines: ${counts.prose}. Words: ${counts.words}. Everything is marked unreviewed.`,
    '',
    ...list('Must be fixed before this can merge', mustFix),
    ...list('Letters to check', warnings),
    ...list('Words that do not join by the usual rules, so perhaps typing slips', oddJoins),
    '### Still to do by hand',
    '',
    `- The program has not divided ${counts.words - counts.copied} words by meaning. They show as uncertain in the app.`,
    ...(counts.copied ? [`- It copied the division of ${counts.copied} words from other texts. They need a check in their new place.`] : []),
    '- The breaks in "easy to say" follow syllables and known words. Long words need a check.',
    '',
    '<details><summary>Metre of each verse</summary>',
    '',
    '| Verse | Metre | To check |',
    '|---|---|---|',
    ...metreRows,
    '',
    '</details>',
    '',
  ].join('\n')
  return { info, parts, report }
}
