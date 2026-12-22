import { beforeAll, expect, test } from 'vitest'
import { fetchAll } from '../../app/lib/chapters'
import { findText, texts } from '../../app/lib/text'
import { weights } from '../../tools/newtext/metre'

beforeAll(async () => void (await fetchAll()))

/** Beats of a line: one for a light syllable and two for a heavy one. */
const beats = (line: string) => [...weights(line)].reduce((sum, weight) => sum + (weight === 'G' ? 2 : 1), 0)

/** Three lines are a beat longer in every copy that was compared. */
const LONGER = [
  'śrījayadevakaveridaṃ kurute mudame',
  'caraṇakamalagaladalaktakasiktamidaṃ tava hṛdayamudāram',
  'sajalanalinīdalaśītalaśayane',
]

test('every stanza of a song keeps the same beat, line by line', () => {
  for (const { id, verses } of texts.flatMap((text) => text.sections)) {
    const stanzas = verses.filter((verse) => verse.metre === 'song' && !verse.metreNote)
    for (const verse of stanzas) {
      const first = stanzas.find(({ song }) => song === verse.song)!
      verse.lines.forEach(({ printed }, i) => {
        if (!LONGER.includes(printed)) expect(beats(printed), `${id}, ${verse.id}: ${printed}`).toBe(beats(first.lines[i]!.printed))
      })
    }
  }
})

test('the Gīta Govinda has its twelve cantos, 24 songs and 286 verses', () => {
  const { sections, verses } = findText('gita-govinda')!
  expect(sections).toHaveLength(12)
  expect(verses).toHaveLength(286)
  expect([...new Set(verses.flatMap(({ song }) => song ?? []))]).toEqual(Array.from({ length: 24 }, (_, i) => i + 1))
})
