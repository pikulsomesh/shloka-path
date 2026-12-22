import type { Plugin } from '../lib/plugin'
import Japa from './Japa.svelte'
import RepeatLink from './RepeatLink.svelte'

export default {
  pages: [{ route: 'japa', component: Japa, parent: 'practise', quiet: ([first, second]) => first === 'count' || (first === 'sit' && second === 'now') }],
  name: [{ component: RepeatLink, order: 40 }],
  links: [{ on: 'practise', label: 'Japa', about: 'Repeat a name or a line 108 times.', href: '#/japa', order: 30 }],
} satisfies Plugin
