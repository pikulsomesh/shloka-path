import type { Letter } from './lessons'

/** The scripts that can be learned. Another needs only its notes and look-alikes here, and a reader to check them. */
export const courses = {
  devanagari: {
    notes: {
      '+ā': 'A line after the letter',
      ḥ: 'Two dots after the letter',
      '+i': 'Written before its letter, but said after it',
      '+u': 'Below the letter',
      '+ī': 'After the letter, with a curve over the top',
      '+ū': 'Below the letter',
      '+ṛ': 'A small hook below',
      '+o': 'The line of ā with one stroke on top',
      '+e': 'One stroke on top',
      b: 'Like v, with a line across the loop',
      'p-r': 'r is a slanting stroke low on the letter',
      'ś-r': 'ś changes its shape before r',
      'k-r': 'r is a slanting stroke low on the letter',
      't-r': 't changes its shape before r',
      'r-v': 'r is the hook on top',
      'ś-v': 'v is tucked in below ś',
      's-v': 's loses its upright line and leans on v',
      'v-y': 'v loses its upright line and leans on y',
      's-t': 's loses its upright line and leans on t',
      ṃ: 'One dot on top',
      'ṅ-g': 'g sits below ṅ',
      't-t': 'The first t is only a short stroke',
      'd-dh': 'dh sits below d',
      'ṣ-ṭ': 'ṭ sits below ṣ',
      'ṣ-ṭh': 'ṭh sits below ṣ',
      't.': 'The stroke below takes the a away',
      '+ai': 'Two strokes on top',
      '+au': 'The line of ā with two strokes on top',
    },
    alike: ['gh dh', 'bh m', 'b v', 'p ṣ y', 'th y', 'ḍ ṅ', 'ṭ ṭh', '+i +ī', '+u +ū +ṛ', '+e +ai', '+o +au', 'ś-r ś-v', 'p-r t-r', 'ṣ-ṭ ṣ-ṭh', 'i ī', 'a ā'],
  },
  odia: {
    notes: {
      '+ā': 'A line after the letter',
      ḥ: 'Two small circles after the letter',
      v: 'The same letter as b. The word tells you which one to say',
      b: 'The same letter as v. The word tells you which one to say',
      '+i': 'A small curve at the top. On kh, th and dh it is a hook at the bottom right',
      '+u': 'Below the letter',
      '+ī': 'After the letter',
      '+ū': 'Below the letter',
      y: 'After a vowel, or joined to another letter, it is written ୟ',
      '+ṛ': 'Below the letter',
      '+o': 'In two parts, one before the letter and one after it',
      '+e': 'Written before its letter, but said after it',
      'p-r': 'r is the stroke below',
      'r-v': 'r is the small stroke on top',
      'ś-v': 'v is the small shape below',
      'v-y': 'y becomes a tall sign after the letter',
      't-y': 'y becomes a tall sign after the letter',
      's-t': 't becomes a small shape below',
      's-th': 'th is the small shape below',
      ṃ: 'One small circle after the letter',
      't.': 'The stroke below takes the a away',
      '+ai': 'Before the letter and above it',
      '+au': 'Before the letter, above it and after it',
    },
    alike: ['n m s', 'r c', 'p ṣ gh', 'd h', 'th dh', 'ḍ u', 'g ś', '+i +ī', '+u +ū +ṛ', '+e +ai', '+o +au', 'a ā', 'ṣ-ṭ ṣ-ṭh', 't-m t-t', 'n-t n-d'],
  },
} as const satisfies Record<string, { notes: Record<Letter, string>; alike: string[] }>

export type Course = keyof typeof courses

export const isCourse = (script: unknown): script is Course => typeof script === 'string' && Object.hasOwn(courses, script)

export const noteOn = (course: Course, letter: Letter): string | undefined => (courses[course].notes as Record<Letter, string>)[letter]

/** Letters that are easy to take for this one. */
export const alikeTo = (course: Course, letter: Letter): Letter[] =>
  courses[course].alike.map((group) => group.split(' ')).filter((group) => group.includes(letter)).flat().filter((other) => other !== letter)
