import type { Plugin } from '../lib/plugin'
import Sounds from './Sounds.svelte'

export default {
  pages: [{ route: 'sounds', component: Sounds, parent: 'practise' }],
  links: [
    { on: 'practise', label: 'Sounds and rhythm', about: 'A short course in saying Sanskrit, from the first vowel to a whole verse.', href: '#/sounds', order: 10 },
  ],
} satisfies Plugin
