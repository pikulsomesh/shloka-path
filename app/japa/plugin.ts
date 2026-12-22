import type { Plugin } from '../lib/plugin'
import RepeatLink from './RepeatLink.svelte'

export default {
  pages: [{ route: 'japa', load: () => import('./Japa.svelte'), parent: 'practise', quiet: ([first, second]) => first === 'count' || (first === 'sit' && second === 'now') }],
  name: [{ component: RepeatLink, order: 40 }],
  links: [{ on: 'practise', label: 'Japa', about: 'Repeat a name or a line 108 times.', href: '#/japa', order: 30 }],
} satisfies Plugin
