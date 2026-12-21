import type { Plugin } from '../lib/plugin'
import Help from './Help.svelte'
import { install } from './install.svelte'

install.watch()

export default {
  pages: [{ route: 'help', component: Help }],
} satisfies Plugin
