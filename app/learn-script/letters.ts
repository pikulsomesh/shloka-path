import type { Name } from '../../content/types'
import { isConsonant, isVowel, toSounds } from '../lib/sanskrit'
import { names } from '../lib/text'
import { lessons, type Lesson, type Letter } from './lessons'

/** How a letter is said and shown in Roman: "na", "ni", "pra", "t". */
export function romanOf(letter: Letter): string {
  if (letter.endsWith('.')) return letter.slice(0, -1)
  if (letter.startsWith('+')) return `n${letter.slice(1)}`
  if (letter === 'ṃ' || letter === 'ḥ') return `na${letter}`
  return isVowel(letter) ? letter : `${letter.replaceAll('-', '')}a`
}

export type Kind = 'letter' | 'sign' | 'vowel' | 'joined' | 'bare'

export function kindOf(letter: Letter): Kind {
  if (letter.endsWith('.')) return 'bare'
  if (letter.startsWith('+') || letter === 'ṃ' || letter === 'ḥ') return 'sign'
  if (letter.includes('-')) return 'joined'
  return isVowel(letter) ? 'vowel' : 'letter'
}

/** Every letter that a word is written with. */
export function lettersIn(word: string): Set<Letter> {
  const found = new Set<Letter>()
  let group: string[] = []
  const end = (vowel: boolean) => {
    if (group.length > 1) found.add(group.join('-'))
    if (group.length > 0) found.add(vowel ? group.at(-1)! : `${group.at(-1)}.`)
    group = []
  }
  for (const sound of toSounds(word)) {
    if (isConsonant(sound)) {
      group.push(sound)
      continue
    }
    if (isVowel(sound) && group.length > 0) {
      if (sound !== 'a') found.add(`+${sound}`)
    } else found.add(sound)
    end(isVowel(sound))
  }
  end(false)
  return found
}

/** What has been taught by the end of a lesson. */
export const knownAfter = (lesson: Lesson): Set<Letter> =>
  new Set(lessons.slice(0, lessons.indexOf(lesson) + 1).flatMap(({ letters }) => letters))

const WORDS = 5
let spelled: { name: Name; letters: Letter[] }[] | undefined
const chosenFor = new Map<Lesson, Name[]>()

/** Names that need this lesson and nothing later. They are chosen so that each new letter comes up as soon as it can. */
export function wordsFor(lesson: Lesson): Name[] {
  const before = chosenFor.get(lesson)
  if (before) return before
  spelled ??= names.map((name) => ({ name, letters: [...lettersIn(name.roman)] }))
  const known = knownAfter(lesson)
  const waiting = new Set(lesson.letters)
  const possible = spelled.filter(({ letters }) => letters.every((letter) => known.has(letter)) && letters.some((letter) => waiting.has(letter)))
  const chosen: Name[] = []
  while (chosen.length < WORDS) {
    const left = possible.filter(({ name }) => !chosen.some(({ roman }) => roman === name.roman))
    if (left.length === 0) break
    const fresh = ({ letters }: (typeof left)[number]) => letters.filter((letter) => waiting.has(letter)).length
    // The most new letters first, then the shortest, then the order of the names.
    const best = left.reduce((a, b) => (fresh(b) - fresh(a) || a.name.roman.length - b.name.roman.length) > 0 ? b : a)
    chosen.push(best.name)
    best.letters.forEach((letter) => waiting.delete(letter))
  }
  chosenFor.set(lesson, chosen)
  return chosen
}
