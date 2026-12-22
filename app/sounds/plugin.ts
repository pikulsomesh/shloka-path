import type { Plugin } from '../lib/plugin'

export default {
  pages: [{ route: 'sounds', load: () => import('./Sounds.svelte'), parent: 'practise' }],
  links: [
    { on: 'practise', label: 'Sounds and rhythm', about: 'A short course in saying Sanskrit, from the first vowel to a whole verse.', href: '#/sounds', order: 10 },
  ],
} satisfies Plugin
