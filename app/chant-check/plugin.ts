import type { Plugin } from '../lib/plugin'
import KeptModel from './KeptModel.svelte'

// The page itself is #/practise/<verse>/check, which app/progress/Practise.svelte opens. The panel appears late, so it comes last.
export default { settings: [{ component: KeptModel, part: 'sound', order: 95 }] } satisfies Plugin
