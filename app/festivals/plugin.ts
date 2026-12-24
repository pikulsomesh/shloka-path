import type { Plugin } from '../lib/plugin'
import FestivalCard from './FestivalCard.svelte'

export default {
  pages: [{ route: 'festivals', load: () => import('./Festivals.svelte'), parent: 'read' }],
  today: [{ component: FestivalCard, order: 25 }],
  links: [{ on: 'ekadashi', label: 'Festival days', about: 'Rāma Navamī, Janmāṣṭamī and others, and what to read.', href: '#/festivals', order: 20 }],
} satisfies Plugin
