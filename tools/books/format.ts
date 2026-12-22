// Reads one chapter of a long book. The format is described in content/books/README.md.

export interface BookVerse {
  /** The printed number, such as "12" or "12-13". Missing for lines without one. */
  number?: string
  /** Who speaks, when it is printed above the verse. */
  speaker?: string
  prose?: true
  /** What kind of verse it is, where the book names it, such as "doha", or what begins here, such as "Song 2". */
  kind?: string
  /** The language of this block, where it is not the book's own. A block in Sanskrit is always in the app's Roman spelling. */
  language?: string
  /** What the verse means, in English. Always shown as unreviewed. */
  meaning?: string
  lines: string[]
  /** Word breaks for the lines that have them, by the line's place from 0. Always shown as unreviewed. */
  breaks?: Record<number, LineBreaks>
}

export interface LineBreaks {
  /** The line with hyphens added, for reading aloud. */
  easy: string
  /** Every word by itself, with + between the parts of a compound. */
  words: string
}

export function readChapter(source: string): BookVerse[] {
  return source
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((block, b) => {
      const verse: BookVerse = { lines: [] }
      for (const row of block.split('\n').map((row) => row.trim())) {
        if (/^\d+[a-z]?(-\d+[a-z]?)?$/.test(row)) verse.number = row
        else if (row.startsWith('@ ')) verse.speaker = row.slice(2)
        else if (row.startsWith('+ ')) {
          const [easy, words] = row.slice(2).split(' | ')
          const at = verse.lines.length - 1
          if (!words || easy!.replaceAll('-', '') !== verse.lines[at]) throw new Error(`These breaks do not fit the line above them: ${row}`)
          verse.breaks = { ...verse.breaks, [at]: { easy: easy!, words } }
        } else if (row.startsWith('= ')) verse.meaning = row.slice(2)
        else if (row.startsWith('~ ')) {
          const [, kind, language] = row.slice(2).match(/^(.*?)(?: (sa|or|awa))?$/)!
          verse.kind = kind!
          if (language) verse.language = language
        } else if (row.startsWith('> ')) {
          verse.prose = true
          verse.lines.push(row.slice(2))
        } else if (row) verse.lines.push(row)
      }
      if (!verse.lines.length && !verse.speaker) throw new Error(`Block ${b + 1} has no text`)
      return verse
    })
}
