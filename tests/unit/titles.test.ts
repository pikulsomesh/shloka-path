import { expect, test } from 'vitest'
import { texts } from '../../app/lib/text'
import { catalog } from '../../app/player/source'
import { path, titleOf } from '../../app/progress/verses'

test('no two levels or verses share a title when there are several lists of names', () => {
  const levels = path.map((level) => level.title)
  expect(new Set(levels).size).toBe(levels.length)
  const names = texts.flatMap((text) => text.verses.filter((verse) => verse.section === 'names').map(titleOf))
  expect(new Set(names).size).toBe(names.length)
})

test('Listen keeps each list of names in a section of its own', () => {
  const sectionsOf = (id: string) => new Set(catalog.items.filter((item) => item.verse.id.startsWith(`${id}-names-`)).map((item) => item.verse.section))
  expect([...sectionsOf('vsn')]).toEqual(['The thousand names'])
  expect([...sectionsOf('lsn')]).toEqual(['Lalitā Sahasranāma, The thousand names'])
})
