import type { Plugin } from '../lib/plugin'
import Stories from './Stories.svelte'
import StoryLink from './StoryLink.svelte'

// The list is opened from the names by theme, #/names.
export default {
  pages: [{ route: 'stories', component: Stories, parent: 'read' }],
  name: [{ component: StoryLink, order: 20 }],
} satisfies Plugin
