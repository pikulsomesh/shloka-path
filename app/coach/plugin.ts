import type { Plugin } from '../lib/plugin'
import SpeechTest from './SpeechTest.svelte'

// No menu entry and no link anywhere. It stays hidden until Prof. Prathosh agrees and stage 2 passes.
export default { pages: [{ route: 'speech-test', component: SpeechTest }] } satisfies Plugin
