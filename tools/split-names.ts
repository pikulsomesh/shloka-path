import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import type { Commentary, Name } from '../content/types'

/**
 * Lets the app load names.data.json in two parts, because the commentary is three quarters of it and
 * is only needed once somebody opens a name:
 *   names.data.json?short        every name, without its commentary
 *   names.data.json?commentary   only the commentary, in the same order
 */
export function splitNames(): Plugin {
  return {
    name: 'split-names',
    enforce: 'pre',
    load(id) {
      const [file, part] = id.split('?')
      if (!file!.endsWith('names.data.json') || (part !== 'short' && part !== 'commentary')) return
      this.addWatchFile(file!)
      const names = JSON.parse(readFileSync(file!, 'utf8')) as (Name & Commentary)[]
      const list = names.map(({ commentary, vyakhya, ...short }) => (part === 'short' ? short : { commentary, vyakhya }))
      // Browsers read JSON text much faster than the same data written as code.
      return { code: `export default JSON.parse(${JSON.stringify(JSON.stringify(list))})`, moduleType: 'js', map: null }
    },
  }
}
