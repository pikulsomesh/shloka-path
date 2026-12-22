import type { Plugin } from '../lib/plugin'
import { settings } from '../lib/settings.svelte'

export default {
  // A chapter read in pages has its own way out, so the menu makes room for it.
  pages: [{ route: 'book', load: () => import('./Book.svelte'), parent: 'read', quiet: (rest) => !!rest[2] && settings.pages !== 'scroll' }],
} satisfies Plugin
