import { showIn } from '../lib/settings.svelte'
import type { Script } from '../lib/scripts'
import { writeAwadhi } from '../lib/awadhi'

/** Converters for languages other than Sanskrit: from the letters of the book's files to a script the reader chose. */
type Converter = (line: string, script: Script) => string
const converters: Record<string, Converter> = { awa: writeAwadhi }

/** Lets a language bring its own rules, such as Odia from app/lib/odia.ts. Without one, its lines stay as written. */
export function addLanguage(language: string, convert: Converter): void {
  converters[language] = convert
}

/** One line of a long book in a chosen script. The language is the verse's own, or else the book's. */
export const writeLine = (line: string, language: string, script: Script): string =>
  language === 'sa' ? showIn(script, line) : (converters[language]?.(line, script) ?? line)
