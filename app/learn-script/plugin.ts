import type { Plugin } from '../lib/plugin'

export default {
  pages: [{ route: 'learn-script', load: () => import('./LearnScript.svelte'), parent: 'practise' }],
  links: [
    { on: 'practise', label: 'Learn a script', about: 'Read Devanagari or Odia in twenty short lessons, with names from the Sahasranama.', href: '#/learn-script', order: 40 },
  ],
} satisfies Plugin
