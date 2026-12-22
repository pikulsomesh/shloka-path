import type { Source } from '../ekadashi-day/customs'

export interface Claim {
  text: string
  /** Where the reader can check it: a verse in this app ("#/read/...") or a page elsewhere. Never empty. */
  from: Source[]
}

export interface Part {
  title: string
  claims: Claim[]
}

/** content/about/<text id>.json */
export interface About {
  review: 'unreviewed' | 'approved'
  /** What the text says about itself. */
  text: Part[]
  /** What later tradition and scholars add. */
  later: Part[]
}

const files = import.meta.glob<About>('../../content/about/*.json', { import: 'default' })
const fileOf = (textId: string) => files[`../../content/about/${textId}.json`]

export const hasAbout = (textId: string): boolean => fileOf(textId) !== undefined

/** Loaded when the page opens, because most readers never need it. */
export const loadAbout = (textId: string): Promise<About> | undefined => fileOf(textId)?.()
