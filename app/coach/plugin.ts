import type { Plugin } from '../lib/plugin'

// No menu entry and no link anywhere. It measures the scoring, and readers use "Check my chanting" in Practise (app/chant-check).
export default { pages: [{ route: 'speech-test', load: () => import('./SpeechTest.svelte') }] } satisfies Plugin
