import type { Plugin } from '../lib/plugin'
import { settings } from '../lib/settings.svelte'
import Book from './Book.svelte'

export default {
  // A chapter read in pages has its own way out, so the menu makes room for it.
  pages: [{ route: 'book', component: Book, parent: 'read', quiet: (rest) => !!rest[2] && settings.pages !== 'scroll' }],
} satisfies Plugin
