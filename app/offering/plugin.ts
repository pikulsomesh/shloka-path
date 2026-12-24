import type { Plugin } from '../lib/plugin'

/** The page is opened from Japa and from the names by theme. */
export default {
  pages: [{ route: 'offering', load: () => import('./Offering.svelte'), parent: 'practise', quiet: ([first]) => first === 'say' }],
} satisfies Plugin
