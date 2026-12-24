import type { Part } from '../content/types'

/** One name of a list of 108: the end of its key in Japa ("word-3" or "line-2"), how it is said, and its meaning. */
export type ListedName = [part: string, roman: string, form: string, meaning: string]
/** The names by the id of their verse. */
export type ListedNames = Record<string, ListedName[]>

/** Words that join names or close the list, and names that the verse writes as two words. */
const NOT_ONE_NAME = new Set([
  'ca', 'eva', 'api', 'iti', 'tu', 'hi', 'atha', 'khalu', 'tathā', 'sadā', 'smṛtaḥ',
  'evam', 'nāmnām', 'aṣṭottaram', 'aṣṭottaraśatena', 'śatam', 'vighneśvaram', 'vibhum', 'kṛṣṇadevasya', 'śrīrāmacandrasya',
  'anekāstrasya', 'dhāriṇī', 'govidām', 'patiḥ', 'param', 'jyotiḥ', 'brahma', 'dhāma', 'syamantakamaṇeḥ', 'hartā', 'tejasām',
  'sarvasya', 'ādiḥ', 'aditeḥ', 'sutaḥ', 'maitreṇa', 'vapuṣā', 'anvitaḥ',
])

/**
 * The names in a list that does not number them, for the name of the day. A list of "oṃ … namaḥ" gives its whole lines,
 * because the name inside is not in its plain form. A name whose breaks are uncertain is left out, and so is a repeat.
 */
export function listedNames({ verses }: Part): ListedNames {
  const seen = new Set<string>()
  return Object.fromEntries(verses.map(({ id, lines }) => {
    let at = 0
    const found = lines.flatMap(({ printed, words }, line) => words.flatMap(({ form, meaning, confidence }): ListedName[] => {
      at++
      const called = words[0]?.form === 'oṃ'
      if (called ? words.length !== 3 || words[1]!.form !== form : NOT_ONE_NAME.has(form)) return []
      if (!meaning || confidence !== 'high' || seen.has(form)) return []
      seen.add(form)
      return [called ? [`line-${line + 1}`, printed, form, meaning] : [`word-${at}`, form, form, meaning]]
    }))
    return [id, found]
  }))
}
