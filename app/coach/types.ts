/** What the listening model returns: one row of scores per moment of sound, straight from the model. */
export interface ModelOutput {
  data: Float32Array
  frames: number
  classes: number
}

export type Verdict = 'good' | 'practise' | 'unclear'

export interface SyllableResult {
  /** The expected syllable, in roman letters. */
  text: string
  verdict: Verdict
  /** What the plain reading heard in its place, in roman letters. Empty if nothing was heard. */
  heard: string
  /** How much better the expected syllable explains the sound than its closest rival, in nats. */
  margin: number
}

export interface LineResult {
  /** "no-match" means the recording could not be lined up with the text, so every syllable is unclear. */
  status: 'scored' | 'no-match'
  syllables: SyllableResult[]
  /** Syllables that were heard but not expected. `after` is the syllable they follow, or -1 at the start. */
  extras: { after: number; heard: string }[]
  /** The recording as text, from the most cautious reading to the most eager. */
  readings: { name: string; text: string }[]
}
