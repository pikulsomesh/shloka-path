import { expect, test } from 'vitest'
import { readSettings } from '../../app/lib/settings.svelte'

const start = { script: 'roman', longEO: false }

test('starts in Roman with plain e and o', () => {
  expect(readSettings(null)).toEqual(start)
})

test('keeps good values and replaces damaged ones', () => {
  expect(readSettings('{"script":"devanagari","longEO":true}')).toEqual({ script: 'devanagari', longEO: true })
  expect(readSettings('{"script":"klingon","longEO":true}')).toEqual({ ...start, longEO: true })
  for (const saved of ['', 'not json', 'null', '7', '[]']) expect(readSettings(saved)).toEqual(start)
})
