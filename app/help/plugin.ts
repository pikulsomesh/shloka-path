import type { Plugin } from '../lib/plugin'
import { install } from './install.svelte'

install.watch()

export default {
  pages: [{ route: 'help', load: () => import('./Help.svelte') }],
} satisfies Plugin
