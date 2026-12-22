import type { Line, Word } from '../../content/types'

export interface WordClip {
  id: string
  /** The printed word that is chanted. */
  text: string
  src: string
  sha256: string
  screen: { result: 'pass' | 'mismatch' | 'unscreened' }
}

// The list is absent until the first words have been made.
const lists = import.meta.glob<WordClip[]>('../../content/audio/words.json', { eager: true, import: 'words' })

/** The recordings of the printed words that these words belong to. One that failed its check is left out. */
export function wordClips(line: Line, words: Word[], clips: WordClip[] = Object.values(lists).flat()): WordClip[] {
  const printed = line.printed.split(' ')
  const texts = new Set(words.flatMap((word) => word.at).map((at) => printed[at]))
  return clips.filter((clip) => texts.has(clip.text) && clip.screen.result !== 'mismatch')
}

export const clipAddress = (clip: WordClip) => `${import.meta.env.BASE_URL}${clip.src}?v=${clip.sha256.slice(0, 8)}`
