export type Confidence = 'high' | 'medium' | 'low'
export type Review = 'unreviewed' | 'approved'

export interface Word {
  /** Number of the name, 1 to 1000. Missing for small words such as "ca" that are not names. */
  name?: number
  /** The word on its own, before it meets its neighbours. */
  form: string
  parts: string[]
  /** Which printed words of the line it appears in, counted from 0. */
  at: number[]
  /** Sound changes between the parts. */
  inside?: string[]
  /** Sound change where it meets the word before it. */
  join?: string
  confidence: Confidence
  note?: string
  /** Other ways of dividing it that a source gives. */
  alternatives?: string[]
}

export interface Line {
  printed: string
  devanagari: string
  easy: string
  words: Word[]
}

export interface Verse {
  id: string
  section: string
  number: number
  metre: string
  lines: Line[]
  review: { breaks: Review; audio: Review }
}

export interface Name {
  n: number
  verse: number
  devanagari: string
  roman: string
  meaning: string
  meaningSource?: string
  commentary?: string
}
