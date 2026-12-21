// Copies the names, meanings, commentary and printed verses that we need from a checkout of
// pbommidi/vishnu-sahasra-namam (commit ce9541a4, data under CC BY-SA 4.0):
//   node tools/import-source.mjs ../vishnu-sahasra-namam
// The scanned English is corrected on the way in, see docs/commentary-proofreading.md.
// Its "namavali" forms were cross-checked against sanskritdocuments.org, so they are left out.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { applyCorrections } from './lib/corrections.ts'

const from = process.argv[2]
if (!from) throw new Error('Give the path of the source checkout')
const read = (file) => JSON.parse(readFileSync(join(from, file), 'utf8'))

const commentary = {}
for (const file of readdirSync(join(from, 'data/commentary')))
  if (file.startsWith('shankara-')) Object.assign(commentary, read(`data/commentary/${file}`))

const names = read('data/namas.json').map(({ n, shloka, dev, iast, meaning }) => {
  const corrected = applyCorrections('shankara', String(n), commentary[n])
  return {
    n,
    verse: shloka,
    devanagari: dev,
    roman: iast[0].toLowerCase() + iast.slice(1),
    meaning: applyCorrections('meaning', String(n), meaning.en),
    ...(meaning.enSource === 'sastry-heading' ? {} : { meaningSource: meaning.enSource }),
    ...(corrected ? { commentary: corrected } : {}),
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

const write = (file, items) => writeFileSync(file, `[\n${items.map((item) => JSON.stringify(item)).join(',\n')}\n]\n`)
write('content/texts/vsn/names.data.json', names)
write('content/sources/vsn-name-verses.json', verses)
console.log(`${names.length} names, ${verses.length} verses`)
