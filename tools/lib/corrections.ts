import sastry from '../../content/corrections/sastry.json' with { type: 'json' }

export type Source = 'shankara' | 'vyakhya' | 'stotram' | 'meaning'

export interface Correction {
  source: Source
  /** The name number, or the verse key for "stotram", such as "13.135.2". */
  id: string
  /** Copied from the untouched source. Empty when the source has no text under this id. */
  from: string
  to: string
  kind: 'scan' | 'accent' | 'mark' | 'stray' | 'moved'
  reason: string
}

export const corrections = sastry.corrections as Correction[]

/** Ids that have corrections. Some have no text in the source, so an import must visit these too. */
export function correctedIds(source: Source, list = corrections): string[] {
  return [...new Set(list.filter((c) => c.source === source).map((c) => c.id))]
}

/**
 * Corrects one entry of the untouched source text. Throws if a correction does not fit the text
 * exactly once, so a changed source can never be corrected in the wrong place.
 */
export function applyCorrections(source: Source, id: string, text = '', list = corrections): string {
  const edits = list
    .filter((c) => c.source === source && c.id === id)
    .map((c) => {
      const start = text.indexOf(c.from)
      const fits = c.from === '' ? text === '' : start >= 0 && text.indexOf(c.from, start + 1) < 0
      if (!fits) throw new Error(`${source} ${id}: "${c.from}" is not in the text exactly once`)
      return { start, end: start + c.from.length, to: c.to }
    })
    .sort((a, b) => a.start - b.start)

  if (edits.length === 0) return text

  let result = ''
  let done = 0
  for (const edit of edits) {
    if (edit.start < done) throw new Error(`${source} ${id}: two corrections overlap`)
    result += text.slice(done, edit.start) + edit.to
    done = edit.end
  }
  return (result + text.slice(done)).replace(/ {2,}/g, ' ').trim()
}
