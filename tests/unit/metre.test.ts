import { expect, test } from 'vitest'
import { dandaAfter, METRES } from '../../app/lib/metre'
import type { Line } from '../../content/types'

const verse = (metre: string, ...syllables: number[]) => ({
  metre,
  lines: syllables.map((count) => ({ printed: 'ka'.repeat(count) }) as Line),
})
const marks = (item: ReturnType<typeof verse>) => item.lines.map((_, i) => dandaAfter(item, i))

test('puts daṇḍas at half verses, however the lines are set', () => {
  expect(marks(verse('anushtubh', 16, 16))).toEqual(['।', '॥'])
  expect(marks(verse('anushtubh', 16, 17))).toEqual(['।', '॥'])
  expect(marks(verse('anushtubh', 16, 16, 16))).toEqual(['।', '।', '॥'])
  const quarter = METRES.sragdhara!
  expect(marks(verse('sragdhara', quarter, quarter, quarter, quarter))).toEqual(['', '।', '', '॥'])
  expect(marks(verse('prose', 30))).toEqual(['।'])
  expect(marks(verse('names', 7, 16, 9))).toEqual(['।', '।', '॥'])
})
