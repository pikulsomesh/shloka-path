import type { Name } from '../../content/types'
import { toScript } from '../lib/scripts'
import { knownAfter, kindOf, romanOf, wordsFor } from './letters'
import { lessons, type Lesson, type Letter } from './lessons'
import { alikeTo, type Course } from './scripts'

/** All text is Roman here. The page writes it in the script. */
export interface Question {
  /** Read what is shown in the script, or find the letter for a Roman one. */
  way: 'read' | 'find'
  ask: string
  options: string[]
  /** Nothing for a whole word, which is not kept for review. */
  letter?: Letter
}

const OPTIONS = 4
const ROUND = 10
type Random = () => number

function shuffle<T>(list: readonly T[], random: Random): T[] {
  const mixed = [...list]
  for (let i = mixed.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[mixed[i], mixed[j]] = [mixed[j]!, mixed[i]!]
  }
  return mixed
}

/** The answer among others. Two that look the same in the script never stand together, such as v and b in Odia. */
function among(answer: string, others: string[], course: Course, random: Random): string[] {
  const options = new Map([[toScript(answer, course), answer]])
  for (const other of others) {
    const shape = toScript(other, course)
    if (options.size < OPTIONS && !options.has(shape)) options.set(shape, other)
  }
  return shuffle([...options.values()], random)
}

function askLetter(letter: Letter, way: Question['way'], known: ReadonlySet<Letter>, course: Course, random: Random): Question {
  const others = shuffle([...known].filter((other) => other !== letter), random)
  const alike = alikeTo(course, letter).filter((other) => known.has(other)).slice(0, 2)
  const same = others.filter((other) => kindOf(other) === kindOf(letter))
  const ask = romanOf(letter)
  return { way, ask, letter, options: among(ask, [...alike, ...same, ...others].map(romanOf), course, random) }
}

function askWord(word: string, others: string[], course: Course, random: Random): Question {
  // Words of about the same length, so that the length does not give the answer away.
  const near = shuffle(others, random).sort((a, b) => Math.abs(a.length - word.length) - Math.abs(b.length - word.length))
  return { way: 'read', ask: word, options: among(word, near, course, random) }
}

const upTo = (lesson: Lesson) => lessons.slice(0, lessons.indexOf(lesson) + 1)

/** Each new letter to read, some to find again, two earlier ones, then two names. */
export function lessonRound(lesson: Lesson, course: Course, random: Random = Math.random): Question[] {
  const known = knownAfter(lesson)
  const earlier = [...known].filter((letter) => !lesson.letters.includes(letter))
  const ask = (way: Question['way']) => (letter: Letter) => askLetter(letter, way, known, course, random)
  const words = wordsFor(lesson).map(({ roman }: Name) => roman)
  const allWords = [...new Set(upTo(lesson).flatMap(wordsFor).map(({ roman }) => roman))]
  return [
    ...shuffle(lesson.letters, random).map(ask('read')),
    ...shuffle(earlier, random).slice(0, 2).map(ask('read')),
    ...shuffle(lesson.letters, random).slice(0, 4).map(ask('find')),
    ...shuffle(words, random).slice(0, 2).map((word) => askWord(word, allWords.filter((other) => other !== word), course, random)),
  ]
}

/** Letters that are due, by turns to read and to find. The first ones in the list come first. */
export function reviewRound(due: readonly Letter[], course: Course, random: Random = Math.random): Question[] {
  const all = lessons.flatMap(({ letters }) => letters)
  const now = due.filter((letter) => all.includes(letter)).slice(0, ROUND)
  // Only what has been taught, up to the latest lesson that these letters come from.
  const known = knownAfter(lessons.findLast(({ letters }) => letters.some((letter) => now.includes(letter))) ?? lessons[0]!)
  return shuffle(now, random).map((letter, i) => askLetter(letter, i % 2 ? 'find' : 'read', known, course, random))
}
