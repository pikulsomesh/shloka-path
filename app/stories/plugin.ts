import type { Plugin } from '../lib/plugin'
import StoryLink from './StoryLink.svelte'

// The list is opened from the names by theme, #/names.
export default {
  pages: [{ route: 'stories', load: () => import('./Stories.svelte'), parent: 'read' }],
  name: [{ component: StoryLink, order: 20 }],
} satisfies Plugin
