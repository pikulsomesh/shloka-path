import type { Plugin } from '../lib/plugin'
import Download from './Download.svelte'
import DownloadLink from './DownloadLink.svelte'

export default {
  pages: [{ route: 'download', component: Download, parent: 'read' }],
  text: [{ component: DownloadLink, order: 50 }],
} satisfies Plugin
