import type { Plugin } from '../lib/plugin'

export default { pages: [{ route: 'my-verses', load: () => import('./OwnPage.svelte'), parent: 'read' }] } satisfies Plugin
