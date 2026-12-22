import { expect, test } from 'vitest'
import file from '../../content/traditions/vsn.json'
import { commentaryOn, names } from '../../app/lib/text'

test('each compared name exists, once and in order, and the second commentary is printed for it', async () => {
  const numbers = file.names.map(({ n }) => n)
  expect(numbers).toEqual([...new Set(numbers)].sort((a, b) => a - b))
  for (const n of numbers) expect((await commentaryOn(names[n - 1]!)).vyakhya, String(n)).toBeTruthy()
})

test('each side is one or two short sentences, and they differ', () => {
  for (const { n, shankara, vyakhya } of file.names) {
    expect(shankara, String(n)).not.toBe(vyakhya)
    for (const text of [shankara, vyakhya]) {
      expect(text, String(n)).toMatch(/^[\p{Lu}“].*[.”]$/u)
      expect(text.length, String(n)).toBeLessThan(130)
    }
  }
})

test('another reading of the name is said, not hidden', () => {
  for (const { n, vyakhya } of file.names)
    if (/It reads/.test(vyakhya)) expect(vyakhya, String(n)).toMatch(/^It reads the name as a\S+: /)
})

test('the comparisons stay marked as unreviewed until Somesh approves them', () => {
  expect(file.review).toBe('unreviewed')
})
