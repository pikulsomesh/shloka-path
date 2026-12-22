import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { texts } from '../../app/lib/text'
import { readChapter } from '../../tools/books/format'
import { weights } from '../../tools/newtext/metre'

/** Beats of a line: one for a light syllable and two for a heavy one. */
const beats = (line: string) => [...weights(line)].reduce((sum, weight) => sum + (weight === 'G' ? 2 : 1), 0)

test('every stanza of a song keeps the same beat, line by line', () => {
  for (const section of texts.flatMap((text) => text.sections)) {
    const stanzas = section.verses.filter((verse) => verse.metre === 'song' && !verse.metreNote)
    for (const verse of stanzas) expect(verse.lines.map((line) => beats(line.printed)), verse.id).toEqual(stanzas[0]!.lines.map((line) => beats(line.printed)))
  }
})

/** Three lines are a beat longer in every copy that was compared. */
const LONGER = [
  'śrījayadevakaveridaṃ kurute mudame',
  'vapuranuharati tava smarasaṅgarakharanakharakṣatarekham',
  'sajalanalinīdalaśītalaśayane',
]

test('the 24 songs of the Gīta Govinda keep their beat', () => {
  const folder = new URL('../../content/books/gita-govinda/canto/', import.meta.url)
  const songs = new Map<string, string[][]>()
  for (const file of readdirSync(folder))
    for (const { kind, prose, lines } of readChapter(readFileSync(new URL(file, folder), 'utf8')))
      if (kind && !prose) songs.set(kind, [...(songs.get(kind) ?? []), lines])
  expect(songs.size).toBe(24)
  for (const [song, stanzas] of songs)
    for (const lines of stanzas)
      lines.forEach((line, i) => {
        if (!LONGER.includes(line)) expect(beats(line), `${song}: ${line}`).toBe(beats(stanzas[0]![i]!))
      })
})
