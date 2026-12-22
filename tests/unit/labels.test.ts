import { afterEach, describe, expect, test } from 'vitest'
import { writeTime } from '../../app/lib/dates'
import { part, t, useLabels } from '../../app/lib/labels'
import { englishLabels, faultIn, labelsOf, languages } from '../../tools/labels'
import { markWords } from '../../tools/labels/markup'
import { scripts } from '../../app/lib/scripts'

const show = (language: string, labels = labelsOf(language)) => useLabels(() => ({ language, labels }))
afterEach(() => useLabels(() => ({ language: 'en' })))

const english = englishLabels()

describe.each(languages())('%s', (language) => {
  const labels = labelsOf(language)

  test('keeps every value and link of the English', () => {
    const faults = Object.entries(labels).flatMap(([from, to]) => faultIn(from, to) ?? [])
    expect(faults).toEqual([])
  })

  test('is written in its own letters', () => {
    const own = (scripts as Record<string, { own: string }>)[language === 'hi' ? 'devanagari' : 'odia']!.own.codePointAt(0)! & ~0x7f
    const wrong = Object.entries(labels).filter(([, to]) =>
      [...to].some((letter) => /\p{L}/u.test(letter) && letter.codePointAt(0)! >= 0x900 && letter.codePointAt(0)! < 0xe00 && (letter.codePointAt(0)! & ~0x7f) !== own))
    // Only an example of a letter or a search in another script, which the English label has too.
    expect(wrong.filter(([from]) => !/[\u0900-\u0dff]/.test(from))).toEqual([])
  })

  // A label nobody has translated is shown in English, so most may wait. These may not: half a warning can mislead.
  test('has every warning, and every word of the guide to the fast', () => {
    const mustHave = [...english].filter(([label, place]) =>
      /^(app\/(ekadashi-day|review)|content\/ekadashi)\//.test(place) || /unreviewed|delete|erase|cannot be undone|not been checked|doctor|health|pregnan|medicine/i.test(label))
    expect(mustHave.length).toBeGreaterThan(100)
    expect(mustHave.filter(([label]) => !labels[label])).toEqual([])
  })
})

test('a lost value, link or space is a fault', () => {
  expect(faultIn('Verse {1}', 'श्लोक')).toContain('{1}')
  expect(faultIn('Read <1>Help</1>', 'मदद पढ़ें')).toContain('<1></1>')
  expect(faultIn(' left', 'बाकी')).toContain('space')
  expect(faultIn('{1} of {2}', '{2} में से {1}')).toBeUndefined()
})

describe('words in markup', () => {
  const found = (code: string) => markWords(code).messages

  test('are looked up, with values and links in place', () => {
    expect(found('<p>Hello there</p>')).toEqual(['Hello there'])
    expect(found('<p>Verse {n} of {all}</p>')).toEqual(['Verse {1} of {2}'])
    expect(found('<p>Read <a href="#/help">Help</a> first.</p>')).toEqual(['Read <1>Help</1> first.'])
    expect(found('<button aria-label="Next verse"></button>')).toEqual(['Next verse'])
  })

  test('are found at both ends of a sentence, inside a condition', () => {
    expect(found('<p>{#if a}Before you start{/if} {b} {#if c}After the end{/if}</p>')).toEqual(expect.arrayContaining(['Before you start', 'After the end']))
  })

  test('keep a space that is written out at the edge of a condition', () => {
    const code = `<p>{a}.{#if b}{' '}The source: {b}.{/if}</p>`
    const { text } = markWords(code).edits[0]!
    expect(text).toMatch(/^\{' '\}\{t__\(/)
  })

  test('are left alone where a language is given, and in styles and addresses', () => {
    expect(found('<p lang="en">Hello there</p>')).toEqual([])
    expect(found('<a href="read me" class="some words">{name}</a>')).toEqual([])
  })
})

test('a label with no translation is shown in English', () => {
  show('hi', { 'Verse {1}': 'श्लोक {1}', 'Read <1>Help</1> first': 'पहले <1>मदद</1> पढ़ें' })
  expect(t`Verse ${7}`).toBe('श्लोक 7')
  expect(t('Play')).toBe('Play')
  expect([0, 1, 2].map((i) => part('Read <1>Help</1> first', i))).toEqual(['पहले ', 'मदद', ' पढ़ें'])
})

test('dates and times are written in the language of the menus', () => {
  const at = new Date('2027-01-02T13:29:00Z')
  const day = { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' } as const
  expect(writeTime(at, day)).toBe('Saturday, January 2')
  show('hi')
  expect(writeTime(at, day)).toContain('जनवरी')
  show('or')
  expect(writeTime(at, day)).toMatch(/^ଶନିବାର.*ଜାନୁଆରୀ/)
  // A browser without Odia, such as Chrome, must not fall back to English names.
  const known = Intl.DateTimeFormat.supportedLocalesOf
  Intl.DateTimeFormat.supportedLocalesOf = () => []
  try {
    expect(writeTime(at, day)).toBe('ଶନିବାର, 2 ଜାନୁଆରୀ')
    expect(writeTime(at, { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' })).toBe('1:29 PM')
    expect(writeTime(at, { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' })).toBe('2 ଜାନୁଆରୀ 2027')
  } finally {
    Intl.DateTimeFormat.supportedLocalesOf = known
  }
})
