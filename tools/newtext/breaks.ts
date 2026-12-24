// First drafts of the two kinds of word break. They are proposals for a person to check, never findings.
import type { Line, Word } from '../../content/types.ts'
import { countSyllables, isConsonant, isVowel, pieceProblem, toSounds } from '../../app/lib/sanskrit.ts'
import { comparable, join, joinAll } from '../sandhi.ts'

/** What the published texts already tell us about words. */
export interface Lexicon {
  /** Words and parts of words, without their endings, that a break may respect. */
  stems: Set<string>
  /** Words that have been divided before, by their form. */
  divided: Map<string, { word: Word, verse: string }>
}

// Common in hymns, so that breaks are sensible even before many texts have been divided.
const COMMON = `deva nātha loka sarva viśva dhara hara kara para vara priya rūpa mukha bhuja caraṇa pāda hasta netra locana
  nayana vadana kamala padma cakra gadā śaṅkha khaḍga dhanuḥ bāṇa mālā varṇa bhaya bhava pāpa duḥkha śoka roga moha
  bhakta bhakti yoga yogi dhyāna jñāna gamya karma dharma artha kāma mokṣa phala puṇya vighna śatru deha ātma śakti
  veda mantra stotra nāma guṇa māyā brahma viṣṇu kṛṣṇa rāma hari śiva indra asura daitya rākṣasa muni ṛṣi rāja
  putra jana gaṇa pati īśvara bhūta kāla sūrya candra agni vāyu megha giri sāgara samudra koṭi sahasra divya
  sundara bhūṣaṇa ambara āsana śayana kṣetra nāśana vināśana rakṣaka pālaka dāyaka kāraka hetu`.split(/\s+/)

export function buildLexicon(entries: { word: Word, verse: string }[], otherWords: string[] = []): Lexicon {
  const lexicon: Lexicon = { stems: new Set(), divided: new Map() }
  const addStem = (text: string) => {
    const stem = text.replace(/[ḥmṃ]$/, '')
    // Shorter ones turn up by chance inside longer words.
    if (countSyllables(stem) >= 2) lexicon.stems.add(stem)
  }
  for (const word of [...COMMON, ...otherWords]) addStem(word)
  for (const entry of entries) {
    entry.word.parts.forEach(addStem)
    if (entry.word.confidence !== 'low' && !entry.word.form.includes(' ')) lexicon.divided.set(comparable(entry.word.form), entry)
  }
  return lexicon
}

/** Adds hyphens to one printed word: two to four syllables a piece, at known word boundaries where possible. */
export function easyWord(word: string, stems: Set<string>): string {
  if (countSyllables(word) <= 4) return word
  const sounds = toSounds(word)
  const slice = (from: number, to: number) => sounds.slice(from, to).join('')

  // How many known words start or end at each place.
  const starts = new Set<number>()
  const ends = new Set<number>()
  for (let from = 0; from < sounds.length; from++)
    for (let to = from + 2; to <= sounds.length; to++)
      if (stems.has(slice(from, to))) starts.add(from), ends.add(to)

  const breakCost = (at: number) => {
    if (starts.has(at) && ends.has(at)) return -0.5
    const known = starts.has(at) || ends.has(at) ? 0.3 : 1
    // A group of consonants is best shared, as in hṛd-dhyāna rather than hṛddh-yāna or hṛ-ddhyāna.
    const closing = !isConsonant(sounds[at - 1]) ? 0 : isConsonant(sounds[at - 2]) ? 0.6 : /^[yrlv]$/.test(sounds[at]!) ? 0.4 : 0
    const opening = isConsonant(sounds[at]) && isConsonant(sounds[at + 1]) && !starts.has(at) ? 0.3 : 0
    return known + closing + opening
  }
  const sizeCost = [0, 0, 0.2, 0, 0.3]

  const best: ({ cost: number, pieces: string[] } | undefined)[] = [{ cost: 0, pieces: [] }]
  for (let to = 1; to <= sounds.length; to++)
    for (let from = 0; from < to; from++) {
      const before = best[from]
      const piece = slice(from, to)
      const size = countSyllables(piece)
      if (!before || size < 2 || size > 4) continue
      if (from && pieceProblem([before.pieces.at(-1)!, piece])) continue
      const cost = before.cost + sizeCost[size]! + (from ? breakCost(from) : 0)
      if (cost < (best[to]?.cost ?? Infinity)) best[to] = { cost, pieces: [...before.pieces, piece] }
    }
  return best[sounds.length]?.pieces.join('-') ?? word
}

const NOT_VISARGA = new Set(['atho', 'aho', 'no', 'bho', 'go'])
const HARD_OF: Record<string, string> = { d: 't', g: 'k', ḍ: 'ṭ', b: 'p' }

/** The forms a printed word may have had before it met the next one, likeliest first. */
function standingAlone(word: string, next: string): string[] {
  const sounds = toSounds(word)
  const last = sounds.at(-1)!
  const before = sounds.at(-2)
  const [start, second] = toSounds(next)
  const ending = (end: string) => sounds.slice(0, -1).join('') + end
  const out: string[] = []
  if (last === 'ṃ') out.push(ending('m'))
  if (last === 'o' && !NOT_VISARGA.has(word) && (isConsonant(start) || start === '’')) out.push(ending('aḥ'))
  if (last === 'r' && isVowel(before) && before !== 'a' && before !== 'ā') out.push(ending('ḥ'))
  if ((last === 'ś' || last === 's') && isVowel(before)) out.push(ending('ḥ'))
  if (isConsonant(before) && isVowel(start)) {
    if (last === 'y') out.push(ending('i'))
    if (last === 'v') out.push(ending('u'))
  }
  if (HARD_OF[last]) out.push(ending(HARD_OF[last]))
  if ((last === 'c' || last === 'j' || last === 'l') && (start === last || (start && start[0] === last && second))) out.push(ending('t'))
  if ((last === 'a' || last === 'ā') && isVowel(start)) out.push(`${word}ḥ`)
  return [...out, word]
}

const joinsTo = (first: string, second: string, printed: string): boolean => {
  try {
    return comparable(join(first, second).text) === comparable(printed)
  } catch {
    return false // the joining rules do not cover this pair
  }
}

const UNDIVIDED = 'Drafted by a program. Nobody has divided this word into its parts yet.'

/** One entry for each printed word, in the form it has on its own. Compounds are left whole and marked. */
export function draftWords(printed: string, divided: Lexicon['divided']): { words: Word[], odd: string[] } {
  const tokens = printed.split(' ')
  const odd: string[] = []
  const groups: { form: string, at: number[] }[] = []
  let current = { form: tokens[0]!, at: [0] }
  for (let i = 1; i <= tokens.length; i++) {
    const next = tokens[i]
    if (next === undefined) {
      groups.push(current)
      break
    }
    const whole = `${current.form}${next}`
    // After o, an avagraha stands for a dropped a, which the word has when it is alone.
    const options = standingAlone(current.form, next).flatMap((form) =>
      (next.startsWith('’') && form.endsWith('aḥ') ? [`a${next.slice(1)}`, next] : [next]).map((after) => ({ form, after })))
    const found = options.find(({ form, after }) => joinsTo(form, after, whole))
    if (found) {
      groups.push({ ...current, form: found.form })
      current = { form: found.after, at: [i] }
    } else {
      odd.push(`${current.form} ${next}`)
      current = { form: `${current.form} ${next}`, at: [...current.at, i] }
    }
  }

  let text = ''
  const words = groups.map(({ form, at }, i): Word => {
    const joined = text ? join(text, form, groups[i - 1]!.form) : { text: form, change: null }
    text = joined.text
    const change = joined.change ? { join: joined.change } : {}
    const known = divided.get(comparable(form))
    if (known && comparable(joinAll(known.word.parts).text) === comparable(form)) {
      const { parts, inside, meaning } = known.word
      return {
        form, parts, at, ...(inside ? { inside } : {}), ...change, ...(meaning ? { meaning } : {}),
        confidence: 'medium', note: `Drafted by a program, which copied this from ${known.verse}. Not checked in this verse yet.`,
      }
    }
    const note = at.length > 1 ? `${UNDIVIDED} It also does not know how these words join.` : UNDIVIDED
    return { form, parts: [form], at, ...change, confidence: 'low', note }
  })
  if (comparable(text) !== comparable(printed)) throw new Error(`The drafted words give "${text}", not "${printed}"`)
  return { words, odd }
}

/** Any hyphens already typed in a word are kept as its breaks. */
export function draftLine(typed: string, lexicon: Lexicon): { line: Line, odd: string[] } {
  const easy = typed.split(' ').map((word) => (word.includes('-') ? word : easyWord(word, lexicon.stems))).join(' ')
  const printed = typed.replaceAll('-', '')
  const { words, odd } = draftWords(printed, lexicon.divided)
  return { line: { printed, easy, words }, odd }
}
