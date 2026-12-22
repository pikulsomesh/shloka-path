import type { Plugin } from '../lib/plugin'
import FirstSteps from './FirstSteps.svelte'
import Library from './Library.svelte'
import TextHeart from './TextHeart.svelte'

export default {
  // Books on a shelf, one of them leaning.
  pages: [{ route: 'library', component: Library, nav: { label: 'Library', order: 15, icon: 'M4 4.5h4v15H4zM8 4.5h4v15H8zM13.2 5.6l3.8-1 3.8 14.4-3.8 1z' } }],
  text: [{ component: TextHeart, order: 5 }],
  // Before everything else in Settings, and gone once the reader has begun.
  settings: [{ component: FirstSteps, order: -10 }],
} satisfies Plugin
