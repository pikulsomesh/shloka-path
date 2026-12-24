import type { Plugin } from '../lib/plugin'
import DownloadLink from './DownloadLink.svelte'

export default {
  pages: [{ route: 'download', load: () => import('./Download.svelte'), parent: 'read' }],
  text: [{ component: DownloadLink, order: 50 }],
} satisfies Plugin
