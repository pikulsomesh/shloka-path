import { describe, expect, test } from 'vitest'
import { texts } from '../../app/lib/text'
import { countSyllables, toDevanagari, toSounds } from '../../app/lib/sanskrit'
import { changedSounds, firstSyllable, markLine, runsToHtml } from '../../app/reader/marks'

const lines = texts.flatMap(({ verses }) => verses.flatMap((verse) => verse.lines.map((line) => ({ verse, line }))))
const lineOf = (id: string, line: number) => lines.find(({ verse, line: l }) => verse.id === id && verse.lines[line] === l)!.line
const text = (quarters: ReturnType<typeof markLine>) => quarters.map((q) => q.map((piece) => piece.runs.map((run) => run.roman).join('')).join(' '))

test('marks only the sounds that changed where words meet', () => {
  const line = lineOf('vsn-names-2', 1)
  const sounds = toSounds(line.printed.replaceAll(' ', ''))
  const shown = sounds.map((sound, i) => (changedSounds(line).has(i) ? `[${sound}]` : sound)).join('')
  expect(shown).toBe('avyayaḥpuruṣaḥsākṣīkṣetrajñ[o][’]kṣar[a]evaca')
})

test('leaves a final m written as ṃ unmarked', () => {
  const marked = markLine(lineOf('vsn-names-1', 0), 'easy', 'anushtubh', 'roman').flat().flatMap((piece) => piece.runs)
  expect(marked.filter((run) => run.changed).map((run) => run.roman)).toEqual(['r', 'o'])
})

test('underlines long vowels, with e and o among them', () => {
  const long = markLine(lineOf('vsn-names-3', 0), 'easy', 'anushtubh', 'roman').flat().flatMap((piece) => piece.runs)
  expect(long.filter((run) => run.long).map((run) => run.roman)).toEqual(['o', 'o', 'o', 'ā', 'e', 'ā', 'ā', 'e'])
})

describe.each(['easy', 'printed'] as const)('%s', (view) => {
  test.each(['roman', 'devanagari'] as const)('keeps every letter and breaks after the first quarter (%s)', (script) => {
    for (const { verse, line } of lines) {
      const quarters = markLine(line, view, verse.metre, script)
      const [first] = text(quarters)
      expect(text(quarters).join(' ').replace(/- /g, '-').replaceAll(' ', ''), verse.id).toBe(line[view].replaceAll(' ', ''))
      if (quarters.length > 1 && verse.metre === 'anushtubh') expect(countSyllables(first!), verse.id).toBe(8)
      // Drawing the pieces one by one must give the same Devanagari as the whole word.
      if (script === 'devanagari') {
        for (const piece of quarters.flat()) {
          const drawn = piece.runs.map((run) => toDevanagari(run.roman)).join('')
          expect(drawn, verse.id).toBe(piece.runs.map((run) => run.roman).join('').split('-').map(toDevanagari).join('-'))
        }
      }
    }
  })
})

test('finds the first syllable of a word', () => {
  const starts = markLine(lineOf('vsn-names-1', 0), 'easy', 'anushtubh', 'roman').flat().map(firstSyllable)
  expect(starts.slice(0, 2)).toEqual(['vi', 'vi'])
  expect(firstSyllable({ at: 0, runs: [{ roman: 's' }, { roman: 'aṃ' }, { roman: '-', gap: true }, { roman: 'bhavo' }] })).toBe('saṃ')
})

test('escapes the text when the marks are drawn, so that a pasted verse cannot add tags', () => {
  const html = runsToHtml([[{ at: 0, runs: [{ roman: '<img src=x onerror="a()">' }, { roman: '&ā', long: true }] }]], 0, 0, (roman) => roman)
  expect(html).toBe('&#60;img src=x onerror=&#34;a()&#34;&#62;<span class="long">&#38;ā</span>')
})
