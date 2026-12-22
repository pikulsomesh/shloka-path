export type Confidence = 'high' | 'medium' | 'low'
export type Review = 'unreviewed' | 'approved'

/** The shelf a text stands on. Their names are in app/lib/shelves.svelte.ts. */
export type Kind = 'names' | 'scripture' | 'venkatesha' | 'hymns' | 'prayers'

/** The language a text is written in. Another one also needs its name in app/lib/text-language.ts. */
export type TextLanguage = 'sa' | 'or' | 'awa'

/** content/texts/<id>/text.json */
export interface TextInfo {
  id: string
  title: string
  /** Place in the list of texts, lowest first. */
  order: number
  kind: Kind
  language: TextLanguage
  source: string
  licence: string
  /** True for a text whose divided words and meanings are fetched just after the app opens, so that it opens quickly. */
  wordsLate?: true
}

/** What the texts with wordsLate open without, by verse. The lines begin with the speaker, if the verse has one. */
export type LateWords = Record<string, Pick<Verse, 'meaning' | 'meaningSource'> & { lines: Pick<Line, 'words' | 'variants'>[] }>

/**
 * Every other .json file in content/texts/<id>/, except names.data.json. Files are read in order of file name, so a
 * long section can be spread over several files, such as 20-names-001-010.json and 20-names-011-042.json.
 */
export interface Part {
  section: string
  title: string
  verses: Verse[]
}

export interface Verse {
  /** Unique in the whole app, such as "vsn-names-7". It is the address of the verse, so it must never change. */
  id: string
  section: string
  /** The printed verse number. Missing for prose and unnumbered verses. */
  number?: number
  /** The song it is a stanza of, in a text where songs stand between other verses. */
  song?: number
  /** A key of METRES in app/lib/metre.ts, "prose", or "names" for a list with one name on each line, which is practised like a verse. */
  metre: string
  /** Why a line does not have the usual number of syllables. Required when one does not. */
  metreNote?: string
  /** Who speaks, when it is printed above the verse, such as "arjuna uvāca". */
  speaker?: Line
  /** What the whole verse means, for verses that are not lists of names. */
  meaning?: string
  meaningSource?: string
  commentary?: string
  lines: Line[]
  review: { breaks: Review; audio: Review }
}

export interface Line {
  /** Roman, with plain e and o, single spaces, no daṇḍa and no verse number. Devanagari is made from it. */
  printed: string
  /** The printed line with hyphens added, and nothing else changed. */
  easy: string
  words: Word[]
  /** Other wordings of this line. Required when "printed" differs from the open data. */
  variants?: { source: string; reading: string; note?: string }[]
}

export interface Word {
  /** Number of the name, 1 to 1000. Missing for words that are not names. */
  name?: number
  /** The word on its own, before it meets its neighbours. */
  form: string
  /** Its parts, which join back into the form by regular sound changes. */
  parts: string[]
  /** Which printed words of the line it appears in, counted from 0. */
  at: number[]
  /** Sound changes between the parts. */
  inside?: string[]
  /** Sound change where it meets the word before it. */
  join?: string
  /** True when the printed line keeps it apart from the word before it, against the usual sound change. Needs a note. */
  apart?: true
  /** A short meaning, for words that are not names. */
  meaning?: string
  confidence: Confidence
  note?: string
  /** Other ways of dividing or explaining it that a source gives. */
  alternatives?: string[]
}

export interface Name {
  n: number
  verse: number
  devanagari: string
  /** The form as we print it, standing alone. */
  roman: string
  meaning: string
  /** Missing when the meaning is Sastry's own heading. "editorial" is ours. */
  meaningSource?: string
  /** The open data's form and its meaning, where the verse we print has another reading. */
  other?: { roman: string; meaning: string; meaningSource?: string }
}

/** Kept with the name in names.data.json. The app loads it separately, see tools/split-names.ts. */
export interface Commentary {
  /** Śaṅkara's commentary. Where there is another reading, it usually explains the open data's. */
  commentary?: string
  /** The Vyākhyā that Sastry prints after it, mostly from Parāśara Bhaṭṭar. */
  vyakhya?: string
}

/**
 * content/meanings/en/<text id>.json. It adds to the meanings above: whatever is already in a verse
 * or a name stays there. It is loaded when somebody asks for it, so it does not slow the first visit.
 */
export interface Meanings {
  /** By verse id. */
  verses: Record<string, Meaning>
  /** By the number of the name. */
  names?: Record<string, Meaning>
}

export interface Meaning {
  meaning?: string
  explanation?: string
  /** What is uncertain or disputed about this reading. */
  uncertain?: string
}

/** content/meanings/<language>/<text id>.json for languages other than English. Written by tools/translations.ts. */
export interface Translations {
  verses: Record<string, Translation>
  /** By the number of the name. "65-other" is the other reading of name 65. */
  names: Record<string, Translation>
  /** By form and English meaning, such as "ca | and". */
  words: Record<string, string>
}

export interface Translation extends Meaning {
  /** Of content/simple/<text id>.json. */
  simple?: string
  /** The fingerprint of the English that each field was translated from. */
  of: { [K in keyof Meaning | 'simple']?: string }
}
