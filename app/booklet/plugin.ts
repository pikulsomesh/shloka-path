import type { Plugin } from '../lib/plugin'

export default {
  pages: [{ route: 'print', load: () => import('./Booklet.svelte'), parent: 'read' }],
} satisfies Plugin
