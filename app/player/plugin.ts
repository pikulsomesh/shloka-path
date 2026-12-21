import type { Plugin } from '../lib/plugin'
import Drive from './Drive.svelte'
import Listen from './Listen.svelte'

export default {
  pages: [
    { route: 'listen', component: Listen, nav: { label: 'Listen', order: 30 } },
    { route: 'drive', component: Drive },
  ],
} satisfies Plugin
