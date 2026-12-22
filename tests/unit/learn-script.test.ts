import { expect, test } from 'vitest'
import { lessons } from '../../app/learn-script/lessons'
import { kindOf, knownAfter, lettersIn, romanOf, wordsFor } from '../../app/learn-script/letters'
import { dueLetters, lastScript, lessonsDone } from '../../app/learn-script/progress'
import { lessonRound, reviewRound } from '../../app/learn-script/questions'
import { alikeTo, courses, noteOn, type Course } from '../../app/learn-script/scripts'
import { toScript } from '../../app/lib/scripts'
import { emptyProgress, FormatError, mergeProgress, parseProgress, type LettersEvent, type SavedEvent } from '../../app/progress/format'
import { streak } from '../../app/progress/streak'

const all = lessons.flatMap(({ letters }) => letters)
const scripts = Object.keys(courses) as Course[]
let id = 0
const round = (day: string, right: string[], missed: string[] = [], more: Partial<LettersEvent> = {}): LettersEvent =>
  ({ id: String(++id), at: Date.parse(day) + id, day, kind: 'letters', script: 'odia', right, missed, ...more })

test('a word is divided into the letters it is written with', () => {
  expect([...lettersIn('viṣṇuḥ')].sort()).toEqual(['+i', '+u', 'v', 'ṇ', 'ṣ-ṇ', 'ḥ'].sort())
  expect([...lettersIn('ātmavān')].sort()).toEqual(['+ā', 'm', 'n.', 't-m', 'v', 'ā'].sort())
  expect([...lettersIn('ekaḥ')].sort()).toEqual(['e', 'k', 'ḥ'].sort())
  expect(['k', '+i', 'p-r', 't.', 'ḥ', 'a'].map(romanOf)).toEqual(['ka', 'ni', 'pra', 't', 'naḥ', 'a'])
  expect(['k', '+i', 'p-r', 't.', 'ḥ', 'a'].map(kindOf)).toEqual(['letter', 'sign', 'joined', 'bare', 'sign', 'vowel'])
})

test('twenty lessons teach each letter once, and each lesson has names that need nothing later', () => {
  expect(lessons).toHaveLength(20)
  expect(new Set(all).size).toBe(all.length)
  expect(new Set(lessons.map((lesson) => lesson.id)).size).toBe(20)
  for (const lesson of lessons) {
    const words = wordsFor(lesson)
    expect(words.length, lesson.id).toBeGreaterThanOrEqual(3)
    const known = knownAfter(lesson)
    for (const { roman } of words) for (const letter of lettersIn(roman)) expect(known.has(letter), `${roman} needs ${letter}`).toBe(true)
  }
})

test('every letter comes in a name of its own lesson, except ṅ, which is always joined', () => {
  const unused = lessons.flatMap((lesson) => {
    const used = new Set(wordsFor(lesson).flatMap(({ roman }) => [...lettersIn(roman)]))
    return lesson.letters.filter((letter) => !used.has(letter))
  })
  expect(unused).toEqual(['ṅ'])
})

test('notes and look-alikes are about letters that are taught', () => {
  for (const script of scripts) {
    for (const letter of Object.keys(courses[script].notes)) expect(all, `${script} ${letter}`).toContain(letter)
    for (const letter of courses[script].alike.flatMap((group) => group.split(' '))) expect(all, `${script} ${letter}`).toContain(letter)
  }
  expect(noteOn('odia', 'v')).toContain('same letter as b')
  expect(alikeTo('devanagari', 'bh')).toEqual(['m'])
})

test('every question has one right answer that can be told apart, using only what was taught', () => {
  for (const script of scripts)
    for (const lesson of lessons)
      for (const random of [() => 0, () => 0.5, () => 0.999]) {
        const questions = lessonRound(lesson, script, random)
        const taught = new Set([...knownAfter(lesson)].map(romanOf))
        expect(questions.length).toBeLessThanOrEqual(14)
        for (const letter of lesson.letters) expect(questions.some((question) => question.letter === letter)).toBe(true)
        for (const { ask, options, letter } of questions) {
          expect(options.filter((option) => option === ask)).toHaveLength(1)
          expect(options.length, `${lesson.id} ${ask}`).toBeGreaterThanOrEqual(3)
          expect(new Set(options.map((option) => toScript(option, script))).size).toBe(options.length)
          if (letter) for (const option of options) expect(taught.has(option), option).toBe(true)
        }
      }
})

test('a review asks at most ten letters, the longest overdue ones', () => {
  const questions = reviewRound(all, 'odia', () => 0.5)
  expect(questions.map(({ letter }) => letter).sort()).toEqual(all.slice(0, 10).sort())
  expect(reviewRound(['gone'], 'odia')).toEqual([])
})

test('letters come back on the schedule of the words, and a missed one starts again', () => {
  const events = [round('2026-12-01', ['n', 'r'], ['m'], { lesson: 'rama' })]
  const due = (day: string) => dueLetters(events, 'odia', day)
  expect(due('2026-12-01')).toEqual([])
  expect(due('2026-12-02')).toEqual(['m', 'n', 'r'])
  events.push(round('2026-12-02', ['n'], ['r']))
  expect(due('2026-12-02')).toEqual(['m'])
  expect(due('2026-12-04')).toEqual(['m', 'r'])
  expect(due('2026-12-05')).toEqual(['m', 'r', 'n'])
  expect(dueLetters(events, 'devanagari', '2026-12-05')).toEqual([])
  // A round before the letter is due does not move it further away.
  events.push(round('2026-12-03', ['n']))
  expect(due('2026-12-05')).toContain('n')
  expect([...lessonsDone(events, 'odia')]).toEqual(['rama'])
  expect(lastScript([...events, round('2026-12-06', [], [], { script: 'devanagari' })])).toBe('devanagari')
})

test('rounds from two devices add up, count as practice, and are checked', () => {
  const file = (events: SavedEvent[]) => ({ ...emptyProgress(), events })
  const phone = file([round('2026-12-01', ['n'], [], { lesson: 'rama' })])
  const laptop = file([round('2026-12-01', ['k'], [], { lesson: 'kavi' })])
  const both = parseProgress(JSON.parse(JSON.stringify(mergeProgress(phone, laptop))))
  expect([...lessonsDone(both.events, 'odia')]).toEqual(['rama', 'kavi'])
  expect(streak(both.events, '2026-12-01').days).toBe(1)
  expect(() => parseProgress({ ...phone, events: [{ ...phone.events[0], right: 'n' }] })).toThrow(FormatError)
})
