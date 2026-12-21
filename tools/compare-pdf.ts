// Lists where our printed lines differ from the reading PDF. The PDF is never stored here, so run this by hand:
//   pdftotext -layout vishnusahasranaamam.pdf vsn.txt
//   node tools/compare-pdf.ts vsn.txt > docs/variants.md
import { readFileSync } from 'node:fs'
import { comparable } from './sandhi.ts'

const text = readFileSync(process.argv[2]!, 'utf8')
const start = text.indexOf('nāmasahasraprārambhaḥ')
if (start < 0) throw new Error('This does not look like the text of the PDF')

// Verses end in "Á Á 12 Á Á" and half verses in "Á", which is how the danda comes out of the PDF.
const pdf = new Map<number, string[]>()
let lines: string[] = []
for (const raw of text.slice(start).split('\n').slice(1)) {
  const row = raw.trim()
  if (!row || /prapatti|Kidāmbi|śrī viṣṇusahasranāmastōtram/.test(row)) continue
  lines.push(row.replace(/[\sÁ\d]+$/, '').replace(/^ōṃ /, ''))
  const number = /Á Á\s+(\d+)\s+Á Á$/.exec(row)?.[1]
  if (!number) continue
  if (pdf.has(Number(number))) break
  pdf.set(Number(number), lines)
  lines = []
}

const plain = (line: string) => line.normalize('NFC').replaceAll('ē', 'e').replaceAll('ō', 'o')
/** Spellings of the same sounds: ḻ for l, a hiss for ḥ before a hiss, and optional joining across a pause. */
const sameSound = (line: string) =>
  comparable(line.replaceAll('ḻ', 'l').replace(/ḥ\s*(?=[sśṣ])/g, '=').replace(/(s|ś|ṣ)\s*(?=\1)/g, '='))

const ours: { n: number; lines: { roman: string }[] }[] = JSON.parse(
  readFileSync(new URL('../content/sources/vsn-name-verses.json', import.meta.url), 'utf8'),
)

const wording: string[] = []
const spelling: number[] = []
for (const verse of ours) {
  const theirs = pdf.get(verse.n)
  if (!theirs) {
    wording.push(`| ${verse.n} | (whole verse) | not found | |`)
    continue
  }
  const printed = verse.lines.map((line) => line.roman)
  // The PDF sets a few verses on four lines instead of two.
  if (theirs.length === printed.length * 2) theirs.splice(0, 4, theirs.slice(0, 2).join(' '), theirs.slice(2).join(' '))
  if (theirs.length !== printed.length) throw new Error(`Verse ${verse.n} has ${theirs.length} lines in the PDF`)
  printed.forEach((line, i) => {
    const other = plain(theirs[i]!)
    if (sameSound(line) !== sameSound(other)) wording.push(`| ${verse.n} | ${line} | ${other} |`)
    else if (comparable(line) !== comparable(other)) spelling.push(verse.n)
  })
}

console.log(`# Differences from the reading PDF

The app's printed text comes from the open data. This page lists where it differs from the Prapatti PDF, for the 107 name verses. It is written by \`tools/compare-pdf.ts\`. Differences in ē and ō, and in spaces, are left out.

## Different sounds

Some are different readings. Others only show whether a word is joined to the next one or left separate, such as mantraḥ candrāṃśuḥ for mantraścandrāṃśuḥ.

| Verse | In the app | In the PDF |
|---|---|---|
${wording.join('\n')}

## Same sounds, spelled differently

The PDF writes ḻ for some l sounds, and joins a final ḥ to a following s, ś or ṣ. This happens in verses ${[...new Set(spelling)].join(', ')}.`)
