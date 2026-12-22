import { globSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'
import type { LateWords, Part, TextInfo } from '../content/types'

const read = <T>(file: string): T => JSON.parse(readFileSync(file, 'utf8')) as T
// Browsers read JSON text much faster than the same data written as code.
const asModule = (value: unknown) => ({ code: `export default JSON.parse(${JSON.stringify(JSON.stringify(value))})`, moduleType: 'js' as const, map: null })

/** What the app needs to open: a part without the divided words and the meanings. */
export const withoutWords = (part: Part) => ({
  ...part,
  verses: part.verses.map((verse) => ({
    ...verse,
    meaning: undefined,
    meaningSource: undefined,
    ...(verse.speaker && { speaker: { ...verse.speaker, words: undefined, variants: undefined } }),
    lines: verse.lines.map((line) => ({ ...line, words: undefined, variants: undefined })),
  })),
})

/** The rest, by verse. The speaker, if there is one, comes before the lines. */
export const onlyWords = (parts: Part[]): LateWords =>
  Object.fromEntries(
    parts.flatMap(({ verses }) =>
      verses.map(({ id, meaning, meaningSource, speaker, lines }) => [
        id,
        { meaning, meaningSource, lines: [...(speaker ? [speaker] : []), ...lines].map(({ words, variants }) => ({ words, variants })) },
      ]),
    ),
  )

/**
 * The words and meanings of a text with "wordsLate" in its text.json are most of its size, so the app opens without them
 * and app/lib/late-words.ts fetches them straight afterwards:
 *   <part>.json?opening   a part of any text, without its words if they come late
 *   virtual:late-words    the words of all those texts
 * The unit tests get every word at once.
 */
export function lateWords(everythingAtOnce = Boolean(process.env.VITEST)): Plugin {
  const isLate = (folder: string) => !everythingAtOnce && read<TextInfo>(join(folder, 'text.json')).wordsLate === true
  return {
    name: 'late-words',
    enforce: 'pre',
    resolveId: (id) => (id === 'virtual:late-words' ? `\0${id}` : undefined),
    load(id) {
      if (id === '\0virtual:late-words') {
        const files = globSync('content/texts/*/text.json').filter((file) => isLate(dirname(file)))
          .flatMap((file) => globSync(join(dirname(file), '*.json'))).filter((file) => !/(text|\.data)\.json$/.test(file))
        for (const file of files) this.addWatchFile(file)
        return asModule(onlyWords(files.map((file) => read<Part>(file))))
      }
      const [file, query] = id.split('?')
      if (query !== 'opening') return
      this.addWatchFile(file!)
      const part = read<Part>(file!)
      return asModule(isLate(dirname(file!)) ? withoutWords(part) : part)
    },
  }
}
