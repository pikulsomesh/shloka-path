// Copies the names, meanings, commentary and printed verses that we need from a checkout of
// pbommidi/vishnu-sahasra-namam (commit ce9541a4, data under CC BY-SA 4.0):
//   node tools/import-source.mjs ../vishnu-sahasra-namam
// The scanned English is corrected on the way in, see docs/commentary-proofreading.md.
// Its "namavali" forms were cross-checked against sanskritdocuments.org, so they are left out.
//
// Never edit names.data.json by hand. Change content/sources/vsn-readings.json for another reading,
// vsn-meaning-edits.json for the meaning of a whole verse, vsn-name-meaning-edits.json for a name's short meaning, or content/corrections/sastry.json for a scanning mistake.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { toDevanagari } from '../app/lib/sanskrit.ts'
import { applyCorrections, correctedIds } from './lib/corrections.ts'

const from = process.argv[2]
if (!from) throw new Error('Give the path of the source checkout')
const load = (file) => JSON.parse(readFileSync(file, 'utf8'))
const read = (file) => load(join(from, file))

/** Corrects every text of one kind, and adds the few that only the corrections have. */
const corrected = (kind, texts) =>
  Object.fromEntries(
    [...new Set([...Object.keys(texts), ...correctedIds(kind)])].map((id) => [id, applyCorrections(kind, id, texts[id])]).filter(([, text]) => text),
  )
const chunks = (kind) => {
  const texts = {}
  for (const file of readdirSync(join(from, 'data/commentary')))
    if (file.startsWith(`${kind}-`)) Object.assign(texts, read(`data/commentary/${file}`))
  return corrected(kind, texts)
}
const commentary = chunks('shankara')
const vyakhya = chunks('vyakhya')

const readings = new Map(
  load('content/sources/vsn-readings.json').flatMap(({ names = [] }) => names).map((reading) => [reading.name, reading]),
)

// Sastry's short meanings that do not fit the word. Ours replace them, and the file keeps his.
const meaningEdits = new Map(load('content/sources/vsn-name-meaning-edits.json').map((edit) => [edit.name, edit]))

const names = read('data/namas.json').map(({ n, shloka, dev, iast, meaning }) => {
  const reading = readings.get(n)
  // Standing alone, a final d is t: vedavit, not vedavid.
  const source = (iast[0].toLowerCase() + iast.slice(1)).replace(/d$/, 't')
  const roman = reading?.printed ?? source
  const scanned = applyCorrections('meaning', String(n), meaning.en)
  const edit = meaningEdits.get(n)
  if (edit && edit.from !== scanned) throw new Error(`Name ${n} now has the meaning "${scanned}", not "${edit.from}"`)
  const given = {
    meaning: edit?.to ?? scanned,
    ...(edit ? { meaningSource: 'editorial' } : meaning.enSource === 'sastry-heading' ? {} : { meaningSource: meaning.enSource }),
  }
  return {
    n,
    verse: shloka,
    devanagari: roman === iast[0].toLowerCase() + iast.slice(1) ? dev : toDevanagari(roman),
    roman,
    ...(reading?.meaning
      ? { meaning: reading.meaning, meaningSource: 'editorial', other: { roman: reading.source, ...given } }
      : given),
    ...(commentary[n] ? { commentary: commentary[n] } : {}),
    ...(vyakhya[n] ? { vyakhya: vyakhya[n] } : {}),
  }
})

const verses = read('data/shlokas.json').map(({ n, dev, iast, tokens }) => {
  const lines = [[]]
  for (const { d, n: numbers = [] } of tokens) {
    if (d === '\n') lines.push([])
    else if (!/^[।॥]+$/.test(d)) lines.at(-1).push(numbers)
  }
  const clean = (text) => text.split('\n').map((line) => line.replace(/\s*[|।॥]+\s*$/, ''))
  const roman = clean(iast)
  return { n, lines: clean(dev).map((devanagari, i) => ({ devanagari, roman: roman[i], names: lines[i] })) }
})

// Meanings and commentary of the verses that are not lists of names, by our ids, which follow the PDF's numbers.
const places = {
  invocation: (n) => `vsn-prayers-${n}`,
  purva: (n) => `vsn-dialogue-${n - 6}`,
  dhyana: (n) => `vsn-dhyana-${n}`,
  uttara: (n) => (n <= 22 ? `vsn-phalashruti-${n}` : `vsn-closing-${n - 22}`),
  stotram: (n) => `vsn-vanamali-${n - 107}`,
}
const about = {}
for (const [key, { en }] of Object.entries(read('content/stotram-meanings.json'))) {
  if (key.startsWith('_')) continue
  const [section, n] = key.split(':')
  about[places[section](Number(n))] = { meaning: en, meaningSource: 'open data' }
}
for (const [id, meaning] of Object.entries(load('content/sources/vsn-meaning-edits.json')))
  about[id] = { meaning, meaningSource: 'editorial' }
for (const [key, text] of Object.entries(corrected('stotram', read('data/commentary/stotram-sastry.json')))) {
  const n = Number(key.split('.')[2])
  about[n <= 13 ? `vsn-dialogue-${n}` : `vsn-phalashruti-${n - 120}`].commentary = text
}

const write = (file, items) => writeFileSync(file, `[\n${items.map((item) => JSON.stringify(item)).join(',\n')}\n]\n`)
write('content/texts/vsn/names.data.json', names)
write('content/sources/vsn-name-verses.json', verses)

/** Puts lists of plain texts or numbers on one line, as the part files have them. */
const withShortLists = (json) =>
  json.replace(/\[\n\s+((?:"(?:[^"\\]|\\.)*"|\d+)(?:,\n\s+(?:"(?:[^"\\]|\\.)*"|\d+))*)\n\s+\]/g, (_, items) => `[${items.replace(/,\n\s+/g, ', ')}]`)

// The part files belong to whoever writes the breaks. This only fills in the three fields that come from here.
const missing = new Set(Object.keys(about))
const folder = 'content/texts/vsn'
for (const file of readdirSync(folder).filter((name) => /^[13]0-.*\.json$/.test(name))) {
  const part = load(join(folder, file))
  part.verses = part.verses.map((verse) => {
    if (!about[verse.id]) return verse
    missing.delete(verse.id)
    const { lines, review, ...rest } = { ...verse, ...about[verse.id] }
    return { ...rest, lines, review }
  })
  writeFileSync(join(folder, file), withShortLists(JSON.stringify(part, null, 2)) + '\n')
}
console.log(`${names.length} names, ${verses.length} verses`)
if (missing.size) console.log(`Not in the text yet, so their meanings are left out: ${[...missing].join(', ')}`)
