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

/** A title in the letters of the text, or nothing where it holds English words, such as "chapters 12 and 15". */
export function titleInScript(title: string): string | undefined {
  if (settings.script === 'roman' || !/^[\p{L}\p{M} -]+$/u.test(title) || /\b(and|the|from|for|of|to|with|verses?|names?|opening|closing|chapters?|prayers?)\b/i.test(title)) return
  const own = showIn(settings.script, title.toLowerCase().normalize('NFC').replaceAll('-', ''))
  return /\p{Script=Latin}/u.test(own) ? undefined : own
}

/** A name the file can have on any computer. */
export const fileName = ({ title }: Pick<Copy, 'title'>, script: Script, ending: string): string =>
  `${title} (${scripts[script].name})`.replace(/[\\/:*?"<>|]+/g, ' ').replace(/ +/g, ' ').trim() + `.${ending}`
