import { expect, test } from 'vitest'
import { toDevanagari } from '../../app/lib/sanskrit'
import { texts } from '../../app/lib/text'
import list from '../../tools/pieces/pieces.json'

const verses = new Map(texts.flatMap((text) => text.verses).map((verse) => [verse.id, verse]))
const manifest = Object.values(
  import.meta.glob<{ id: string; text: string; options: { voice: string; src: string }[] }[]>('../../content/audio/comparisons.json', { eager: true, import: 'comparisons' }),
).flat()

test('the 20 pieces for comparing voices are words of the current text', () => {
  expect(new Set(list.pieces.map((piece) => piece.id)).size).toBe(20)
  for (const { id, verse, line, text, devanagari } of list.pieces) {
    expect(` ${verses.get(verse)?.lines[line]?.printed} `, id).toContain(` ${text} `)
    expect(toDevanagari(text), id).toBe(devanagari)
  }
})

test('each published comparison has both voices and the current wording', () => {
  for (const { id, text, options } of manifest) {
    expect(text, id).toBe(list.pieces.find((piece) => piece.id === id)?.text)
    expect(options.map(({ voice, src }) => [voice, src])).toEqual(['vagdhenu', 'ninada'].map((voice) => [voice, `audio/${id}-${voice}.mp3`]))
  }
})
