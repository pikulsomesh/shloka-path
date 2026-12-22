// Writes docs/variants.md from content/sources/vsn-readings.json. Run: node tools/variants-doc.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Reading } from './readings.ts'

const headings: Record<Reading['kind'], [string, string]> = {
  word: ['Different words', 'The two sources have different words here, so the sound or the sense changes. We print the PDF’s word.'],
  order: ['Different order', 'We print the PDF’s order. The names keep the numbers they have in the source, so the numbers are out of order here.'],
  division: ['Same sound, different division', 'After e or o a first a is dropped, and two vowels can merge, so the ear cannot tell these apart. We print the PDF’s division.'],
  spelling: ['Spelling', 'The words are the same.'],
  spacing: ['Spacing', 'The letters are the same and only the spaces differ.'],
  names: ['Name list and verse', 'Here the source’s list of names differs from its own verse.'],
}

export function variantsDoc(readings: Reading[]): string {
  const out = [
    '# Differences between the sources',
    '',
    'Made by `tools/variants-doc.ts` from `content/sources/vsn-readings.json`. Edit that file, not this one.',
    '',
    'All 107 name verses were compared, word by word, between the open source text ([pbommidi/vishnu-sahasra-namam](https://github.com/pbommidi/vishnu-sahasra-namam), commit `ce9541a4`) and the Prapatti PDF.',
    '',
    '- **We print the PDF’s wording.** The project uses it as the guide for wording and order.',
    '- **The commentary explains the other reading in many of these places**, because it follows Śaṅkara. The app shows both forms.',
    '- **Spelling follows the usual standard.** The PDF often writes amṛtaśśāśvataḥ or pauses between words (viṣṇuḥ vṛṣaparvā). We write amṛtaḥ śāśvataḥ and join the words (viṣṇurvṛṣaparvā). Those places are not listed.',
    '- **Verse 7 is still open.** The PDF has trikakuddhāma and the source has trikakubdhāma, which we print. They sound different and come from two words, kakud, "peak", and kakubh, "region". Somesh decides which one to chant.',
    '- Meanings given for the PDF’s readings are ours and unreviewed.',
    '',
    'Verses 54 and 92 have 17 syllables in their second line in both sources, so that is not an error. Verse 43 only looked too long because the source prints two readings in one line.',
  ]
  for (const kind of Object.keys(headings) as Reading['kind'][]) {
    const [title, intro] = headings[kind]
    const rows = readings.filter((v) => v.kind === kind)
    if (!rows.length) continue
    out.push('', `## ${title}`, '', intro, '', '| Verse | We print | The source has | Note |', '|---|---|---|---|')
    for (const v of rows) out.push(`| ${v.verse} | ${v.printed} | ${v.source} | ${v.note} |`)
  }
  return out.join('\n') + '\n'
}

const root = new URL('../', import.meta.url)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const readings = JSON.parse(readFileSync(new URL('content/sources/vsn-readings.json', root), 'utf8'))
  writeFileSync(new URL('docs/variants.md', root), variantsDoc(readings))
}
