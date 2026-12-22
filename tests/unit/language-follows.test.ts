import { beforeEach, expect, test } from 'vitest'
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
  chooseScript('odia')
  expect(now()).toEqual(['odia', 'hi', 'on'])
  chooseScript('roman')
  expect(settings.meanings).toBe('hi')
})

test('English chosen against the script stays, but English at the start does not hold the language back', () => {
  chooseLanguage('en')
  chooseScript('odia')
  expect(settings.meanings).toBe('or')
  chooseLanguage('en')
  chooseScript('telugu')
  expect(settings.meanings).toBe('en')
})

test('what was saved before the language followed the script', () => {
  const read = (saved: object) => { const { meanings, menus, languageFrom } = readSettings(JSON.stringify(saved)); return [meanings, menus, languageFrom] }
  expect(read({ script: 'odia', meanings: 'en', menus: 'on' })).toEqual(['or', 'off', 'script'])
  expect(read({ script: 'odia', meanings: 'en', menus: 'on', languageFrom: 'reader' })).toEqual(['en', 'on', 'reader'])
  expect(read({ script: 'odia', meanings: 'hi', menus: 'on' })).toEqual(['hi', 'on', 'reader'])
  expect(read({ script: 'devanagari', meanings: 'en' })).toEqual(['en', 'on', 'script'])
})
