import type { Plugin } from '../lib/plugin'
import Backup from './Backup.svelte'
import Learn from './Learn.svelte'
import Practise from './Practise.svelte'
import { progress } from './progress.svelte'
import Reached from './Reached.svelte'

// Opened with the app, whichever page comes first, because saved settings come from here too.
void progress.open()

export default {
  pages: [
    { route: 'practise', component: Practise, nav: { label: 'Practise', order: 40, icon: 'M12 3a9 9 0 1 0 9 9M8 11.5l3.5 3.5L21 5.5' } },
    { route: 'progress', component: Reached, parent: 'practise' },
  ],
  today: [{ component: Learn, order: 10 }],
  settings: [{ component: Backup, order: 80 }],
} satisfies Plugin
