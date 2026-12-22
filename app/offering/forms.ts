import type { SettingValue } from '../progress/format'

/** content/offering/<text>.json */
export interface OfferingFile {
  text: string
  /** Changed to "approved" only when a person has read the forms. */
  review: 'unreviewed' | 'approved'
  names: Form[]
}

/** One of the names as it is said in an offering: "to Viṣṇu", viṣṇave. */
export interface Form {
  n: number
  roman: string
  /** What is uncertain about it. */
  note?: string
}

export const LAST = 1000

let file: Promise<OfferingFile> | undefined

/** The forms, which are loaded the first time that somebody needs them. */
export async function loadForms(): Promise<OfferingFile> {
  file ??= import('../../content/offering/vsn.json').then((loaded) => loaded.default as OfferingFile)
  try {
    return await file
  } catch (error) {
    file = undefined // So that the next visit tries again.
    throw error
  }
}

/** The whole line. The one plural, sadbhyaḥ, changes before the n of namaḥ. */
export const offeringLine = (roman: string): string => `oṃ ${roman.replace(/aḥ$/, 'o')} namaḥ`

/** Where somebody is: the name to say now, and the name they began at. */
export interface Place {
  from: number
  now: number
}

export const BEGINNING: Place = { from: 1, now: 1 }

/** Both numbers are in one setting, so that two devices can never mix them. */
export const writePlace = ({ from, now }: Place): string => `${from}-${now}`

/** Reads the saved setting. Anything else than a place starts at the first name. */
export function readPlace(value: SettingValue | undefined): Place {
  const [, from, now] = /^(\d{1,4})-(\d{1,4})$/.exec(String(value)) ?? []
  const place = { from: Number(from), now: Number(now) }
  return place.from >= 1 && place.from <= place.now && place.now <= LAST ? place : BEGINNING
}

/** Seconds for each name when the names move on by themselves. 0 waits for a tap. */
export const paces = [0, 4, 6, 10] as const
export type Pace = (typeof paces)[number]
export const readPace = (value: SettingValue | undefined): Pace => paces.find((pace) => pace === value) ?? 0
