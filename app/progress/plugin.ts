import type { Plugin } from '../lib/plugin'
import Backup from './Backup.svelte'
import Learn from './Learn.svelte'
import { progress } from './progress.svelte'

// Opened with the app, whichever page comes first, because saved settings come from here too.
void progress.open()

export default {
  // The menu's drawing of Practise is a lotus with rays.
  pages: [
    { route: 'practise', load: () => import('./Practise.svelte'), nav: { label: 'Practise', order: 40, icon: 'M12 19.5C8.6 17 8.4 12.2 12 8.5C15.6 12.2 15.4 17 12 19.5zM8.9 13.2C7.4 12 5.6 11.4 3.5 11.5C4 16 7 19.3 12 19.5M15.1 13.2C16.6 12 18.4 11.4 20.5 11.5C20 16 17 19.3 12 19.5M12 2.8v2.4M6.2 4.6l1.4 2M17.8 4.6l-1.4 2' } },
    { route: 'progress', load: () => import('./Reached.svelte'), parent: 'practise' },
  ],
  today: [{ component: Learn, order: 10 }],
  settings: [{ component: Backup, part: 'data', order: 80 }],
} satisfies Plugin
