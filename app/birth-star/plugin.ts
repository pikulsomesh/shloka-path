import type { Plugin } from '../lib/plugin'
import BirthStarPage from './BirthStarPage.svelte'

export default {
  pages: [{ route: 'birth-star', component: BirthStarPage, parent: 'read' }],
  links: [{ on: 'read', label: 'Your birth star', about: 'Find it from your date, time and place of birth, with its verse.', href: '#/birth-star', order: 25 }],
} satisfies Plugin
