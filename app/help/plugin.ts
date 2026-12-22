import type { Plugin } from '../lib/plugin'
import Help from './Help.svelte'
import { install } from './install.svelte'
import NewsLine from './NewsLine.svelte'

install.watch()

export default {
  pages: [{ route: 'help', component: Help }],
  // Last before the line about offline use.
  today: [{ component: NewsLine, order: 90 }],
} satisfies Plugin
