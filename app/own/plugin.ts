import type { Plugin } from '../lib/plugin'
import OwnPage from './OwnPage.svelte'

export default { pages: [{ route: 'my-verses', component: OwnPage, parent: 'read' }] } satisfies Plugin
