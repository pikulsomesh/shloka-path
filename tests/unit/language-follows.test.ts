import { beforeEach, expect, test } from 'vitest'
import { languages } from '../../app/meanings/languages'
import { scripts } from '../../app/lib/scripts'
import { chooseLanguage, chooseScript, readSettings, settings } from '../../app/lib/settings.svelte'

beforeEach(() => { Object.assign(settings, readSettings(null)) })
const now = () => [settings.script, settings.meanings, settings.menus]

test('a script brings the meanings in its language, and the menus stay in English', () => {
  chooseScript('odia')
  expect(now()).toEqual(['odia', 'or', 'off'])
  chooseScript('telugu')
  expect(now()).toEqual(['telugu', 'te', 'off'])
  chooseScript('roman')
  expect(now()).toEqual(['roman', 'en', 'on'])
})

test('Devanagari does not mean Hindi', () => {
  chooseScript('devanagari')
  expect(settings.meanings).toBe('en')
})

test('a language that the reader chose stays, with its menus', () => {
  chooseLanguage('hi')
  expect(now()).toEqual(['devanagari', 'hi', 'on'])
  chooseScript('odia')
  expect(now()).toEqual(['odia', 'hi', 'on'])
  chooseScript('roman')
  expect(settings.meanings).toBe('hi')
})

test('English stays once it is chosen, before the script or after it', () => {
  chooseLanguage('en')
  chooseScript('odia')
  expect(now()).toEqual(['odia', 'en', 'on'])
  Object.assign(settings, readSettings(null))
  chooseScript('odia')
  expect(settings.meanings).toBe('or')
  chooseLanguage('en')
  chooseScript('telugu')
  expect(settings.meanings).toBe('en')
})

test('the script goes with the language until the reader chooses another', () => {
  chooseLanguage('or')
  expect(now()).toEqual(['odia', 'or', 'on'])
  chooseLanguage('en')
  expect(now()).toEqual(['roman', 'en', 'on'])
  // English with Odia letters, whichever comes first.
  chooseScript('odia')
  chooseLanguage('en')
  expect(now()).toEqual(['odia', 'en', 'on'])
  chooseLanguage('hi')
  expect(now()).toEqual(['odia', 'hi', 'on'])
  // The letters that belong to the language again: from here they follow it once more.
  chooseScript('devanagari')
  chooseLanguage('ta')
  expect(settings.script).toBe('tamil')
})

test('letters chosen before the script followed the language stay', () => {
  expect(readSettings(JSON.stringify({ script: 'odia', meanings: 'hi', languageFrom: 'reader' })).scriptFrom).toBe('reader')
  expect(readSettings(JSON.stringify({ script: 'devanagari', meanings: 'hi', languageFrom: 'reader' })).scriptFrom).toBe('reader')
  expect(readSettings(JSON.stringify({ script: 'roman', meanings: 'en' })).scriptFrom).toBe('language')
  expect(readSettings(null).scriptFrom).toBe('language')
})

test('what was saved before the language followed the script', () => {
  const read = (saved: object) => { const { meanings, menus, languageFrom } = readSettings(JSON.stringify(saved)); return [meanings, menus, languageFrom] }
  expect(read({ script: 'odia', meanings: 'en', menus: 'on' })).toEqual(['or', 'off', 'script'])
  expect(read({ script: 'odia', meanings: 'en', menus: 'on', languageFrom: 'reader' })).toEqual(['en', 'on', 'reader'])
  expect(read({ script: 'odia', meanings: 'hi', menus: 'on' })).toEqual(['hi', 'on', 'reader'])
  expect(read({ script: 'devanagari', meanings: 'en' })).toEqual(['en', 'on', 'script'])
})

test('letters are listed in the order of the languages', () => {
  expect(Object.keys(scripts)).toEqual(Object.values(languages).map(({ script }) => script))
})
