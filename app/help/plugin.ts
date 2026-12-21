import type { Plugin } from '../lib/plugin'
import Help from './Help.svelte'
import { install } from './install.svelte'
import Welcome from './Welcome.svelte'

install.watch()

export default {
  pages: [{ route: 'help', component: Help }],
  today: [{ component: Welcome, order: 0 }],
} satisfies Plugin
