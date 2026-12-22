// Reads one chapter of a long book. The format is described in content/books/README.md.

export interface BookVerse {
  /** The printed number, such as "12" or "12-13". Missing for lines without one. */
  number?: string
  /** Who speaks, when it is printed above the verse. */
  speaker?: string
  prose?: true
  lines: string[]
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
        else if (row.startsWith('> ')) {
          verse.prose = true
          verse.lines.push(row.slice(2))
        } else if (row) verse.lines.push(row)
      }
      if (!verse.lines.length && !verse.speaker) throw new Error(`Block ${b + 1} has no text`)
      return verse
    })
}
