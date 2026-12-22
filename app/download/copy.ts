/** What goes into a downloaded file, before it is laid out. pdf.ts and epub.ts both read it. */

/** Part of a word. */
export interface Piece {
  text: string
  /** A hyphen that was added to make the word easier to say. A row may end after it. */
  gap?: boolean
  /** The reading marks: a long vowel, and a sound that changed because two words meet. */
  long?: boolean
  changed?: boolean
}
export type Word = Piece[]

export type Block =
  /** A line of the text. Each group of words is a quarter of the verse, which stays on one row where it fits. */
  | { kind: 'line'; lang: string; quarters: Word[][]; end?: string }
  | { kind: 'number' | 'speaker' | 'second' | 'prose' | 'meaning' | 'note'; lang: string; text: string }
  /** One word and what it means. */
  | { kind: 'word'; lang: string; number?: string; word: string; meaning: string; meaningLang: string }

/** A verse, kept on one page where it fits. */
export type Verse = Block[]

export interface Chapter {
  title: string
  /** What the chapter belongs to in a long book, such as "Sṛṣṭi-khaṇḍa". */
  group?: string
  /** Long books are fetched one chapter at a time. */
  load: () => Promise<Verse[]>
}

export interface Copy {
  title: string
  /** The title in the letters of the text, where it is not in Roman letters already. */
  titleInScript?: string | undefined
  /** The name of the language, where it is not Sanskrit, such as "Odia". */
  language?: string | undefined
  /** The language and script of the text, such as "sa-Orya". */
  lang: string
  /** The language of the notes and headings. */
  notesLang: string
  /** At the start: what no person has checked, and how to read the marks. */
  notes: string[]
  chapters: Chapter[]
  /** At the end: sources, licences and what is missing. */
  credits: string[]
  /** Printed at the foot of every page. Empty when a person has approved everything in the file. */
  unreviewed: string
}

export interface Work {
  /** From 0 to 1. */
  progress?: (part: number) => void
  signal?: AbortSignal
}

/** Plain text of a block, to find out which letters a file needs. */
export const lettersOf = (block: Block): string =>
  block.kind === 'line'
    ? block.quarters.flat(2).map(({ text }) => text).join('') + (block.end ?? '')
    : block.kind === 'word'
      ? `${block.word}${block.meaning}`
      : block.text

/** Lets the screen answer in the middle of long work, and stops when the reader has cancelled. */
export function breather(signal?: AbortSignal): () => Promise<void> {
  let last = performance.now()
  return async () => {
    signal?.throwIfAborted()
    if (performance.now() - last < 12) return
    // Browsers slow a timer down when the page is hidden, but not a message.
    await new Promise<void>((resolve) => {
      const { port1, port2 } = new MessageChannel()
      port1.onmessage = () => {
        port1.close()
        resolve()
      }
      port2.postMessage(0)
    })
    signal?.throwIfAborted()
    last = performance.now()
  }
}

const through = async (data: Uint8Array<ArrayBuffer>, change: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> =>
  new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(change)).arrayBuffer())

export const squeeze = (data: Uint8Array<ArrayBuffer>, format: CompressionFormat) => through(data, new CompressionStream(format))
export const unsqueeze = (data: Uint8Array<ArrayBuffer>, format: CompressionFormat) => through(data, new DecompressionStream(format))
