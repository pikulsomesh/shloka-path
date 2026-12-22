import { describe, expect, test } from 'vitest'
import lsn from '../../content/themes/lsn.json'
import vsn from '../../content/themes/vsn.json'
import { names, namesOf } from '../../app/lib/text'
import { hasThemes, numbersIn, repeated, themesPage, withoutTheme, type ThemeFile } from '../../app/names/themes'

describe.each([vsn, lsn] as ThemeFile[])('$text', ({ text, themes, review }) => {
  const names = namesOf(text)

  test('every theme has its own address, and only names that exist', () => {
    const ids = themes.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const theme of themes) {
      expect(theme.id).toMatch(/^[a-z]+$/)
      expect(['repeats', 'others', 'commentaries', 'questions', 'lsn']).not.toContain(theme.id)
      expect(theme.title && theme.about, theme.id).toBeTruthy()
      for (const { title, names: places } of theme.groups) {
        const numbers = places.map(({ n }) => n)
        expect(numbers.length, `${theme.id}, ${title}`).toBeGreaterThan(0)
        expect(numbers, `${theme.id}, ${title}: in order, each once`).toEqual([...new Set(numbers)].sort((a, b) => a - b))
        for (const n of numbers) expect(names[n - 1]?.n, `${theme.id}: ${n}`).toBe(n)
        if (theme.groups.length > 1) expect(title, theme.id).toBeTruthy()
      }
    }
  })

  test('a reason for placing a name is a short sentence', () => {
    for (const theme of themes)
      for (const { n, note } of theme.groups.flatMap((group) => group.names)) {
        if (note === undefined) continue
        expect(note, `${theme.id}: ${n}`).toMatch(/^[\p{Lu}“].*[.”]$/u)
        expect(note.length, `${theme.id}: ${n}`).toBeLessThan(90)
      }
  })

  test('the groupings stay marked as unreviewed until Somesh approves them', () => {
    expect(review).toBe('unreviewed')
  })

  test('names that fit nowhere are listed, not lost', () => {
    const placed = new Set(themes.flatMap(numbersIn))
    expect(withoutTheme(names, themes).length + placed.size).toBe(1000)
  })
})

test('finds the names that are printed more than once', () => {
  const same = repeated(names)
  expect(same[0]!.map(({ roman, n }) => `${roman} ${n}`)).toEqual(['viṣṇuḥ 2', 'viṣṇuḥ 258', 'viṣṇuḥ 657'])
  expect(same.find(([first]) => first!.roman === 'prāṇadaḥ')!.map(({ n }) => n)).toEqual([66, 321, 408, 956])
  for (const group of same) expect(new Set(group.map(({ roman }) => roman)).size).toBe(1)
})

test('no name of Lalitā is printed twice, so the page of repeats is only for Viṣṇu', () => {
  expect(repeated(namesOf('lsn'))).toEqual([])
})

test('each text has its own addresses, and no theme has the name of a text', () => {
  expect([themesPage('vsn'), themesPage('vsn', 'avatars'), themesPage('lsn'), themesPage('lsn', 'form')]).toEqual(['#/names', '#/names/avatars', '#/names/lsn', '#/names/lsn/form'])
  expect((vsn as ThemeFile).themes.filter(({ id }) => hasThemes(id))).toEqual([])
})
