import { existsSync } from 'node:fs'
import { beforeAll, describe, expect, test } from 'vitest'
import { buildPlaces, find, type Found, type PlaceIndex } from '../../app/reader/find'
import { books } from '../../app/books/list'
import { bookWords, pages } from '../../app/reader/pages'
import { loadLibrary, placesToFind } from '../../app/reader/places'
import { buildIndex } from '../../app/reader/search'
import { labelsOf } from '../../tools/labels'
import { useLabels } from '../../app/lib/labels'
import { nameOf, texts } from '../../app/lib/text'
import { readdirSync, readFileSync } from 'node:fs'

const verses = buildIndex(texts.flatMap((text) => text.verses.map((verse) => ({
  id: verse.id, text: text.id, title: text.title, number: verse.number, meaning: verse.meaning,
  lines: verse.lines.map(({ printed, words }) => ({ printed, words: words.map((word) => ({ name: word.name, form: word.form, meaning: nameOf(word)?.meaning })) })),
}))))

let places: PlaceIndex
beforeAll(async () => {
  places = buildPlaces(placesToFind(await loadLibrary()))
})
const address = (hit: Found | undefined) => (hit?.kind === 'place' ? hit.place.href : hit?.kind === 'name' ? `name ${hit.name}` : hit?.verse)
const results = (query: string) => find(verses, places, query, 40, 'vsn').hits.map(address)

describe('the best result', () => {
  test.each([
    ['birth star', '#/birth-star'], ['nakshatra', '#/birth-star'], ['suprabhatam', '#/read/venkatesha-suprabhatam-1'],
    ['gita 12 15', 'gita-12-15'], ['gita', '#/read/gita-1-1'], ['bhagavadgita', '#/read/gita-1-1'],
    ['ekadashi', '#/ekadashi'], ['एकादशी', '#/ekadashi'], ['vishnu sahasranamam', '#/read/vsn-prayers-1'], ['vishnusahasranama', '#/read/vsn-prayers-1'],
    ['lalita', '#/read/lsn-opening-homage'], ['before sleep', '#/prayers/sleep'], ['janmashtami', '#/festivals/janmashtami'], ['avatars', '#/names/avatars'],
    ['dark mode', '#/settings'], ['sync', '#/settings'], ['pronunciation', '#/sounds'], ['how to install', '#/help/install'], ['install', '#/help/install'],
    ['heavy syllables', '#/sounds/heavy-and-light'], ['help', '#/help'], ['sandhi', '#/sounds'], ['listen', '#/listen'],
    ['a bridge in five days', '#/stories/bridge'], ['what can I eat', '#/ekadashi-day'], ['கீதை', '#/read/gita-1-1'], ['jagannath', '#/read/jagannathashtakam-1'], ['madhurashtakam', '#/read/madhurashtakam-1'],
  ])('%s', (query, href) => expect(results(query)[0]).toBe(href))
})

describe('a long book', () => {
  test.each([
    ['hanuman chalisa', '#/book/hanuman-chalisa'], ['chalisa', '#/book/hanuman-chalisa'], ['हनुमान चालीसा', '#/book/hanuman-chalisa'],
    ['ramayan', '#/book/ramayana'], ['valmiki ramayana', '#/book/ramayana'], ['ramcharitmanas', '#/book/ramcharitmanas'], ['manas', '#/book/ramcharitmanas'], ['tulsidas', '#/book/hanuman-chalisa'],
    ['sundar kand', '#/book/ramcharitmanas/sundara'], ['sundara kanda', '#/book/ramayana/5'],
    ['chandi', '#/book/devi-mahatmyam'], ['durga saptashati', '#/book/devi-mahatmyam'], ['devi mahatmyam', '#/book/devi-mahatmyam'],
    ['gita govinda', '#/read/gita-govinda-1-1'], ['gita govindam', '#/read/gita-govinda-1-1'], ['ashtapadi', '#/read/gita-govinda-1-1'], ['jayadeva', '#/read/gita-govinda-1-1'], ['dasavatara', '#/read/gita-govinda-1-1'],
    ['odia bhagabata', '#/book/odia-bhagabata'], ['bhagabata', '#/book/odia-bhagabata'], ['ଭାଗବତ', '#/book/odia-bhagabata'], ['laxmi purana', '#/book/lakshmi-purana'], ['salabega', '#/book/salabega'], ['padma purana', '#/book/padma-purana'],
    ['mahabharat', '#/book/mahabharata'], ['srimad bhagavatam', '#/book/bhagavata'], ['bhagwat', '#/book/bhagavata'],
    ['purusha suktam', '#/book/purusha-suktam'], ['sri suktam', '#/book/sri-suktam'], ['rudram', '#/book/sri-rudram'], ['chamakam', '#/book/sri-rudram'],
    ['isha upanishad', '#/book/isha-upanishad'], ['kathopanishad', '#/book/katha-upanishad'], ['ganapati atharvashirsha', '#/book/ganapati-atharvashirsha'], ['peace chants', '#/book/shanti-mantras'],
  ])('%s', (query, href) => expect(results(query).slice(0, 2)).toContain(href))

  test('has other words to look for it by', () => {
    expect(books.filter(({ id, division }) => !bookWords[division ? `${id}/${division}` : id]).map(({ href }) => href)).toEqual([])
  })
})

describe('also in the list', () => {
  test.each([
    ['narasimha story', '#/stories/man-lion'], ['bridge', '#/stories/bridge'], ['hanuman', '#/stories/hanuman'], ['kaliya', '#/stories/kaliya'],
    ['ekadashi', '#/ekadashi-day'], ['fasting', '#/ekadashi-day'], ['gita 12 15', 'gita-12-15'], ['who wrote the gita', '#/about/gita'], ['gita story', '#/about/gita'], ['closing prayers', '#/read/apaduddharaka-rama-closing-1'],
  ])('%s', (query, href) => expect(results(query).slice(0, 5)).toContain(href))
})

test('what bears the name comes before what is only about it', () => {
  const hanuman = results('hanuman')
  expect(hanuman.indexOf('#/book/hanuman-chalisa')).toBeLessThan(hanuman.indexOf('#/book/ramayana'))
  const krishna = results('krishna')
  expect(krishna.indexOf('#/read/krishnashtakam-1')).toBeLessThan(krishna.indexOf('#/read/bhaja-govindam-1'))
})

test('a text and a number go to the verse', () => {
  expect(results('vsn 43')[0]).toBe('vsn-names-43')
  expect(results('gita 12.5')).toContain('gita-12-5')
  expect(results('gita 12.5')).not.toContain('gita-15-5')
  expect(results('lalita 5')).toContain('lsn-names-5')
})

test('a name typed as such, and a number, still come first', () => {
  for (const [query, first] of [['vishnu', 'name 2'], ['विष्णु', 'name 2'], ['hrushikesh', 'name 48'], ['padmanabha', 'name 49'], ['43', 'vsn-names-43'], ['verse 43', 'vsn-names-43'], ['name 998', 'name 998']])
    expect(results(query!)[0], query).toBe(first)
})

test('words that only say what kind of thing it is, or nothing, list no places by the dozen', () => {
  for (const query of ['', ' ', 'a', '((', 'zzzz', 'how', 'the of']) expect(find(verses, places, query).hits.filter(({ kind }) => kind === 'place'), query).toEqual([])
  expect(results('story').filter((each) => each?.startsWith('#/stories/')).length).toBeLessThan(6)
})

test('a part of a text is not listed for the words of the whole text', () => {
  expect(results('tirupati').every((each) => each?.endsWith('-1'))).toBe(true)
  expect(results('children')).not.toContain('#/prayers/sleep')
})

test('a story is found by its words, and says where', () => {
  const hit = find(verses, places, 'ocean monkeys').hits.find((each) => each.kind === 'place' && each.place.href === '#/stories/bridge')
  expect(hit).toMatchObject({ quote: expect.stringMatching(/ocean|sea|monkey/i) as string })
})

test('titles are found in the language of the menus and in English', async () => {
  useLabels(() => ({ language: 'hi', labels: labelsOf('hi') }))
  try {
    places = buildPlaces(placesToFind(await loadLibrary()))
    const title = labelsOf('hi')['Festival days']!
    for (const query of [title, 'festival days']) {
      const hit = find(verses, places, query).hits[0]
      expect(hit, query).toMatchObject({ kind: 'place', place: { href: '#/festivals', titles: [title, 'Festival days'] } })
    }
  } finally {
    useLabels(() => ({ language: 'en' }))
    places = buildPlaces(placesToFind(await loadLibrary()))
  }
})

test('every page of the app can be found', () => {
  // The first is hidden on purpose, 'print' is the older address of 'download', long books are found as books, and the others open only with the id of a verse or a name.
  const left = ['speech-test', 'print', 'book', 'verse', 'name', 'about', 'stories', 'prayers', 'names']
  const routes = readdirSync('app').map((folder) => `app/${folder}/plugin.ts`).filter((file) => existsSync(file))
    .flatMap((file) => [...readFileSync(file, 'utf8').matchAll(/route: '([\w-]+)'/g)].map(([, route]) => route!))
  expect(routes.length).toBeGreaterThan(20)
  const listed = pages.map(({ href }) => href.split('/')[1])
  expect(routes.filter((route) => !left.includes(route) && !listed.includes(route))).toEqual([])
})

test('no two results lead to the same place', () => {
  const all = places.map(({ place }) => place.href)
  expect(all.filter((href, i) => all.indexOf(href) !== i)).toEqual([])
})
