import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { BookInfo } from '../../content/books.types.ts'
import { readChapter } from '../../tools/books/format.ts'
import { chapter, songRows, songs } from '../../tools/books/salabega.ts'

const letters = (text: string) => text.replace(/[^\u0b00-\u0b65\u0b70-\u0b7f]/g, '')
const order = songs().map((song) => song.id)
const file = (id: string) => readFileSync(`content/books/salabega/1/${order.indexOf(id) + 1}.txt`, 'utf8')
const info: BookInfo = JSON.parse(readFileSync('content/books/salabega/book.json', 'utf8'))

describe('the songs of Salabega', () => {
  it('has one file for each saved song, in the order of the list', () => {
    expect(order).toHaveLength(14)
    const numbers = order.map((_, i) => String(i + 1))
    expect(info.divisions[0]!.chapters.map((c) => c.id)).toEqual(numbers)
    expect(readdirSync('content/books/salabega/1').sort()).toEqual(numbers.map((n) => `${n}.txt`).sort())
  })

  it.each(songs())('keeps every letter of the source in $id', (song) => {
    const text = file(song.id)
    expect(text).toBe(chapter(song))
    expect(letters(text.replace(/^[=~].*$/gm, ''))).toBe(letters(songRows(song).join('').replace(/ଘୋଷା/g, '')))
  })

  it.each(songs())('bears the poet’s name, and every verse of $id has a meaning', (song) => {
    const verses = readChapter(file(song.id))
    expect(verses.every((verse) => verse.meaning)).toBe(true)
    expect(verses.some((verse) => verse.lines.join(' ').includes('ସାଲବେଗ'))).toBe(true)
    const numbers = verses.flatMap((verse) => (verse.number ? Number(verse.number) : []))
    expect(numbers).toEqual(numbers.map((_, i) => i + 1))
  })
})
