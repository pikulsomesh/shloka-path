import type { Plugin } from '../lib/plugin'
import Offering from './Offering.svelte'

/** The page is opened from Japa and from the names by theme. */
export default {
  pages: [{ route: 'offering', component: Offering, parent: 'practise', quiet: ([first]) => first === 'say' }],
} satisfies Plugin
