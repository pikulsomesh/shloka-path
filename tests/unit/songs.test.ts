import { expect, test } from 'vitest'
import { texts } from '../../app/lib/text'
import { weights } from '../../tools/newtext/metre'

/** Beats of a line: one for a light syllable and two for a heavy one. */
const beats = (line: string) => [...weights(line)].reduce((sum, weight) => sum + (weight === 'G' ? 2 : 1), 0)

test('every stanza of a song keeps the same beat, line by line', () => {
  for (const section of texts.flatMap((text) => text.sections)) {
    const stanzas = section.verses.filter((verse) => verse.metre === 'song' && !verse.metreNote)
    for (const verse of stanzas) expect(verse.lines.map((line) => beats(line.printed)), verse.id).toEqual(stanzas[0]!.lines.map((line) => beats(line.printed)))
  }
})
