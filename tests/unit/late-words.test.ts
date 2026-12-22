import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { Part } from '../../content/types'
import { onlyWords, withoutWords } from '../../tools/late-words'

const part = JSON.parse(readFileSync('content/texts/lalita-trishati/10-opening.json', 'utf8')) as Part

test('what opens late and what opens first are the whole text together', () => {
  const late = onlyWords([part])
  const first = JSON.parse(JSON.stringify(withoutWords(part))) as Part
  expect(JSON.stringify(first)).not.toMatch(/"(words|variants|meaning|meaningSource)":/)
  const whole = first.verses.map((verse) => {
    const { meaning, meaningSource, lines } = late[verse.id]!
    const rest = [...lines]
    const speaker = verse.speaker && { ...verse.speaker, ...rest.shift() }
    return { ...verse, meaning, meaningSource, ...(speaker && { speaker }), lines: verse.lines.map((line, i) => ({ ...line, ...rest[i] })) }
  })
  expect(whole).toEqual(part.verses)
})
