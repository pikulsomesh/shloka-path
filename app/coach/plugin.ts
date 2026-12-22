import type { Plugin } from '../lib/plugin'

// No menu entry and no link anywhere. It stays hidden until Prof. Prathosh agrees and stage 2 passes.
export default { pages: [{ route: 'speech-test', load: () => import('./SpeechTest.svelte') }] } satisfies Plugin
