/** Writes a copy as an e-book (EPUB 3), with an older table of contents beside the new one for older readers. */
import { breather, lettersOf, type Block, type Copy, type Work } from './copy'
import { Fonts, writeTrueType, type Fetcher } from './fonts'
import { Zip } from './zip'

const escape = (text: string): string => text.replace(/[&<>"]/g, (sign) => `&#${sign.charCodeAt(0)};`)
const HEAD = '<?xml version="1.0" encoding="UTF-8"?>\n'

const page = (title: string, lang: string, body: string): string =>
  `${HEAD}<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="${lang}" xml:lang="${lang}">
<head><title>${escape(title)}</title><link rel="stylesheet" type="text/css" href="style.css"/></head>
<body>
${body}
</body>
</html>
`

const says = (lang: string) => `lang="${lang}" xml:lang="${lang}"`

function write(block: Block): string {
  if (block.kind === 'word')
    return `<p class="word">${block.number ? `<span class="n">${block.number}</span> ` : ''}<span ${says(block.lang)}>${escape(block.word)}</span> = <span ${says(block.meaningLang)}>${escape(block.meaning)}</span></p>`
  if (block.kind !== 'line') return `<p class="${block.kind}" ${says(block.lang)}>${escape(block.text)}</p>`
  const quarters = block.quarters.map((words, q) => {
    const text = words
      .map((word) =>
        word
          .map(({ text, gap, long, changed }) => {
            const marks = [gap && 'gap', long && 'long', changed && 'changed'].filter(Boolean).join(' ')
            return marks ? `<span class="${marks}">${escape(text)}</span>` : escape(text)
          })
          .join(''),
      )
      .join(' ')
    const end = q === block.quarters.length - 1 && block.end ? `\u00a0${block.end}` : ''
    return `<span class="quarter">${text}${end}</span>`
  })
  return `<p class="line${block.apart ? ' apart' : ''}" ${says(block.lang)}>${quarters.join(' ')}</p>`
}

const style = (families: string[]): string => `${families
  .map((family, i) => `@font-face { font-family: "${family}"; src: url("fonts/${i}.ttf"); }`)
  .join('\n')}
body { font-family: ${families.map((family) => `"${family}"`).join(', ')}, serif; line-height: 1.5; }
h1 { font-size: 1.7em; font-weight: normal; line-height: 1.35; }
h2 { font-size: 1.35em; font-weight: normal; line-height: 1.4; }
p { margin: 0.4em 0; }
.verse { margin: 0 0 1.2em; page-break-inside: avoid; break-inside: avoid; }
.line { font-size: 1.2em; line-height: 1.75; margin: 0; padding-left: 1em; text-indent: -1em; text-align: left; }
.apart { margin-top: 0.7em; }
.quarter { display: inline-block; text-indent: 0; margin-right: 0.3em; }
.gap { font-weight: bold; }
.long { text-decoration: underline; }
.changed { background-color: #d0ece8; color: #084f4a; }
.number, .note, .second, .speaker { opacity: 0.8; }
.number, .note { font-size: 0.85em; }
.word { margin: 0.1em 0 0.1em 1em; text-indent: -1em; text-align: left; }
.n { font-size: 0.8em; }
nav ol { list-style: none; padding-left: 1em; }
`

export async function makeEpub(copy: Copy, { progress, signal }: Work = {}, fetcher?: Fetcher): Promise<Blob> {
  const rest = breather(signal)
  const fonts = new Fonts(fetcher)
  const zip = new Zip()
  // Readers know the file by this first entry, which must not be packed.
  await zip.add('mimetype', 'application/epub+zip', true)
  await zip.add('META-INF/container.xml', `${HEAD}<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="book/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>\n`)

  const notes = copy.notes.map((note) => `<p class="note">${escape(note)}</p>`).join('\n')
  const titles = copy.titleInScript
    ? `<h1 ${says(copy.lang)}>${escape(copy.titleInScript)}</h1>\n<p>${escape(copy.title)}</p>`
    : `<h1>${escape(copy.title)}</h1>`
  const language = copy.language ? `<p>${escape(copy.language)}</p>\n` : ''
  await zip.add('book/start.xhtml', page(copy.title, copy.notesLang, `<section epub:type="titlepage">${titles}\n${language}${notes}</section>`))
  // Many readers lack the letters with dots and lines, so the Roman typeface always comes along.
  await fonts.need(`aā${copy.title}${copy.titleInScript ?? ''}${copy.language ?? ''}${copy.notes.join('')}${copy.credits.join('')}${copy.chapters.map(({ title, group = '' }) => title + group).join('')}`)

  let group: string | undefined
  for (const [c, chapter] of copy.chapters.entries()) {
    signal?.throwIfAborted()
    const verses = await chapter.load()
    await fonts.need(verses.flat().map(lettersOf).join(''))
    const opening = chapter.group && chapter.group !== group ? `<h1>${escape(chapter.group)}</h1>\n` : ''
    group = chapter.group
    const body = verses.map((verse) => `<div class="verse">${verse.map(write).join('\n')}</div>`).join('\n')
    await zip.add(`book/${c + 1}.xhtml`, page(chapter.title || copy.title, copy.notesLang, `<section epub:type="chapter">${opening}<h2>${escape(chapter.title || copy.title)}</h2>\n${body}</section>`))
    await rest()
    progress?.((c + 1) / copy.chapters.length)
  }
  const credits = copy.credits.map((text) => `<p class="note">${escape(text)}</p>`).join('\n')
  await zip.add('book/end.xhtml', page(copy.title, copy.notesLang, `<section epub:type="backmatter">${credits}</section>`))

  await zip.add('book/style.css', style(fonts.files.map(({ family }) => family)))
  for (const [i, { tables }] of fonts.files.entries()) await zip.add(`book/fonts/${i}.ttf`, writeTrueType(tables))

  // The chapters of a long book stand under their part.
  interface Entry { title: string; href: string; below: Entry[] }
  const entries: Entry[] = []
  for (const [c, { title, group }] of copy.chapters.entries()) {
    const entry: Entry = { title: title || copy.title, href: `${c + 1}.xhtml`, below: [] }
    if (group === undefined) entries.push(entry)
    else {
      if (entries.at(-1)?.title !== group) entries.push({ title: group, href: entry.href, below: [] })
      entries.at(-1)!.below.push(entry)
    }
  }
  const list = (some: Entry[]): string =>
    `<ol>${some.map(({ title, href, below }) => `<li><a href="${href}">${escape(title)}</a>${below.length ? list(below) : ''}</li>`).join('\n')}</ol>`
  await zip.add('book/contents.xhtml', page(copy.title, copy.notesLang, `<nav epub:type="toc" id="toc"><h1>${escape(copy.title)}</h1>${list(entries)}</nav>`))

  const id = `urn:uuid:${crypto.randomUUID()}`
  let order = 0
  const points = (some: Entry[]): string =>
    some.map(({ title, href, below }) => `<navPoint id="n${++order}" playOrder="${orderOf(href)}"><navLabel><text>${escape(title)}</text></navLabel><content src="${href}"/>${points(below)}</navPoint>`).join('\n')
  // Entries that open the same page must share one place in the order.
  const orderOf = (href: string) => parseInt(href)
  await zip.add('book/contents.ncx', `${HEAD}<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="${id}"/></head><docTitle><text>${escape(copy.title)}</text></docTitle><navMap>${points(entries)}</navMap></ncx>\n`)

  const pages = ['start', ...copy.chapters.map((_, c) => String(c + 1)), 'end']
  await zip.add(
    'book/book.opf',
    `${HEAD}<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="${copy.notesLang}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="id">${id}</dc:identifier>
<dc:title>${escape(copy.title)}</dc:title>
<dc:language>${copy.lang}</dc:language>
<dc:source>https://pikulsomesh.github.io/shloka-path/</dc:source>
<dc:rights>${escape(copy.credits.join(' '))}</dc:rights>
<meta property="dcterms:modified">${new Date().toISOString().slice(0, 19)}Z</meta>
<meta property="schema:accessMode">textual</meta>
<meta property="schema:accessModeSufficient">textual</meta>
<meta property="schema:accessibilityFeature">tableOfContents</meta>
<meta property="schema:accessibilityHazard">none</meta>
</metadata>
<manifest>
<item id="contents" href="contents.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="ncx" href="contents.ncx" media-type="application/x-dtbncx+xml"/>
<item id="style" href="style.css" media-type="text/css"/>
${fonts.files.map((_, i) => `<item id="font${i}" href="fonts/${i}.ttf" media-type="font/ttf"/>`).join('\n')}
${pages.map((name) => `<item id="page-${name}" href="${name}.xhtml" media-type="application/xhtml+xml"/>`).join('\n')}
</manifest>
<spine toc="ncx">
${pages.map((name, i) => `<itemref idref="page-${name}"/>${i === 0 ? '<itemref idref="contents"/>' : ''}`).join('\n')}
</spine>
</package>
`,
  )
  progress?.(1)
  return zip.finish('application/epub+zip')
}
