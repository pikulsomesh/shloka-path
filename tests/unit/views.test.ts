import { afterEach, expect, test, vi } from 'vitest'
import { savedView, saveView } from '../../app/ekadashi/saved'
import { copyOfText } from '../../app/download/from-text'
import { lettersOf } from '../../app/download/copy'
import { readSettings } from '../../app/lib/settings.svelte'
import { findText } from '../../app/lib/text'
import { oneView, verseChoice, viewsOf } from '../../app/reader/views'

afterEach(() => vi.unstubAllGlobals())

test('both shows the printed verse first, and nothing twice that has no breaks', () => {
  const split = { printed: 'naraśārdūla', easy: 'nara-śārdūla' }
  const plain = { printed: 'govinda', easy: 'govinda' }
  expect(viewsOf('both', [plain, split])).toEqual(['printed', 'easy'])
  expect(viewsOf('both', [plain])).toEqual(['printed'])
  expect(viewsOf('easy', [split])).toEqual(['easy'])
  expect(verseChoice('meaning')).toBe('easy')
  expect(oneView('both')).toBe('easy')
})

test('the choice is remembered, also for the Ekadashi reading', () => {
  expect(readSettings('{"view":"both"}').view).toBe('both')
  const kept = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => kept.set(key, value), removeItem: (key: string) => kept.delete(key) })
  saveView('both')
  expect(savedView()).toBe('both')
})

test('a download with both has the whole printed verse, then the verse in pieces', async () => {
  const text = findText('venkatesha-suprabhatam')!
  const copy = copyOfText(text, text.sections, text.title, { reading: 'both', extra: 'none' }, { verses: {} })
  const second = (await copy.chapters[0]!.load())[1]!.filter(({ kind }) => kind === 'line')
  expect(second.map((block) => lettersOf(block).includes('-'))).toEqual([false, false, true, true])
  expect(second.map((block) => 'apart' in block)).toEqual([false, false, true, false])
  expect(copy.notes.join()).toContain('A hyphen is a place to split')
})
