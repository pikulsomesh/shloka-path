import type { Plugin } from '../lib/plugin'
import Vow from './Vow.svelte'
import VowToday from './VowToday.svelte'

export default {
  pages: [{ route: 'vow', component: Vow, parent: 'read', quiet: (rest) => rest[0] === 'read' || rest[0] === 'part' }],
  today: [{ component: VowToday, order: 5 }],
  links: [{ on: 'read', label: 'A reading vow', about: 'Read a text in daily parts, or a number of times', href: '#/vow', order: 40 }],
} satisfies Plugin
