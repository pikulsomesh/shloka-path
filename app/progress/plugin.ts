import type { Plugin } from '../lib/plugin'
import Backup from './Backup.svelte'
import Learn from './Learn.svelte'
import { progress } from './progress.svelte'

// Opened with the app, whichever page comes first, because saved settings come from here too.
void progress.open()

export default {
  pages: [
    { route: 'practise', load: () => import('./Practise.svelte'), nav: { label: 'Practise', order: 40, icon: 'M12 3a9 9 0 1 0 9 9M8 11.5l3.5 3.5L21 5.5' } },
    { route: 'progress', load: () => import('./Reached.svelte'), parent: 'practise' },
  ],
  today: [{ component: Learn, order: 10 }],
  settings: [{ component: Backup, part: 'data', order: 80 }],
} satisfies Plugin
