import type { Language } from '../meanings/languages'
import { language, t } from '../lib/labels'
import { type Script, toScript } from '../lib/scripts'
import { sentencesOf, withoutLastNumber, withoutNumbers } from './notes'

/** The letters that a Sanskrit name is written in while the menus are in a language. */
const LETTERS: Partial<Record<Language, Exclude<Script, 'roman'>>> = { hi: 'devanagari', or: 'odia' }

const sayNumbers = (numbers: string): string =>
  numbers.split(/, | and (?:from )?/).map((each) => (each.includes(' to ') ? t('{1} to {2}', ...each.split(' to ')) : each)).join(', ')

/** Sentences about a book, such as its edition, in the language of the menus. */
export const sayAbout = (text: string): string => sentencesOf(text).map((sentence) => t(sentence)).join(' ')

/** A note on a chapter or a part of a book. Many differ only in their numbers. */
export const sayNote = (text: string): string =>
  language() === 'en' ? text : sentencesOf(text).map((sentence) => {
    const { label, numbers } = withoutNumbers(sentence)
    return t(label, ...numbers.map(sayNumbers))
  }).join(' ')

/** The name of a book, part or chapter. A Sanskrit name that nobody has translated is written in the reader's letters. */
export function sayName(name: string): string {
  if (language() === 'en') return name
  const whole = t(name)
  if (whole !== name) return whole
  const numbered = withoutLastNumber(name)
  if (numbered) {
    const said = t(numbered.label, sayNumbers(numbered.numbers))
    return said === name || said === numbered.label ? name : said
  }
  const letters = LETTERS[language() as Language]
  return letters ? toScript(name.toLowerCase(), letters) : name
}
