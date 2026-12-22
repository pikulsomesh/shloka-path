import type { Plugin } from '../lib/plugin'
import Heart from './Heart.svelte'
import NameButtons from './NameButtons.svelte'
import SavedPage from './SavedPage.svelte'
import VerseButtons from './VerseButtons.svelte'

export default {
  pages: [{ route: 'saved', component: SavedPage, parent: 'read' }],
  verse: [
    { component: Heart, place: 'title', order: 20 },
    { component: VerseButtons, place: 'below', order: 10 },
  ],
  name: [{ component: NameButtons, order: 10 }],
  links: [{ on: 'read', label: 'Saved verses and notes', about: 'The verses and names you kept', href: '#/saved', order: 30 }],
} satisfies Plugin
