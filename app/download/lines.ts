/** Writes a line of Sanskrit for a file, with the same breaks and marks as on the screen. */
import type { Line } from '../../content/types'
import { scripts, type Script } from '../lib/scripts'
import { settings, showIn } from '../lib/settings.svelte'
import { markLine, soundsBefore } from '../reader/marks'
import type { Block, Copy } from './copy'

/** "sa-Orya" and the like. */
export const langOf = (script: Script): string => scripts[script].lang

export function sanskritLine(line: Line, view: 'easy' | 'printed', metre: string, end: string): Block {
  const { script } = settings
  const marked = settings.marks === 'on'
  const all = markLine(line, view, metre, script)
  const quarters = all.map((pieces, q) =>
    pieces.map((piece, p) =>
      piece.runs.map(({ roman, gap, long, changed }, r) =>
        gap ? { text: '-', gap } : { text: showIn(script, roman, soundsBefore(all, q, p, r)), ...(marked && long && { long }), ...(marked && changed && { changed }) },
      ),
    ),
  )
  return { kind: 'line', lang: langOf(script), quarters, ...(end && { end }) }
}

/** A name the file can have on any computer. */
export const fileName = ({ title }: Pick<Copy, 'title'>, script: Script, ending: string): string =>
  `${title} (${scripts[script].name})`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/ +/g, ' ').trim() + `.${ending}`
