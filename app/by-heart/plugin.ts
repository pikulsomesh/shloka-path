import type { Plugin } from '../lib/plugin'
import ByHeart from './ByHeart.svelte'
import WhatNext from './WhatNext.svelte'

export default {
  pages: [
    { route: 'by-heart', component: ByHeart, parent: 'practise' },
    { route: 'what-next', component: WhatNext, parent: 'practise' },
  ],
  links: [{ on: 'practise', label: 'Learn by heart', about: 'Hide the words of a verse, a few at a time', href: '#/by-heart', order: 20 }],
} satisfies Plugin
