import type { Plugin } from '../lib/plugin'
import Drive from './Drive.svelte'
import ListenPage from './ListenPage.svelte'
import PlayingBar from './PlayingBar.svelte'

export default {
  pages: [
    { route: 'listen', component: ListenPage, nav: { label: 'Listen', order: 30, icon: 'M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H5a1 1 0 0 1-1-1zM20 14h-3v6h2a1 1 0 0 0 1-1z' } },
    { route: 'drive', component: Drive, parent: 'listen', quiet: () => true },
  ],
  bar: { component: PlayingBar, hideOn: ['listen', 'drive'] },
} satisfies Plugin
