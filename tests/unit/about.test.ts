import { expect, test } from 'vitest'
import type { About } from '../../app/about/about'
import { findVerse, texts } from '../../app/lib/text'

const files = import.meta.glob<About>('../../content/about/*.json', { eager: true, import: 'default' })
const pages = Object.entries(files).map(([path, about]) => ({ id: path.split('/').at(-1)!.replace('.json', ''), about }))

test('every page belongs to a text', () => {
  for (const { id } of pages) expect(texts.map((text) => text.id)).toContain(id)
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
          if (verse) expect(findVerse(verse), `${id}: ${href}`).toBeDefined()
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
