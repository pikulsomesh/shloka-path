import { expect, test } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import type { About } from '../../app/about/about'
import { books } from '../../app/books/list'
import { findVerse, texts } from '../../app/lib/text'

const files = import.meta.glob<About>('../../content/about/*.json', { eager: true, import: 'default' })
const pages = Object.entries(files).map(([path, about]) => ({ id: path.split('/').at(-1)!.replace('.json', ''), about }))

/** Whether "<book>/<division>/<chapter>/<verse>" is there. Only the book has to be named. */
function inBook(place: string): boolean {
  const [book, division, chapter, verse] = place.split('/')
  const folder = `content/books/${book}`
  if (!existsSync(`${folder}/book.json`)) return false
  if (!chapter) return !division || existsSync(`${folder}/${division}`)
  const file = `${folder}/${division}/${chapter}.txt`
  return existsSync(file) && (!verse || readFileSync(file, 'utf8').split('\n').includes(verse))
}

test('every page belongs to a text or a long book', () => {
  const ids = [...texts, ...books].map(({ id }) => id)
  for (const { id } of pages) expect(ids).toContain(id)
})

test('every claim says where it comes from', () => {
  for (const { id, about } of pages)
    for (const { title, claims } of [...about.text, ...about.later]) {
      expect(claims.length, `${id}, ${title}`).toBeGreaterThan(0)
      for (const { text, from } of claims) {
        expect(from.length, `${id}: ${text}`).toBeGreaterThan(0)
        for (const { label, href } of from) {
          expect(label, `${id}: ${text}`).toBeTruthy()
          const verse = href.match(/^#\/read\/(.+)$/)?.[1]
          const place = href.match(/^#\/book\/(.+)$/)?.[1]
          if (verse) expect(findVerse(verse), `${id}: ${href}`).toBeDefined()
          else if (place) expect(inBook(place), `${id}: ${href}`).toBe(true)
          else expect(href, id).toMatch(/^(https:\/\/|#\/ekadashi-day$)/)
        }
      }
    }
})

test('titles and links do not repeat, so the page can list them', () => {
  for (const { id, about } of pages)
    for (const parts of [about.text, about.later]) {
      const titles = parts.map(({ title }) => title)
      expect(new Set(titles).size, id).toBe(titles.length)
      for (const { claims } of parts)
        for (const { text, from } of claims) expect(new Set(from.map(({ href }) => href)).size, `${id}: ${text}`).toBe(from.length)
    }
})
