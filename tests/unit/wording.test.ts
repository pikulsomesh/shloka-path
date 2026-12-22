import { globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { englishLabels, labelsOf, languages } from '../../tools/labels'

// Somesh's rule of 2026-12-22. The app states facts about its texts, such as a source, another reading or a missing verse.
// It has no labels or sentences that say its work is unreviewed. It also never says that a person has checked it.
const ENGLISH =
  /unreviewed|\b(nobody|no one|no person|no [a-z ]*(teacher|reader|scholar)s?)\b[a-z ]* (has|have) (yet )?(checked|reviewed|proofread|tried|listened)|not (yet )?(been )?(checked|reviewed|proofread)|not checked|checked by a person|written by a machine|by an AI\b|by Claude\b/i
const OTHERS = /जाँच बाकी|जाँचा नहीं है|नहीं जाँचा|ଯାଞ୍ଚ ବାକି|ଯାଞ୍ଚ କରିନାହ/

const strings = (value: unknown): string[] =>
  typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.entries(value).flatMap(([key, one]) => (key === 'review' || key === 'meaningSource' ? [] : strings(one))) : []

test('no label of the app says that its work is unreviewed', () => {
  expect([...englishLabels().keys()].filter((label) => ENGLISH.test(label))).toEqual([])
  for (const language of languages()) expect(Object.values(labelsOf(language)).filter((label) => OTHERS.test(label))).toEqual([])
})

test('nor does any text, note or page that stays in English', () => {
  const files = globSync(['content/*.json', 'content/books/*/book.json', 'content/{about,ekadashi,festivals,meanings/en,offering,questions,simple,stories,texts/*,themes,traditions}/*.json'])
  expect(files.length).toBeGreaterThan(200)
  const found = files.flatMap((file) => strings(JSON.parse(readFileSync(file, 'utf8'))).filter((text) => ENGLISH.test(text)).map((text) => `${file}: ${text}`))
  expect(found).toEqual([])
})

test('nor does the course on sounds', () => {
  const course = readFileSync('app/sounds/lessons.ts', 'utf8').replace(/\/\*\*?[\s\S]*?\*\//g, '')
  expect(course).not.toMatch(ENGLISH)
})
