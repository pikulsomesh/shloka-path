import type { Plugin } from '../lib/plugin'
import Book from './Book.svelte'

export default {
  pages: [{ route: 'book', component: Book, parent: 'read' }],
} satisfies Plugin
