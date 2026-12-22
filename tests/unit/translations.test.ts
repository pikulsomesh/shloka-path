import { existsSync, readdirSync } from 'node:fs'
import { expect, test } from 'vitest'
import { fingerprint } from '../../app/meanings/fingerprint'
import { languages } from '../../app/meanings/languages'
import { scripts } from '../../app/lib/scripts'
import { englishOf, textIds, translationsOf } from '../../tools/translations'

const others = readdirSync('content/meanings').filter((language) => language !== 'en')

test('every language on offer has translations, and the other way round', () => {
  expect(others.sort()).toEqual(Object.keys(languages).filter((language) => language !== 'en').sort())
})

test.each(others)('%s: every translation belongs to an English text and uses its own letters', (language) => {
  const own = scripts[languages[language as keyof typeof languages].script].own.codePointAt(0)! & ~0x7f
  for (const text of textIds().filter((id) => existsSync(`content/meanings/${language}/${id}.json`))) {
    const { verses, names, words } = translationsOf(language, text)
    const known = new Set(englishOf(text).map(({ kind, key, field }) => `${kind} ${key} ${field}`))
    const given: [string, string][] = Object.entries(words).map(([key, value]) => [`words ${key} meaning`, value])
    for (const [kind, entries] of Object.entries({ verses, names })) {
      for (const [key, { of, ...fields }] of Object.entries(entries)) {
        expect(Object.keys(of).sort(), key).toEqual(Object.keys(fields).sort())
        for (const [field, value] of Object.entries(fields)) given.push([`${kind} ${key} ${field}`, value!])
      }
    }
    expect(given.length).toBeGreaterThan(0)
    for (const [id, value] of given) {
      // Wording may change in English before it is translated again, but a verse or name never goes away.
      if (!id.startsWith('words')) expect(known.has(id), id).toBe(true)
      expect(value, id).toBe(value.trim())
      const foreign = [...value].filter((letter) => /\p{L}/u.test(letter) && (letter.codePointAt(0)! & ~0x7f) !== own)
      expect(foreign, `${id}: ${value}`).toEqual([])
    }
  }
})

test('a fingerprint changes with the text', () => {
  expect(fingerprint('The universe')).toBe(fingerprint('The universe'))
  expect(fingerprint('The universe')).not.toBe(fingerprint('The universe.'))
})
