import type { Plugin } from '../lib/plugin'

export default {
  pages: [{ route: 'birth-star', load: () => import('./BirthStarPage.svelte'), parent: 'read' }],
  links: [{ on: 'read', label: 'Your birth star', about: 'Find it from your date, time and place of birth, with its verse.', href: '#/birth-star', order: 25 }],
} satisfies Plugin
