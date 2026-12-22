import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { afterEach, expect, test } from 'vitest'
import { lettersOf, type Copy } from '../../../app/download/copy'
import { makeEpub } from '../../../app/download/epub'
import { Fonts } from '../../../app/download/fonts'
import { copyOfText, type Choices } from '../../../app/download/from-text'
import { titleInScript } from '../../../app/download/lines'
import { makePdf } from '../../../app/download/pdf'
import { Shaper } from '../../../app/download/shaping'
import { meaningsOf } from '../../../app/lib/meanings'
import { scripts, type Script } from '../../../app/lib/scripts'
import { settings } from '../../../app/lib/settings.svelte'
import { findText, texts } from '../../../app/lib/text'

const fetcher = async (url: string): Promise<ArrayBuffer> => {
  const file = readFileSync(url.replace(/^\/(shloka-path\/)?/, '').replace(/\?.*/, ''))
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer
}
const copyOf = async (id: string, choices: Choices) => {
  const text = findText(id)!
  return copyOfText(text, text.sections, text.title, choices, await meaningsOf(id))
}
afterEach(() => { settings.script = 'roman' })

test.for(Object.keys(scripts) as Script[])('every letter of every text in %s has a typeface in the file', async (script) => {
  settings.script = script
  const fonts = new Fonts(fetcher)
  const shaper = new Shaper()
  await fonts.need('a')
  const lines: string[] = []
  for (const { id } of texts) {
    const copy = await copyOf(id, { reading: 'easy', extra: 'word' })
    lines.push(copy.title, copy.titleInScript ?? '', ...copy.notes, ...copy.credits)
    for (const { title, load } of copy.chapters) lines.push(title, ...(await load()).flat().map(lettersOf))
  }
  await fonts.need(lines.join(''))
  for (const font of fonts.files) shaper.add(font)
  for (const line of lines) for (const word of line.split(' ')) shaper.shape(word)
  expect([...shaper.missing]).toEqual([])
})

test('a PDF is well formed, holds its typefaces and says what was written', async () => {
  settings.script = 'odia'
  const pdf = await makePdf(await copyOf('madhurashtakam', { reading: 'printed', extra: 'verse' }), { letters: 14, paper: 'a5' }, {}, fetcher)
  const data = Buffer.from(await pdf.arrayBuffer())
  const text = data.toString('latin1')
  // Every row of the table points at the object it names.
  const start = Number(/startxref\n(\d+)/.exec(text)![1])
  const rows = [...text.slice(start).matchAll(/^(\d{10}) 00000 n/gm)].map(([, offset]) => Number(offset))
  expect(rows.length).toBeGreaterThan(10)
  rows.forEach((offset, i) => expect(text.slice(offset, offset + 12)).toMatch(new RegExp(`^${i + 1} 0 obj`)))
  expect(text).toContain('SHLOKA+NotoSerifOriya')
  expect(text).toContain('/MediaBox [0 0 419.53 595.28]')
  const pages = [...text.matchAll(/\/Contents (\d+) 0 R/g)].map(([, id]) => {
    const from = data.indexOf('stream\n', rows[Number(id) - 1]) + 7
    return inflateSync(data.subarray(from)).toString('latin1')
  })
  const said = pages.join('').matchAll(/ActualText <feff([\da-f]+)>/g)
  const words = [...said].map(([, code]) => code!.match(/.{4}/g)!.map((one) => String.fromCharCode(parseInt(one, 16))).join('')).join(' ')
  expect(words).toContain('ଅଧରଂ ମଧୁରଂ ବଦନଂ ମଧୁରଂ')
})

test('an e-book starts with its type, and holds the typeface of the script', async () => {
  settings.script = 'telugu'
  const epub = Buffer.from(await (await makeEpub(await copyOf('gita', { reading: 'easy', extra: 'none' }), {}, fetcher)).arrayBuffer()).toString('latin1')
  expect(epub.slice(30, 58)).toBe('mimetypeapplication/epub+zip')
  expect(epub).toContain('book/fonts/2.ttf')
})

test('a file can be cancelled', async () => {
  const work = new AbortController()
  const copy: Copy = { ...(await copyOf('madhurashtakam', { reading: 'easy', extra: 'none' })), chapters: [{ title: 'x', load: async () => { work.abort(); return [[{ kind: 'note', lang: 'en', text: 'x' }]] } }] }
  await expect(makePdf(copy, { letters: 14, paper: 'a4' }, { signal: work.signal }, fetcher)).rejects.toThrow()
})

test('every file says what is unreviewed, and names its source and licence', async () => {
  for (const text of texts) {
    const copy = await copyOf(text.id, { reading: 'easy', extra: 'verse' })
    expect(copy.unreviewed).toBe('Unreviewed')
    expect(copy.notes[0]).toMatch(/^Unreviewed\. /)
    expect(copy.credits[0]).toContain(text.source)
    expect(copy.credits[0]).toContain(text.licence)
  }
})

test('a title is written in the script only when all of it is Sanskrit', () => {
  settings.script = 'odia'
  expect(titleInScript('Viṣṇu Sahasranāma')).toBe('ବିଷ୍ଣୁ ସହସ୍ରନାମ')
  expect(titleInScript('Bhagavad Gītā, chapters 12 and 15')).toBeUndefined()
  expect(titleInScript('Prayers for the day')).toBeUndefined()
})
