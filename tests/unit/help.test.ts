import { expect, test } from 'vitest'
import { letterGroups, plainLetters } from '../../app/help/letters'
import { toSounds } from '../../app/lib/sanskrit'
import { texts } from '../../app/lib/text'
import source from '../../content/sources/vsn-name-verses.json'

const letters = letterGroups.flatMap((group) => group.letters)

test('the key covers every letter in the texts', () => {
  const known = new Set([...letters.map(({ letter }) => letter), ...plainLetters, '’', ' '])
  const used = new Set(texts.flatMap((text) => text.verses.flatMap((verse) => verse.lines.flatMap((line) => toSounds(line.printed)))))
  expect([...used].filter((sound) => !known.has(sound))).toEqual([])
})

test('examples come from the name verses and contain their letter', () => {
  const words = new Set(source.flatMap((verse) => verse.lines.flatMap((line) => line.roman.split(' '))))
  for (const { letter, example } of letters) {
    if (!example) continue
    expect(words.has(example), example).toBe(true)
    const sounds = toSounds(example).join(' ')
    expect(` ${sounds} `, example).toContain(` ${toSounds(letter).join(' ')} `)
  }
})

test('the three views in the guide match verse 1', () => {
  const line = texts[0]!.verses.find(({ id }) => id === 'vsn-names-1')!.lines[0]!
  expect(line.printed.split(' ')[1]).toBe('viṣṇurvaṣaṭkāro')
  expect(line.easy.split(' ')[1]).toBe('viṣṇur-vaṣaṭ-kāro')
  expect(line.words.filter((word) => word.at.includes(1)).map((word) => word.parts.join(' + '))).toEqual(['viṣṇuḥ', 'vaṣaṭ + kāraḥ'])
})
