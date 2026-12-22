// Turns a page of Sanskrit Wikisource into a chapter of a long book.
import { countSyllables, toDevanagari, toRoman } from '../../app/lib/sanskrit.ts'
import type { BookVerse } from './format.ts'

export interface Converted {
  verses: BookVerse[]
  /** The closing line, such as "iti śrīpādme mahāpurāṇe ...", when there is one. */
  colophon?: string
  problems: string[]
}

const DIGITS = '०१२३४५६७८९'
const digits = (text: string) => text.replace(/[०-९]/g, (digit) => String(DIGITS.indexOf(digit)))

/** Takes the text out of the wiki's own signs. */
export function plainText(wiki: string): string {
  let text = wiki.replace(/<!--[\s\S]*?-->/g, '').replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, '')
  // Templates can hold others, so the innermost go first.
  for (let before = ''; before !== text; ) text = (before = text).replace(/\{\{[^{}]*\}\}/g, '')
  return text
    .replace(/\{\|[\s\S]*?\|\}/g, '')
    .replace(/\[\[(?:वर्गः|category|file|image|चित्रम्|सञ्चिका):[^\]]*\]\]/giu, '')
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/\[https?:\S+ ?([^\]]*)\]/g, '$1')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/'{2,}/g, '')
    .replace(/^[:*#;]+/gm, '')
}

/** The app's Roman spelling of a printed line, with the printer's habits made regular. They change no sound. */
export function romanLine(devanagari: string): { roman: string; unknown: string[] } {
  const spelled = devanagari
    .normalize('NFC')
    .replace(/[\u200b-\u200f\ufeff\u00ad]/g, '')
    .replace(/ॐ/g, 'ओं')
    .replace(/ळ/g, 'ल')
    .replace(/[-–—_=]+/g, ' ')
    .replace(/[“”"‘'`,;.!?।॥|/*()[\]{}<>:०-९\d…॰]/g, ' ')
  let roman = toRoman(spelled)
    .replace(/ṃ(?=[kg])/g, 'ṅ')
    .replace(/ṃ(?=[cj])/g, 'ñ')
    .replace(/ṃ(?=[ṭḍ])/g, 'ṇ')
    .replace(/ṃ(?=[td])/g, 'n')
    .replace(/ṃ(?=[pb])/g, 'm')
    .replace(/(^|[^v])(a|i|ī|ū|u)rtt/g, '$1$2rt')
    .replace(/(^|\s)’/g, '$1’')
    .replace(/\s+/g, ' ')
    .trim()
  const unknown = [...new Set(roman.match(/[^aāiīuūṛṝḷeokgṅcjñṭḍṇtdnpbmyrlvśṣshṃḥ’ \u0310]/g) ?? [])]
  for (const sign of unknown) roman = roman.replaceAll(sign, '')
  return { roman: roman.replace(/\s+/g, ' ').trim(), unknown }
}

/** The closing words of a chapter, which name the book. They are prose, and nothing follows them. */
const COLOPHON = /^(oṃ )?(tatsaditi|iti) (śrī|pādme|padma).*(purāṇ|khaṇḍ|saṃhit|skandh)/
const SPEAKER = /(^|\s)\S*([uo]vāca|ūcuḥ|ūcatuḥ|ūcuśca)$/

export function convertPage(wiki: string): Converted {
  const problems: string[] = []
  const verses: BookVerse[] = []
  let colophon: string | undefined
  let open: BookVerse = { lines: [] }
  const close = () => {
    if (open.lines.length || open.speaker) verses.push(open)
    open = { lines: [] }
  }
  for (const [r, row] of plainText(wiki).split('\n').entries()) {
    if (!/[ऄ-ह]/.test(row)) continue
    // A row can hold several half verses, each closed by a bar and the last one by its number as well.
    for (const [, body, close1, number, bar] of digits(row).matchAll(/([^।॥|\d]+)([।॥|\s]*)(\d+)?\s*([।॥|]*)/g)) {
      const { roman, unknown } = romanLine(body!)
      if (unknown.length) problems.push(`row ${r + 1}: could not read ${unknown.join(' ')}`)
      if (roman) {
        if (toRoman(toDevanagari(roman)) !== roman) problems.push(`row ${r + 1}: does not survive a change of script: ${roman}`)
        if (colophon === undefined && COLOPHON.test(roman)) {
          close()
          open.prose = true
          colophon = ''
        }
        if (colophon !== undefined) colophon = `${colophon} ${roman}`.trim()
        if (SPEAKER.test(roman) && countSyllables(roman) <= 13) {
          if (open.lines.length) close()
          open.speaker = open.speaker ? `${open.speaker} ${roman}` : roman
          continue
        }
        open.lines.push(roman)
      }
      if (open.prose) continue // The number in a closing line is the chapter's.
      if (number && open.lines.length) {
        open.number = number
        close()
      } else if (/॥|\|\|/.test(`${close1}${bar}`) && open.lines.length) close()
    }
  }
  close()
  return { verses, ...(colophon ? { colophon } : {}), problems }
}

export const chapterText = (verses: BookVerse[]): string =>
  verses
    .map(({ number, speaker, prose, lines, meaning }) => [...(number ? [number] : []), ...(speaker ? [`@ ${speaker}`] : []), ...lines.map((line) => (prose ? `> ${line}` : line)), ...(meaning ? [`= ${meaning}`] : [])].join('\n'))
    .join('\n\n') + '\n'
