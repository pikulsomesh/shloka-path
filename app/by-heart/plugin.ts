import type { Plugin } from '../lib/plugin'

export default {
  pages: [
    { route: 'by-heart', load: () => import('./ByHeart.svelte'), parent: 'practise' },
    { route: 'what-next', load: () => import('./WhatNext.svelte'), parent: 'practise' },
  ],
  links: [{ on: 'practise', label: 'Learn by heart', about: 'Hide the words of a verse, a few at a time', href: '#/by-heart', order: 20 }],
} satisfies Plugin
