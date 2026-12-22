import type { Plugin } from '../lib/plugin'
import PlayVerse from './PlayVerse.svelte'

export default { verse: [{ component: PlayVerse, place: 'title', order: 10 }] } satisfies Plugin
