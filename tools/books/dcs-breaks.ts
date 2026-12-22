// Word breaks for a long book, from the Digital Corpus of Sanskrit (CC BY 4.0), which divides every word of its texts.
//
//   node tools/books/dcs-breaks.ts <folder with .conllu files> content/books/<id> [division ...]
//
// A line gets its breaks only when the corpus has the same line and its words, joined again by the rules in
// tools/sandhi.ts, give the printed line sound for sound. Every other line stays without them.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join as path } from 'node:path'
import { countSyllables, isVowel, pieceProblem, toSounds } from '../../app/lib/sanskrit.ts'
import { buildLine } from '../draft-line.ts'
import { easyWord } from '../newtext/breaks.ts'
import { comparable, join, joinAll } from '../sandhi.ts'
import { BREAK_CORRECTIONS } from './break-corrections.ts'

/** One word of the corpus: its parts, each with the spellings it may have by itself, the likeliest first. */
type CorpusWord = string[][]

const WORDS = new Map<string, CorpusWord[]>()
/** Every first part of a compound in the corpus, such as kāma in kāmarūpin. */
const MEMBERS = new Set<string>()

/** A word's spelling before a pause. The corpus often leaves the last sound as the next word changed it, as in kiṃcid or hanumato. */
export function alone(form: string, features = ''): string {
  if (form.endsWith('o') && /Case=(Nom|Gen|Abl)/.test(features) && form !== 'go') return form.replace(/o$/, 'aḥ')
  return form
    .replace(/(ṃś|ṃl|ñ)$/, 'n')
    .replace(/[srś]$/, 'ḥ')
    .replace(/ṃ$/, 'm')
    .replace(/[dcjl]$/, 't')
    .replace(/g$/, 'k')
    .replace(/ḍ$/, 'ṭ')
}

/** Prefixes that the corpus writes as words of their own. */
const PREFIXES = new Set(['a', 'an', 'su', 'sa', 'duḥ', 'niḥ'])

/**
 * Other endings to try. The corpus made most of its unjoined forms by a program, which gives -ā to feminine words in -ī,
 * and the plain stem of hanumant for hanumān. A spelling counts only if it gives the printed line.
 */
function alsoTry(form: string): string[] {
  const more: string[] = []
  const change = (from: RegExp, to: string) => from.test(form) && more.push(form.replace(from, to))
  change(/ā$/, 'ī')
  change(/ām$/, 'īm')
  change(/ā(ḥ|bhiḥ|su|ṣu)$/, 'ī$1')
  change(/akṣāyāḥ$/, 'akṣyāḥ')
  change(/akṣayā$/, 'akṣyā')
  change(/(akṣ|aṅg|dhārin)āḥ$/, '$1yaḥ')
  change(/ant$/, 'ān')
  change(/^hanumant$/, 'hanūmān')
  change(/^hanum/, 'hanūm')
  change(/vaiḍūrya/, 'vaidūrya')
  change(/(akṣ|aṅg)e$/, '$1i')
  change(/mūrdhani$/, 'mūrdhni')
  change(/siddhaye$/, 'siddhyai')
  change(/^muhuḥ$/, 'muhur')
  change(/c$/, 'k')
  change(/^ṣaṣ$/, 'ṣaṭ')
  change(/aiḥ$/, 'a')
  change(/āt$/, 'ān')
  change(/n(?=[aāiīuūeo][^n]*$)/, 'ṇ')
  change(/ṇ(?=[aāiīuūeo][^ṇ]*$)/, 'n')
  change(/tt(?=ra)/, 't')
  change(/^saḥ$/, 'sa')
  change(/^te$/, 'tava')
  change(/^tava$/, 'te')
  change(/^mama$/, 'me')
  change(/^tvā$/, 'tvām')
  change(/vadhvam$/, 'vadhūm')
  return more
}

/** The rules in tools/sandhi.ts do not know every change, such as n before j, so a changed last sound can still be left. */
const pausa = (word: string) => (/[dgḍcjñśl]$/.test(word) ? alone(word) : word)

export function readCorpus(folder: string): void {
  for (const file of readdirSync(folder).filter((name) => name.endsWith('.conllu'))) {
    for (const block of readFileSync(path(folder, file), 'utf8').normalize('NFC').split(/\n(?=# text = )/)) {
      const rows = block.split('\n')
      const text = /^# text = (.*)/.exec(rows.find((row) => row.startsWith('# text = ')) ?? '')?.[1]
      if (!text) continue
      const words: CorpusWord[] = []
      let open: CorpusWord = []
      for (const row of rows) {
        const [number, form, lemma, upos, , features, , , , misc] = row.split('\t')
        if (!/^\d+$/.test(number ?? '') || !misc) continue
        const unjoined = /Unsandhied=([^|]*)/.exec(misc)?.[1]
        const inCompound = /Case=Cpd/.test(features!)
        const spellings = inCompound ? [form!, unjoined, lemma] : [unjoined && alone(unjoined, features), alone(form!, features), form, unjoined, lemma]
        const known = [...new Set(spellings.filter((one): one is string => !!one && one !== '_').map((one) => one.replaceAll("'", '’').replaceAll('\uffb1', 'ḷ')))]
        open.push([...new Set([...known, ...known.flatMap(alsoTry)])])
        if (inCompound) MEMBERS.add(known[0]!)
        if (inCompound || (PREFIXES.has(form!) && upos !== 'PRON')) continue
        words.push(open)
        open = []
      }
      if (open.length) words.push(open)
      const key = comparable(text.replaceAll("'", '’'))
      if (!WORDS.has(key)) WORDS.set(key, words)
    }
  }
}

/** Whether these parts can be in the line. Their first and last sounds may still change. */
function mayStandIn(goal: string, parts: string[]): boolean {
  try {
    return goal.includes(comparable(joinAll(parts).text).slice(1, -3))
  } catch {
    return false
  }
}

/** The spellings of each word that join into the printed line, or nothing. */
export function divide(printed: string, words: CorpusWord[]): string[][] | undefined {
  const goal = comparable(printed)
  // Each state is a stretch of the line that the words so far give. Its last sounds can still change.
  let states: { line: string; parts: string[][] }[] = [{ line: '', parts: [] }]
  for (const [w, word] of words.entries()) {
    let choices: string[][] = [[]]
    for (const spellings of word) choices = choices.flatMap((done) => spellings.map((one) => [...done, one])).filter((parts) => mayStandIn(goal, parts))
    const next: typeof states = []
    for (const state of states)
      for (const parts of choices) {
        try {
          const whole = joinAll(parts).text
          const line = state.line ? join(state.line, whole).text : whole
          const made = comparable(line)
          if (w === words.length - 1 ? made !== goal : !goal.startsWith(made.slice(0, Math.max(0, made.length - 3)))) continue
          next.push({ line, parts: [...state.parts, parts] })
        } catch {
          // No rule joins these two, so this spelling is not the one.
        }
      }
    states = next.slice(0, 40)
    if (!states.length) return undefined
  }
  return states[0]!.parts
}

/** Words that make one compound with the word they are printed with, as in sahalakṣmaṇaḥ, atidāruṇam and yathābalam. */
const FIRST_MEMBERS = new Set(['nānā', 'saha', 'ati', 'yathā', 'go', 'mithyā', 'halahalā', 'purā'])

/** Such a word belongs to the word it is printed with, and a number stands apart from the word it is printed apart from. */
function followPrint(printed: string, words: string[][]): string[][] {
  const out: string[][] = []
  for (const parts of words) {
    const [first, second] = parts
    const before = out.at(-1)?.join('+') ?? ''
    // Before a vowel the last sound has changed, so only nānā is sure enough there.
    const printedWith = before === 'nānā' ? !/nānā( |$)/.test(printed) : printed.includes(before + first!.slice(0, 2))
    if (FIRST_MEMBERS.has(before) && printedWith) out.push([before, ...(out.pop(), parts)])
    else if (NUMBERS.has(first!) && second && ` ${printed}`.includes(` ${first} ${second.slice(0, 2)}`)) out.push([first!], parts.slice(1))
    else out.push(parts)
  }
  return out
}
const NUMBERS = new Set(['pañca', 'sapta', 'aṣṭa', 'nava', 'daśa', 'caturdaśa', 'aṣṭādaśa'])

/** The division with the correction for its verse, if this is the line that needs it. */
function corrected(place: string, printed: string, words: string[][]): string[][] | undefined {
  const correction = BREAK_CORRECTIONS[place]
  const text = words.map((parts) => parts.join('+')).join(' ')
  if (!correction || !text.includes(correction[0])) return words
  corrections.add(place)
  const [given, wanted] = correction
  if (wanted === null) return undefined
  const fixed = text.replace(given, wanted).split(' ').map((word) => word.split('+'))
  const joined = fixed.map((parts) => joinAll(parts).text).reduce((line, word) => join(line, word).text)
  if (comparable(joined) !== comparable(printed)) throw new Error(`${place}: "${joined}" is not the printed line`)
  return fixed
}
const corrections = new Set<string>()

const LONG: Record<string, string> = { a: 'ā', ā: 'ā', i: 'ī', ī: 'ī', u: 'ū', ū: 'ū' }

/** Hyphens where a word or part starts, moved to the start of a syllable, and then in what is still too long to say. */
export function easyLine(printed: string, words: string[][]): string {
  // The letter where each word or part starts, and whether its first vowel has merged with the vowel before it.
  const borders = new Map<number, boolean>()
  let line = ''
  let before = ''
  for (const parts of words) {
    const whole = joinAll(parts).text
    line = line ? join(line, whole).text : whole
    for (const [p, part] of parts.entries()) {
      // Changes inside a word can move its later parts, so each is measured from the end of the word.
      const start = line.length - (p ? joinAll(parts.slice(p)).text.length : whole.length)
      const last = toSounds(before).at(-1)
      const first = toSounds(part)[0]
      const glides = last && 'iīuūṛ'.includes(last) && LONG[last] !== LONG[first!]
      borders.set(start, isVowel(last) && isVowel(first) && !glides)
      before = part
    }
  }
  const sameLength = line.length === printed.replaceAll(' ', '').length
  let from = 0
  return printed.split(' ').map((word) => {
    const sounds = toSounds(word)
    const places = [0]
    let letters = from
    for (const [i, sound] of sounds.entries()) {
      if (i && sameLength && borders.has(letters)) {
        const merged = borders.get(letters)
        // With the consonant before it when it starts with a vowel, or after the vowel when two vowels have merged.
        const place = !isVowel(sound) || isVowel(sounds[i - 1]) ? i : merged ? i + 1 : i - 1
        if (place > places.at(-1)!) places.push(place)
      }
      letters += sound.length
    }
    from += word.length
    places.push(sounds.length)
    const stems = new Set<string>()
    for (const [i, start] of places.slice(0, -1).entries()) {
      const piece = sounds.slice(start, places[i + 1]).join('')
      stems.add(piece)
      for (let end = 3; end < piece.length; end++) {
        const start = piece.slice(0, end)
        if (MEMBERS.has(start) && countSyllables(start) > 1) stems.add(start)
      }
    }
    return easyWord(word, stems)
  }).join(' ')
}

if (process.argv[1]?.endsWith('dcs-breaks.ts')) {
  const [folder, book, ...only] = process.argv.slice(2)
  readCorpus(folder!)
  console.log(`${WORDS.size} lines in the corpus`)
  for (const division of only.length ? only : readdirSync(book!).filter((name) => !name.includes('.'))) {
    const count = { lines: 0, absent: 0, unjoined: 0, awkward: 0, done: 0 }
    const samples: string[] = []
    for (const file of readdirSync(path(book!, division))) {
      const at = path(book!, division, file)
      let verse = ''
      const rows = readFileSync(at, 'utf8').split('\n').filter((row) => !row.startsWith('+ '))
      const out = rows.flatMap((row) => {
        if (/^\d/.test(row)) verse = row
        if (!row || /^([>@=~] |\d+[a-z]?(-\d+[a-z]?)?$)/.test(row)) return [row]
        count.lines++
        const words = WORDS.get(comparable(row))
        if (!words) return (count.absent++, [row])
        const found = divide(row, words)
        if (!found) {
          count.unjoined++
          samples.push(`${division}/${file} ${row} <= ${words.map((word) => word.map((one) => one[0]).join('+')).join(' ')}`)
          return [row]
        }
        const parts = corrected(`${basename(book!)}/${division}/${file.replace('.txt', '')}.${verse}`, row, followPrint(row, found))
        if (!parts) return (count.unjoined++, [row])
        const easy = easyLine(row, parts)
        buildLine(easy, parts.map((one) => ({ parts: one, confidence: 'high' })), at)
        if (easy.split(' ').some((word) => pieceProblem(word.split('-')))) {
          count.awkward++
          return [row]
        }
        count.done++
        return [row, `+ ${easy} | ${parts.map((one) => [...one.slice(0, -1), pausa(one.at(-1)!)].join('+')).join(' ')}`]
      })
      writeFileSync(at, out.join('\n'))
    }
    console.log(division, JSON.stringify(count))
    if (process.env.SAMPLES) console.log(samples.slice(0, Number(process.env.SAMPLES)).join('\n'))
    const unused = Object.keys(BREAK_CORRECTIONS).filter((place) => place.startsWith(`${basename(book!)}/${division}/`) && !corrections.has(place))
    if (unused.length) throw new Error(`These corrections found nothing to correct: ${unused.join(', ')}`)
  }
}
