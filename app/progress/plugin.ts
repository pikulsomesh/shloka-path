import type { Plugin } from '../lib/plugin'
import Backup from './Backup.svelte'
import Learn from './Learn.svelte'
import Practise from './Practise.svelte'
import { progress } from './progress.svelte'

// Opened with the app, whichever page comes first, because saved settings come from here too.
void progress.open()

export default {
  pages: [{ route: 'practise', component: Practise, nav: { label: 'Practise', order: 40 } }],
  today: [{ component: Learn, order: 10 }],
  settings: [{ component: Backup, order: 80 }],
} satisfies Plugin
