import MagicString from 'magic-string'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { markWords } from './markup.ts'

const labels = fileURLToPath(new URL('../../app/lib/labels.ts', import.meta.url))

/** Pages that stay in English: the page where breaks and audio are checked, and the hidden speech trial. Readers see MeaningLabel in Read. */
export const inEnglish = (file: string): boolean => /(^|\/)app\/(coach|review)\/(?!MeaningLabel)/.test(file)

/** Has the English in every screen looked up in the reader's language. markup.ts explains how. */
export function lookUpLabels(): Plugin {
  return {
    name: 'labels',
    enforce: 'pre',
    transform(code, id) {
      if (!/\/app\/.*\.svelte$/.test(id) || inEnglish(id)) return
      const { edits, script } = markWords(code, id)
      if (edits.length === 0) return
      const changed = new MagicString(code)
      for (const { start, end, text } of edits) changed.overwrite(start, end, text)
      // The long names cannot clash with a component's own.
      const load = `import { t as t__, part as part__ } from ${JSON.stringify(labels)};`
      if (script === undefined) changed.prepend(`<script lang="ts">${load}</script>`)
      else changed.appendLeft(script, load)
      return { code: changed.toString(), map: changed.generateMap({ source: id, hires: 'boundary' }) }
    },
  }
}
