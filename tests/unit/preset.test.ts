import { beforeEach, expect, test } from 'vitest'
import { linkTo, readPreset, withoutPreset } from '../../app/lib/preset'
import { chooseLanguage, chooseScript, followLink, keepLink, leaveLink, link, ownSettings, readSettings, settings } from '../../app/lib/settings.svelte'

beforeEach(() => {
  keepLink()
  Object.assign(settings, readSettings(null))
})
const shown = () => [settings.script, settings.meanings, settings.menus]
const own = () => { const { script, meanings } = ownSettings(); return [script, meanings] }

test('a link says the same when it is read again', () => {
  const address = linkTo('#/verse/vsn-names-7', { language: 'or', script: 'odia' })
  expect(address).toBe('https://pikulsomesh.github.io/shloka-path/?language=or&script=odia#/verse/vsn-names-7')
  expect(readPreset(new URL(address).search)).toEqual({ language: 'or', script: 'odia' })
  expect(withoutPreset(address)).toBe('https://pikulsomesh.github.io/shloka-path/#/verse/vsn-names-7')
})

test('what the app does not know is left out, and the rest of the link still counts', () => {
  expect(readPreset('')).toEqual({})
  expect(readPreset('?language=xx&script=toString')).toEqual({})
  expect(readPreset('?language=constructor&script=ODIA')).toEqual({ script: 'odia' })
  expect(withoutPreset('https://a.test/?isolated=#/today')).toBeUndefined()
  expect(withoutPreset('https://a.test/?isolated=&language=xx#/today')).toBe('https://a.test/?isolated=#/today')
})

test('somebody new gets what the link asks for, with English kept beside Odia letters', () => {
  followLink({ language: 'en', script: 'odia' }, true)
  expect(shown()).toEqual(['odia', 'en', 'on'])
  expect(own()).toEqual(['odia', 'en'])
  expect(link).toMatchObject({ own: undefined, unsent: true })
  chooseScript('telugu')
  expect(shown()).toEqual(['telugu', 'en', 'on'])
  expect(link.unsent).toBe(false)
})

test('a reader who has chosen keeps their own until they say otherwise', () => {
  chooseLanguage('hi')
  followLink({ language: 'or', script: 'odia' })
  expect(shown()).toEqual(['odia', 'or', 'on'])
  expect(own()).toEqual(['devanagari', 'hi'])
  leaveLink()
  expect(shown()).toEqual(['devanagari', 'hi', 'on'])

  followLink({ language: 'or', script: 'odia' })
  followLink({ language: 'ta', script: 'tamil' }) // A second link does not make the first one theirs.
  expect(own()).toEqual(['devanagari', 'hi'])
  keepLink()
  expect(own()).toEqual(['tamil', 'ta'])
})

test('a link that asks for what the reader has already changes nothing', () => {
  chooseScript('odia')
  followLink({ language: 'or', script: 'odia' })
  expect(link.own).toBeUndefined()
  expect(shown()).toEqual(['odia', 'or', 'off'])
})

test('a choice made while a link is shown is the reader’s own, and the rest of the link is not', () => {
  chooseLanguage('hi')
  followLink({ language: 'or', script: 'odia' })
  chooseScript('devanagari')
  expect(shown()).toEqual(['devanagari', 'or', 'on'])
  expect(own()).toEqual(['devanagari', 'hi'])
  chooseLanguage('ta')
  expect(link.own).toBeUndefined()
  expect(own()).toEqual(['tamil', 'ta']) // The letters of Hindi go with the language, so they follow it.
})
