import { expect, test } from 'vitest'
import { texts } from '../../app/lib/text'
import { origins } from '../../app/prayers/origins'

test('every daily prayer has a meaning and says where it comes from', () => {
  const { verses } = texts.find(({ id }) => id === 'prayers')!
  expect(Object.keys(origins)).toEqual(verses.map(({ id }) => id))
  for (const { id, meaning } of verses) expect(meaning, id).toBeTruthy()
})
