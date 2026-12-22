import type { Plugin } from '../lib/plugin'
import Prayers from './Prayers.svelte'

export default {
  pages: [{ route: 'prayers', component: Prayers, parent: 'read' }],
  links: [{ on: 'read', label: 'Prayers for the day', about: 'Ten short ones, from waking to sleep', href: '#/prayers', order: 10 }],
} satisfies Plugin
