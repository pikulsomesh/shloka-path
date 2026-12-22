import type { Plugin } from '../lib/plugin'
import InThemes from './InThemes.svelte'
import Names from './Names.svelte'
import TwoCommentaries from './TwoCommentaries.svelte'

export default {
  pages: [{ route: 'names', component: Names, parent: 'read' }],
  name: [{ component: TwoCommentaries, order: 10 }, { component: InThemes, order: 30 }],
  links: [
    { on: 'read', label: 'Names by theme', about: 'The thousand names, grouped by what they mean', href: '#/names', order: 20 },
  ],
} satisfies Plugin
