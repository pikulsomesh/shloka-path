import type { Plugin } from '../lib/plugin'
import Book from './Book.svelte'
import { LANGUAGES } from './languages'
import { books } from './list'

export default {
  pages: [{ route: 'book', component: Book, parent: 'read' }],
  links: books.map((book, i) => ({ on: 'read' as const, label: book.title, about: book.language === 'sa' ? book.about : `${LANGUAGES[book.language]}. ${book.about}`, href: book.href, order: 60 + i })),
} satisfies Plugin
