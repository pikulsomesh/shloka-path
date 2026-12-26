import type { Plugin } from '../lib/plugin'
import Backup from './Backup.svelte'
import Learn from './Learn.svelte'
import { progress } from './progress.svelte'

// Opened with the app, whichever page comes first, because saved settings come from here too.
void progress.open()

export default {
  // The menu's drawing of Practise is a microphone, because the reader speaks there.
  pages: [
    { route: 'practise', load: () => import('./Practise.svelte'), nav: { label: 'Practise', order: 40, icon: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7' } },
    { route: 'progress', load: () => import('./Reached.svelte'), parent: 'practise' },
  ],
  today: [{ component: Learn, order: 10 }],
  settings: [{ component: Backup, part: 'data', order: 80 }],
} satisfies Plugin
