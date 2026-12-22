import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import type { Outline } from '../app/lib/chapters'
import type { Part } from '../content/types'

export const outlineOf = ({ section, title, verses }: Part): Outline => ({
  section,
  title,
  verses: verses.map(({ id, number, song, metre, metreNote, review, speaker, lines }) =>
    ({ id, number, song, metre, metreNote, review, ...(speaker && { speaker: true as const }), lines: lines.length, ...(!number && { opening: lines[0]?.printed }) })),
})

/** Lets the app load a file of a text with ?outline: which verses it has, without their words. See app/lib/chapters.ts. */
export function outlines(): Plugin {
  return {
    name: 'outlines',
    enforce: 'pre',
    load(id) {
      const [file, part] = id.split('?')
      if (part !== 'outline') return
      this.addWatchFile(file!)
      const outline = outlineOf(JSON.parse(readFileSync(file!, 'utf8')) as Part)
      return { code: `export default JSON.parse(${JSON.stringify(JSON.stringify(outline))})`, moduleType: 'js', map: null }
    },
  }
}
