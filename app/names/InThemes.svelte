<script lang="ts">
  import type { Name } from '../../content/types'
  import { names } from '../lib/text'
  import { loadThemes, numbersIn, type Theme } from './themes'

  /** In the word panel and on a name's page: where else this name leads. */
  let { name }: { name: Name } = $props()
  /** Other texts have names too, but only the thousand names of Viṣṇu are grouped here. */
  const ours = $derived(names[name.n - 1] === name)
  const elsewhere = $derived(ours ? names.filter(({ n, roman }) => n !== name.n && roman === name.roman) : [])

  let themes = $state.raw<Theme[]>([])
  const own = $derived(themes.filter((theme) => ours && numbersIn(theme).includes(name.n)))
  loadThemes().then((file) => (themes = file.themes), () => {}) // An extra, so a name without it is still complete.
</script>

{#if elsewhere.length > 0}
  <p>
    <a href="#/names/repeats/{name.n}">Also {elsewhere.length > 1 ? 'names' : 'name'} {elsewhere.map(({ n }) => n).join(', ')}</a>, and explained there again.
  </p>
{/if}
{#if own.length > 0}
  <p>
    {own.length > 1 ? 'Themes' : 'Theme'}:
    {#each own as theme, i (theme.id)}{i > 0 ? ', ' : ''}<a href="#/names/{theme.id}">{theme.title}</a>{/each}
  </p>
{/if}

<style>
  p { margin: 0.35rem 0; }
  a { display: inline-block; line-height: 2.75rem; }
</style>
