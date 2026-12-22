import type { Plugin } from '../lib/plugin'
import LearnScript from './LearnScript.svelte'

export default {
  pages: [{ route: 'learn-script', component: LearnScript, parent: 'practise' }],
  links: [
    { on: 'practise', label: 'Learn a script', about: 'Read Devanagari or Odia in twenty short lessons, with names from the Sahasranama.', href: '#/learn-script', order: 40 },
  ],
} satisfies Plugin
