import type { Plugin } from '../lib/plugin'
import Japa from './Japa.svelte'

export default {
  pages: [{ route: 'japa', component: Japa, parent: 'practise', quiet: ([first]) => first === 'count' }],
} satisfies Plugin
