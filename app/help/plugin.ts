import type { Plugin } from '../lib/plugin'
import Help from './Help.svelte'
import HelpLink from './HelpLink.svelte'
import { install } from './install.svelte'
import Welcome from './Welcome.svelte'

install.watch()

export default {
  pages: [{ route: 'help', component: Help }],
  today: [{ component: Welcome, order: 0 }],
  settings: [{ component: HelpLink, order: 5 }],
} satisfies Plugin
