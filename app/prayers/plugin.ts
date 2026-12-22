import type { Plugin } from '../lib/plugin'

export default {
  pages: [{ route: 'prayers', load: () => import('./Prayers.svelte'), parent: 'read', needs: () => ['prayers'] }],
  links: [{ on: 'read', label: 'Prayers for the day', about: 'Ten short ones, from waking to sleep', href: '#/prayers', order: 10 }],
} satisfies Plugin
