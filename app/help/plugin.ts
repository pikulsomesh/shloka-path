import type { Plugin } from '../lib/plugin'
import InstallButton from './InstallButton.svelte'
import { install } from './install.svelte'

install.watch()

export default {
  today: [{ component: InstallButton, order: 41 }], // Right below the name of the day.
  pages: [{ route: 'help', load: () => import('./Help.svelte') }],
} satisfies Plugin
