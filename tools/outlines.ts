import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Plugin } from 'vite'
import type { Outline } from '../app/lib/chapters'
import type { Part } from '../content/types'
import { listedNames, type ListedNames } from './list-names.ts'

export const outlineOf = ({ section, title, verses }: Part): Outline => ({
  section,
  title,
  verses: verses.map(({ id, number, song, metre, metreNote, review, speaker, lines }) =>
    ({ id, number, song, metre, metreNote, review, ...(speaker && { speaker: true as const }), lines: lines.length, ...(!number && { opening: lines[0]?.printed }) })),
})

/**
 * Lets the app load a file of a text with ?outline: which verses it has, without their words. And text.json?parts: every
 * file of the text by its name, except the chapters, which are fetched one at a time. See app/lib/chapters.ts.
 * With ?listed it gives the names in a list of 108, for the name of the day.
 */
export function outlines(): Plugin {
  return {
    name: 'outlines',
    enforce: 'pre',
    load(id) {
      const [file, query] = id.split('?')
      const part = (path: string): Part => {
        this.addWatchFile(path)
        return JSON.parse(readFileSync(path, 'utf8')) as Part
      }
      let found: Outline | Record<string, Part> | ListedNames
      if (query === 'outline') found = outlineOf(part(file!))
      else if (query === 'listed') found = listedNames(part(file!))
      else if (query === 'parts') {
        const folder = dirname(file!)
        const names = readdirSync(folder).filter((name) => /^\d.*(?<!-chapter)\.json$/.test(name))
        found = Object.fromEntries(names.map((name) => [name, part(join(folder, name))]))
      } else return
      return { code: `export default JSON.parse(${JSON.stringify(JSON.stringify(found))})`, moduleType: 'js', map: null }
    },
  }
}
